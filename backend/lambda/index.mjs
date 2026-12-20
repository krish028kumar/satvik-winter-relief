/**
 * SATVIK – AWS Lambda Backend (Node.js 20, AWS SDK v3)
 *
 * Single HTTP API v2 handler backing:
 *   GET    /donations
 *   POST   /donations
 *   GET    /requests
 *   POST   /requests
 *   PATCH  /donations/{id}/status
 *   PATCH  /requests/{id}/status
 *   GET    /stats
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomBytes } from "node:crypto";

const DONATIONS_TABLE = process.env.DONATIONS_TABLE || "satvik-donations";
const REQUESTS_TABLE = process.env.REQUESTS_TABLE || "satvik-requests";
const DYNAMODB_ENDPOINT = (process.env.DYNAMODB_ENDPOINT || "").trim();
const REGION = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";

const VALID_DONATION_STATUSES = new Set([
  "Available",
  "Requested",
  "Picked Up",
  "In Transit",
  "Delivered",
]);

const VALID_REQUEST_STATUSES = new Set([
  "Pending",
  "Approved",
  "Fulfilled",
  "Cancelled",
]);

// Use DynamoDB Local when DYNAMODB_ENDPOINT is explicitly set (e.g. via SAM local env-vars).
// In AWS deployment, leave DYNAMODB_ENDPOINT empty so the SDK uses normal IAM role credentials.
const clientConfig = DYNAMODB_ENDPOINT
  ? {
      region: REGION,
      endpoint: DYNAMODB_ENDPOINT,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
      },
    }
  : {};

const client = new DynamoDBClient(clientConfig);
const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
};

function respond(statusCode, payload) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: payload === null ? "" : JSON.stringify(payload),
  };
}

function parseBody(event) {
  if (!event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  return JSON.parse(raw);
}

function sortByCreatedDesc(items) {
  return items.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

function makeId(prefix) {
  return `${prefix}${Date.now()}${randomBytes(2).toString("hex")}`;
}

async function scanAll(tableName) {
  const items = [];
  let exclusiveStartKey;
  do {
    const res = await docClient.send(
      new ScanCommand({
        TableName: tableName,
        ExclusiveStartKey: exclusiveStartKey,
      })
    );
    if (res.Items) items.push(...res.Items);
    exclusiveStartKey = res.LastEvaluatedKey;
  } while (exclusiveStartKey);
  return items;
}

export const handler = async (event) => {
  const method = (
    event.requestContext?.http?.method ||
    event.httpMethod ||
    "GET"
  ).toUpperCase();
  const rawPath = event.rawPath || event.path || "/";
  const path = rawPath.replace(/\/+$/, "") || "/";

  if (method === "OPTIONS") {
    return respond(204, null);
  }

  try {
    // GET /donations
    if (method === "GET" && path === "/donations") {
      const items = await scanAll(DONATIONS_TABLE);
      return respond(200, sortByCreatedDesc(items));
    }

    // POST /donations
    if (method === "POST" && path === "/donations") {
      const body = parseBody(event);
      if (!body.donorName || !body.donorCity || !body.itemType || !body.quantity) {
        return respond(400, {
          error: "donorName, donorCity, itemType, and quantity are required",
        });
      }
      const quantity = Number(body.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return respond(400, { error: "quantity must be a positive number" });
      }
      const status = body.status || "Available";
      if (!VALID_DONATION_STATUSES.has(status)) {
        return respond(400, { error: `Invalid donation status: ${status}` });
      }
      const now = new Date().toISOString();
      const item = {
        id: makeId("d"),
        donorName: String(body.donorName).trim(),
        donorCity: String(body.donorCity).trim(),
        donorContact: String(body.donorContact || "").trim(),
        itemType: String(body.itemType).trim(),
        quantity,
        notes: String(body.notes || "").trim(),
        status,
        createdAt: now,
        updatedAt: now,
      };
      if (body.shelterName) item.shelterName = String(body.shelterName).trim();
      if (body.volunteerName) item.volunteerName = String(body.volunteerName).trim();

      await docClient.send(
        new PutCommand({ TableName: DONATIONS_TABLE, Item: item })
      );
      return respond(201, item);
    }

    // GET /requests
    if (method === "GET" && path === "/requests") {
      const items = await scanAll(REQUESTS_TABLE);
      return respond(200, sortByCreatedDesc(items));
    }

    // POST /requests
    if (method === "POST" && path === "/requests") {
      const body = parseBody(event);
      if (!body.shelterName || !body.shelterCity || !body.itemType || !body.quantity) {
        return respond(400, {
          error: "shelterName, shelterCity, itemType, and quantity are required",
        });
      }
      const quantity = Number(body.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return respond(400, { error: "quantity must be a positive number" });
      }
      const status = body.status || "Pending";
      if (!VALID_REQUEST_STATUSES.has(status)) {
        return respond(400, { error: `Invalid request status: ${status}` });
      }
      const now = new Date().toISOString();
      const item = {
        id: makeId("r"),
        shelterName: String(body.shelterName).trim(),
        shelterCity: String(body.shelterCity).trim(),
        shelterContact: String(body.shelterContact || "").trim(),
        itemType: String(body.itemType).trim(),
        quantity,
        urgency: body.urgency || "Medium",
        address: String(body.address || "").trim(),
        status,
        createdAt: now,
        updatedAt: now,
      };
      if (body.donationId) item.donationId = String(body.donationId).trim();

      await docClient.send(
        new PutCommand({ TableName: REQUESTS_TABLE, Item: item })
      );
      return respond(201, item);
    }

    // PATCH /donations/{id}/status
    const donationStatusMatch = path.match(/^\/donations\/([^/]+)\/status$/);
    if (method === "PATCH" && donationStatusMatch) {
      const id = decodeURIComponent(donationStatusMatch[1]);
      const body = parseBody(event);
      const status = body.status;

      if (!status || !VALID_DONATION_STATUSES.has(status)) {
        return respond(400, {
          error: `Valid status required: ${Array.from(VALID_DONATION_STATUSES).join(", ")}`,
        });
      }

      const existing = await docClient.send(
        new GetCommand({ TableName: DONATIONS_TABLE, Key: { id } })
      );
      if (!existing.Item) {
        return respond(404, { error: `Donation ${id} not found` });
      }

      if (status === "Requested" && existing.Item.status !== "Available") {
        return respond(409, {
          error: `Donation ${id} is already ${existing.Item.status} and cannot be requested again`,
        });
      }

      const now = new Date().toISOString();
      const names = { "#status": "status" };
      const values = { ":status": status, ":updatedAt": now };
      const setParts = ["#status = :status", "updatedAt = :updatedAt"];
      const removeParts = [];

      if (status === "Available") {
        removeParts.push("shelterName", "volunteerName");
      } else {
        if (body.shelterName !== undefined && body.shelterName !== null && body.shelterName !== "") {
          setParts.push("shelterName = :shelterName");
          values[":shelterName"] = String(body.shelterName).trim();
        }
        if (body.volunteerName !== undefined && body.volunteerName !== null && body.volunteerName !== "") {
          setParts.push("volunteerName = :volunteerName");
          values[":volunteerName"] = String(body.volunteerName).trim();
        }
      }

      const updateExpression =
        `SET ${setParts.join(", ")}` +
        (removeParts.length ? ` REMOVE ${removeParts.join(", ")}` : "");

      const updated = await docClient.send(
        new UpdateCommand({
          TableName: DONATIONS_TABLE,
          Key: { id },
          UpdateExpression: updateExpression,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          ReturnValues: "ALL_NEW",
        })
      );

      // Keep any linked shelter requests in sync
      const targetReqStatus =
        status === "Picked Up" || status === "In Transit"
          ? "Approved"
          : status === "Delivered"
            ? "Fulfilled"
            : status === "Available"
              ? "Cancelled"
              : null;

      if (targetReqStatus) {
        const requests = await scanAll(REQUESTS_TABLE);
        const linked = requests.filter((r) => r.donationId === id);
        for (const req of linked) {
          await docClient.send(
            new UpdateCommand({
              TableName: REQUESTS_TABLE,
              Key: { id: req.id },
              UpdateExpression: "SET #status = :status, updatedAt = :updatedAt",
              ExpressionAttributeNames: { "#status": "status" },
              ExpressionAttributeValues: {
                ":status": targetReqStatus,
                ":updatedAt": now,
              },
            })
          );
        }
      }

      return respond(200, updated.Attributes);
    }

    // PATCH /requests/{id}/status
    const requestStatusMatch = path.match(/^\/requests\/([^/]+)\/status$/);
    if (method === "PATCH" && requestStatusMatch) {
      const id = decodeURIComponent(requestStatusMatch[1]);
      const body = parseBody(event);
      const status = body.status;

      if (!status || !VALID_REQUEST_STATUSES.has(status)) {
        return respond(400, {
          error: `Valid status required: ${Array.from(VALID_REQUEST_STATUSES).join(", ")}`,
        });
      }

      const existing = await docClient.send(
        new GetCommand({ TableName: REQUESTS_TABLE, Key: { id } })
      );
      if (!existing.Item) {
        return respond(404, { error: `Request ${id} not found` });
      }

      const updated = await docClient.send(
        new UpdateCommand({
          TableName: REQUESTS_TABLE,
          Key: { id },
          UpdateExpression: "SET #status = :status, updatedAt = :updatedAt",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":status": status,
            ":updatedAt": new Date().toISOString(),
          },
          ReturnValues: "ALL_NEW",
        })
      );
      return respond(200, updated.Attributes);
    }

    // GET /stats
    if (method === "GET" && path === "/stats") {
      const [donations, requests] = await Promise.all([
        scanAll(DONATIONS_TABLE),
        scanAll(REQUESTS_TABLE),
      ]);

      const totalDonations = donations.length;
      const openRequests = requests.filter((r) => r.status === "Pending").length;
      const deliveriesCompleted = donations.filter(
        (d) => d.status === "Delivered"
      ).length;
      const activeVolunteers = new Set(
        donations.map((d) => d.volunteerName).filter(Boolean)
      ).size;
      const blanketsDonated = donations
        .filter((d) => d.itemType === "Blanket")
        .reduce((sum, d) => sum + Number(d.quantity || 0), 0);
      const familiesHelped = donations
        .filter((d) => d.status === "Delivered")
        .reduce(
          (sum, d) => sum + Math.max(1, Math.round(Number(d.quantity || 0) / 2)),
          0
        );
      const partnerShelters = new Set([
        ...requests.map((r) => r.shelterName).filter(Boolean),
        ...donations.map((d) => d.shelterName).filter(Boolean),
      ]).size;

      return respond(200, {
        totalDonations,
        openRequests,
        deliveriesCompleted,
        activeVolunteers,
        blanketsDonated,
        familiesHelped,
        partnerShelters,
      });
    }

    return respond(404, { error: `Route not found: ${method} ${path}` });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return respond(400, { error: "Invalid JSON body" });
    }
    console.error("SATVIK API error:", err);
    return respond(500, { error: "Internal server error" });
  }
};
