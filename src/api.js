/**
 * SATVIK – Data Layer (src/api.js)
 *
 * Single source of truth for all data access in the app.
 * Calls the AWS API Gateway + Lambda + DynamoDB backend via VITE_API_URL
 * when configured, and falls back gracefully to localStorage if VITE_API_URL
 * is unset or the API is unreachable.
 */

// ---------------------------------------------------------------
// Constants & Config
// ---------------------------------------------------------------
export const DONATION_STATUS = [
  "Available",
  "Requested",
  "Picked Up",
  "In Transit",
  "Delivered",
];

export const REQUEST_STATUS = ["Pending", "Approved", "Fulfilled", "Cancelled"];

const STORAGE_KEYS = {
  donations: "satvik_donations_v1",
  requests: "satvik_requests_v1",
};

const API_BASE = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
  ""
).replace(/\/+$/, "");

/**
 * @typedef {"Available" | "Requested" | "Picked Up" | "In Transit" | "Delivered"} DonationStatus
 * @typedef {"Pending" | "Approved" | "Fulfilled" | "Cancelled"} RequestStatus
 * @typedef {"Blanket" | "Jacket" | "Sweater" | "Winter Clothes" | "Supplies"} ItemType
 *
 * @typedef {Object} Donation
 * @property {string} id
 * @property {string} donorName
 * @property {string} donorCity
 * @property {string} donorContact
 * @property {ItemType} itemType
 * @property {number} quantity
 * @property {string} notes
 * @property {DonationStatus} status
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {string} [shelterName]
 * @property {string} [volunteerName]
 *
 * @typedef {Object} Request
 * @property {string} id
 * @property {string} shelterName
 * @property {string} shelterCity
 * @property {string} shelterContact
 * @property {ItemType} itemType
 * @property {number} quantity
 * @property {"Low" | "Medium" | "High"} urgency
 * @property {string} address
 * @property {RequestStatus} status
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {string} [donationId]
 *
 * @typedef {Object} Stats
 * @property {number} totalDonations
 * @property {number} openRequests
 * @property {number} deliveriesCompleted
 * @property {number} activeVolunteers
 * @property {number} blanketsDonated
 * @property {number} familiesHelped
 * @property {number} partnerShelters
 */

// ---------------------------------------------------------------
// Realistic Indian-city seed data (used for localStorage fallback)
// ---------------------------------------------------------------
/** @type {Donation[]} */
const SEED_DONATIONS = [
  {
    id: "d1",
    donorName: "Aarav Sharma",
    donorCity: "Bengaluru",
    donorContact: "+91 98765 43210",
    itemType: "Blanket",
    quantity: 50,
    notes: "Wool blankets, gently used, freshly laundered",
    status: "Delivered",
    createdAt: "2026-12-10T10:00:00Z",
    updatedAt: "2026-12-15T14:30:00Z",
    shelterName: "Asha Shelter",
    volunteerName: "Rohan Mehta",
  },
  {
    id: "d2",
    donorName: "Vivaan Verma",
    donorCity: "Delhi",
    donorContact: "+91 91234 56789",
    itemType: "Jacket",
    quantity: 30,
    notes: "Padded winter jackets, mixed adult sizes",
    status: "In Transit",
    createdAt: "2026-12-12T09:15:00Z",
    updatedAt: "2026-12-18T11:00:00Z",
    shelterName: "Hope Foundation",
    volunteerName: "Sneha Rao",
  },
  {
    id: "d3",
    donorName: "Aditya Reddy",
    donorCity: "Hyderabad",
    donorContact: "+91 99887 76655",
    itemType: "Sweater",
    quantity: 40,
    notes: "Woolen sweaters for children ages 5-12",
    status: "Available",
    createdAt: "2026-12-14T14:20:00Z",
    updatedAt: "2026-12-14T14:20:00Z",
  },
  {
    id: "d4",
    donorName: "Vihaan Nair",
    donorCity: "Chennai",
    donorContact: "+91 98765 12345",
    itemType: "Winter Clothes",
    quantity: 25,
    notes: "Mixed winter clothing bundles for families",
    status: "Requested",
    createdAt: "2026-12-15T16:45:00Z",
    updatedAt: "2026-12-17T09:30:00Z",
    shelterName: "Sunrise NGO",
  },
  {
    id: "d5",
    donorName: "Sai Patel",
    donorCity: "Mumbai",
    donorContact: "+91 90123 45678",
    itemType: "Supplies",
    quantity: 100,
    notes: "Hygiene kits, woolen caps, and thermal wear",
    status: "Available",
    createdAt: "2026-12-16T11:10:00Z",
    updatedAt: "2026-12-16T11:10:00Z",
  },
  {
    id: "d6",
    donorName: "Diya Kumar",
    donorCity: "Shimla",
    donorContact: "+91 91234 88776",
    itemType: "Jacket",
    quantity: 20,
    notes: "Sub-zero windproof jackets in good condition",
    status: "Picked Up",
    createdAt: "2026-12-17T13:30:00Z",
    updatedAt: "2026-12-19T08:15:00Z",
    shelterName: "Winter Care Trust",
    volunteerName: "Karan Joshi",
  },
  {
    id: "d7",
    donorName: "Ishaan Singh",
    donorCity: "Jaipur",
    donorContact: "+91 99887 11223",
    itemType: "Sweater",
    quantity: 35,
    notes: "Knit sweaters, all sizes, individually bagged",
    status: "Requested",
    createdAt: "2026-12-18T10:00:00Z",
    updatedAt: "2026-12-19T12:00:00Z",
    shelterName: "Umeed Night Shelter",
  },
  {
    id: "d8",
    donorName: "Kavya Das",
    donorCity: "Kolkata",
    donorContact: "+91 98765 55443",
    itemType: "Blanket",
    quantity: 45,
    notes: "Warm fleece blankets and woolen shawls",
    status: "Available",
    createdAt: "2026-12-19T06:15:00Z",
    updatedAt: "2026-12-19T06:15:00Z",
  },
];

/** @type {Request[]} */
const SEED_REQUESTS = [
  {
    id: "r1",
    shelterName: "Asha Shelter",
    shelterCity: "Bengaluru",
    shelterContact: "+91 80 2233 4455",
    itemType: "Blanket",
    quantity: 50,
    urgency: "High",
    address: "123 MG Road, Bengaluru, Karnataka 560001",
    status: "Fulfilled",
    createdAt: "2026-12-08T10:00:00Z",
    updatedAt: "2026-12-15T14:30:00Z",
    donationId: "d1",
  },
  {
    id: "r2",
    shelterName: "Hope Foundation",
    shelterCity: "Delhi",
    shelterContact: "+91 11 2233 4455",
    itemType: "Jacket",
    quantity: 30,
    urgency: "High",
    address: "45 Connaught Place, New Delhi 110001",
    status: "Approved",
    createdAt: "2026-12-10T09:15:00Z",
    updatedAt: "2026-12-18T11:00:00Z",
    donationId: "d2",
  },
  {
    id: "r3",
    shelterName: "Sunrise NGO",
    shelterCity: "Chennai",
    shelterContact: "+91 44 2233 4455",
    itemType: "Winter Clothes",
    quantity: 25,
    urgency: "Medium",
    address: "78 T Nagar, Chennai, Tamil Nadu 600017",
    status: "Pending",
    createdAt: "2026-12-14T14:20:00Z",
    updatedAt: "2026-12-17T09:30:00Z",
    donationId: "d4",
  },
  {
    id: "r4",
    shelterName: "Umeed Night Shelter",
    shelterCity: "Jaipur",
    shelterContact: "+91 141 2233 4455",
    itemType: "Sweater",
    quantity: 35,
    urgency: "High",
    address: "MI Road, Jaipur, Rajasthan 302001",
    status: "Pending",
    createdAt: "2026-12-18T11:00:00Z",
    updatedAt: "2026-12-19T12:00:00Z",
    donationId: "d7",
  },
];

// ---------------------------------------------------------------
// localStorage fallback helpers
// ---------------------------------------------------------------
const memoryFallback = {
  donations: [...SEED_DONATIONS],
  requests: [...SEED_REQUESTS],
};

function readStore(key, seed) {
  if (typeof window === "undefined" || !window.localStorage) {
    return key === STORAGE_KEYS.donations
      ? [...memoryFallback.donations]
      : [...memoryFallback.requests];
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(seed));
      return seed.map((item) => ({ ...item }));
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.setItem(key, JSON.stringify(seed));
      return seed.map((item) => ({ ...item }));
    }
    return parsed;
  } catch {
    return seed.map((item) => ({ ...item }));
  }
}

function writeStore(key, data) {
  if (key === STORAGE_KEYS.donations) {
    memoryFallback.donations = data;
  } else {
    memoryFallback.requests = data;
  }
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore quota or private browsing errors
  }
}

function sortByCreatedDesc(items) {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// ---------------------------------------------------------------
// HTTP helper (AWS API Gateway)
// ---------------------------------------------------------------
async function apiRequest(path, options = {}) {
  if (!API_BASE) {
    throw new Error("VITE_API_URL is not configured");
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let message = text || response.statusText;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.error) message = parsed.error;
    } catch {
      // keep raw text
    }
    const err = new Error(`API ${response.status}: ${message}`);
    if (response.status >= 400 && response.status < 500) {
      // Client errors (400/404/409) should surface to the UI instead of silently falling back
      err.isClientError = true;
    }
    throw err;
  }
  if (response.status === 204) return null;
  return response.json();
}

function handleApiError(action, err) {
  if (err?.isClientError) {
    throw err;
  }
  if (API_BASE) {
    console.warn(`SATVIK API fallback to localStorage (${action}):`, err?.message || err);
  }
}

// ---------------------------------------------------------------
// Public API (AWS-first with localStorage fallback)
// ---------------------------------------------------------------

/** @returns {Promise<Donation[]>} */
export async function getDonations() {
  if (API_BASE) {
    try {
      const data = await apiRequest("/donations");
      if (Array.isArray(data)) {
        writeStore(STORAGE_KEYS.donations, data);
        return sortByCreatedDesc(data);
      }
    } catch (err) {
      handleApiError("getDonations", err);
    }
  }
  return sortByCreatedDesc(readStore(STORAGE_KEYS.donations, SEED_DONATIONS));
}

/**
 * @param {Omit<Donation, "id" | "createdAt" | "updatedAt">} donation
 * @returns {Promise<Donation>}
 */
export async function addDonation(donation) {
  if (API_BASE) {
    try {
      const created = await apiRequest("/donations", {
        method: "POST",
        body: JSON.stringify(donation),
      });
      const current = readStore(STORAGE_KEYS.donations, SEED_DONATIONS);
      writeStore(STORAGE_KEYS.donations, [created, ...current.filter((d) => d.id !== created.id)]);
      return created;
    } catch (err) {
      handleApiError("addDonation", err);
    }
  }

  const donations = readStore(STORAGE_KEYS.donations, SEED_DONATIONS);
  const now = new Date().toISOString();
  const id = `d${Date.now()}`;
  /** @type {Donation} */
  const newDonation = {
    ...donation,
    id,
    status: donation.status || "Available",
    createdAt: now,
    updatedAt: now,
  };
  donations.unshift(newDonation);
  writeStore(STORAGE_KEYS.donations, donations);
  return newDonation;
}

/** @returns {Promise<Request[]>} */
export async function getRequests() {
  if (API_BASE) {
    try {
      const data = await apiRequest("/requests");
      if (Array.isArray(data)) {
        writeStore(STORAGE_KEYS.requests, data);
        return sortByCreatedDesc(data);
      }
    } catch (err) {
      handleApiError("getRequests", err);
    }
  }
  return sortByCreatedDesc(readStore(STORAGE_KEYS.requests, SEED_REQUESTS));
}

/**
 * @param {Omit<Request, "id" | "createdAt" | "updatedAt">} request
 * @returns {Promise<Request>}
 */
export async function addRequest(request) {
  if (API_BASE) {
    try {
      const created = await apiRequest("/requests", {
        method: "POST",
        body: JSON.stringify(request),
      });
      const current = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);
      writeStore(STORAGE_KEYS.requests, [created, ...current.filter((r) => r.id !== created.id)]);
      return created;
    } catch (err) {
      handleApiError("addRequest", err);
    }
  }

  const requests = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);
  const now = new Date().toISOString();
  const id = `r${Date.now()}`;
  /** @type {Request} */
  const newRequest = {
    ...request,
    id,
    status: request.status || "Pending",
    createdAt: now,
    updatedAt: now,
  };
  requests.unshift(newRequest);
  writeStore(STORAGE_KEYS.requests, requests);
  return newRequest;
}

/**
 * Update a donation or request status, keeping linked records in sync.
 * @param {string} id
 * @param {string} status
 * @param {{ shelterName?: string; volunteerName?: string }} [meta]
 * @returns {Promise<Donation | Request>}
 */
export async function updateStatus(id, status, meta = {}) {
  const isRequestStatus = REQUEST_STATUS.includes(status) && !DONATION_STATUS.includes(status);

  if (API_BASE) {
    try {
      const path = isRequestStatus
        ? `/requests/${encodeURIComponent(id)}/status`
        : `/donations/${encodeURIComponent(id)}/status`;
      const updated = await apiRequest(path, {
        method: "PATCH",
        body: JSON.stringify({ status, ...meta }),
      });

      // Mirror update into localStorage cache
      if (isRequestStatus) {
        const requests = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);
        writeStore(
          STORAGE_KEYS.requests,
          requests.map((r) => (r.id === id ? updated : r))
        );
      } else {
        const donations = readStore(STORAGE_KEYS.donations, SEED_DONATIONS);
        writeStore(
          STORAGE_KEYS.donations,
          donations.map((d) => (d.id === id ? updated : d))
        );
      }
      return updated;
    } catch (err) {
      handleApiError("updateStatus", err);
    }
  }

  const now = new Date().toISOString();
  const donations = readStore(STORAGE_KEYS.donations, SEED_DONATIONS);
  const donation = donations.find((d) => d.id === id);

  if (donation && !isRequestStatus) {
    donation.status = /** @type {DonationStatus} */ (status);
    donation.updatedAt = now;
    if (meta.shelterName !== undefined) donation.shelterName = meta.shelterName;
    if (meta.volunteerName !== undefined) donation.volunteerName = meta.volunteerName;
    if (status === "Available") {
      donation.shelterName = undefined;
      donation.volunteerName = undefined;
    }
    writeStore(STORAGE_KEYS.donations, donations);

    const requests = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);
    let requestsChanged = false;
    for (const req of requests) {
      if (req.donationId === id) {
        if (status === "Picked Up" || status === "In Transit") {
          req.status = "Approved";
          req.updatedAt = now;
          requestsChanged = true;
        } else if (status === "Delivered") {
          req.status = "Fulfilled";
          req.updatedAt = now;
          requestsChanged = true;
        } else if (status === "Available") {
          req.status = "Cancelled";
          req.updatedAt = now;
          requestsChanged = true;
        }
      }
    }
    if (requestsChanged) {
      writeStore(STORAGE_KEYS.requests, requests);
    }
    return donation;
  }

  const requests = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);
  const request = requests.find((r) => r.id === id);
  if (request) {
    request.status = /** @type {RequestStatus} */ (status);
    request.updatedAt = now;
    writeStore(STORAGE_KEYS.requests, requests);
    return request;
  }

  throw new Error(`Item with id ${id} not found`);
}

/** @returns {Promise<Stats>} */
export async function getStats() {
  if (API_BASE) {
    try {
      return await apiRequest("/stats");
    } catch (err) {
      handleApiError("getStats", err);
    }
  }

  const donations = readStore(STORAGE_KEYS.donations, SEED_DONATIONS);
  const requests = readStore(STORAGE_KEYS.requests, SEED_REQUESTS);

  const totalDonations = donations.length;
  const openRequests = requests.filter((r) => r.status === "Pending").length;
  const deliveriesCompleted = donations.filter((d) => d.status === "Delivered").length;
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

  return {
    totalDonations,
    openRequests,
    deliveriesCompleted,
    activeVolunteers,
    blanketsDonated,
    familiesHelped,
    partnerShelters,
  };
}
