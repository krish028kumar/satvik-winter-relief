# SATVIK – A Winter Relief Initiative

> **Connecting Warmth. Spreading Hope.**

Built for **AWS Winter Hacks 2026**.

## Problem Statement

During harsh Indian winters, generous donors often have spare blankets, jackets, sweaters, and thermal wear, while night shelters and NGOs urgently need them — yet there is no simple, unified coordination layer connecting donors, shelters, volunteers, and administrators with transparent delivery tracking.

## Proposed Solution

**SATVIK** is a role-based winter relief platform that connects all four participants through a single API and real-time status pipeline:

`Available → Requested → Picked Up → In Transit → Delivered`

- **Donors** list winter essentials with quantity, city, contact details, and notes.
- **Shelters / NGOs** browse available donations, request items (preventing duplicates), or submit custom requests by urgency.
- **Volunteers** accept requested pickups and advance delivery status step by step with visual tracking.
- **Admins** monitor live KPI totals, category breakdowns, and searchable activity across all donations and requests.

## Key Features

- Responsive navy, amber, and cream glassmorphism UI with lazy-loaded Three.js 3D hero and snow particles (disabled on mobile, protected by an error boundary and WebGL fallback).
- Single frontend data layer (`src/api.js`) backed by AWS SAM / API Gateway / Lambda / DynamoDB via `VITE_API_URL`, with automatic `localStorage` fallback if the API is unreachable.
- Client error propagation (`400`, `404`, `409`) so validation and duplicate-request conflicts surface clearly in the UI.
- Complete status lifecycle synchronization: updating a donation to `Picked Up`, `In Transit`, `Delivered`, or releasing it back to `Available` automatically syncs linked shelter requests.
- End-to-end sample seed data across Indian cities (Bengaluru, Delhi, Hyderabad, Chennai, Mumbai, Shimla, Jaipur, Kolkata).

## Technology Stack

**Frontend**
- React 19, Vite 8, TypeScript, Tailwind CSS, shadcn/ui, Radix UI
- React Router v6, React Hook Form + Zod
- Three.js / React Three Fiber / Drei (lazy-loaded with error boundary) & GSAP

**Backend**
- AWS Lambda (Node.js 20.x, AWS SDK v3 `@aws-sdk/client-dynamodb` + `@aws-sdk/lib-dynamodb`)
- Amazon API Gateway (HTTP API v2 with CORS)
- Amazon DynamoDB (on-demand tables, partition key `id` String)
- AWS SAM (`backend/template.yaml`)

## System Architecture

```text
React + Vite Frontend (src/)
        │
        ▼  src/api.js (VITE_API_URL, localStorage fallback on network/5xx failure)
API Gateway HTTP API  ── Local: sam local start-api on http://127.0.0.1:3001
        │
        ▼
AWS Lambda: satvik-api (Node.js 20.x, AWS SDK v3 — backend/lambda/index.mjs)
        │
        ├──▶ DynamoDB: satvik-donations  (PK: id [String])
        └──▶ DynamoDB: satvik-requests   (PK: id [String])
             Local: DynamoDB Local Docker container on http://localhost:8000
```

## AWS Services & Status

| Service | Intended Role | Current Status |
| --- | --- | --- |
| **Amazon API Gateway (HTTP API)** | Public REST endpoint with CORS routing to Lambda | Defined in `backend/template.yaml` and `backend/deploy.ps1`; **tested locally** via `sam local start-api` (`:3001`) |
| **AWS Lambda (Node.js 20.x)** | Single serverless handler for all 7 routes (`backend/lambda/index.mjs`) | Built & **tested locally** inside AWS Lambda Node.js 20 Docker runtime |
| **Amazon DynamoDB** | Persistent NoSQL tables `satvik-donations` and `satvik-requests` | **Tested locally** via `amazon/dynamodb-local` Docker container (`:8000`) |
| **AWS IAM** | Least-privilege execution role (`DynamoDBCrudPolicy` / scoped inline policy) | Defined in `backend/template.yaml` and `backend/deploy.ps1` |

> **Honest Cloud Deployment Status:** Real AWS cloud deployment is currently blocked because the newly created AWS account returns:
> `SubscriptionRequiredException: The AWS Access Key Id needs a subscription for the service`
> when calling DynamoDB, Lambda, and API Gateway in `ap-south-1`. No cloud resources are claimed as deployed. All verified backend tests in this repository ran against **AWS SAM Local + DynamoDB Local (Docker)**.

### Local vs. AWS Deployment Mode

- **Local mode:** Pass `backend/env.local.json` to `sam local start-api`. It sets `DYNAMODB_ENDPOINT=http://host.docker.internal:8000` so the Lambda container reaches DynamoDB Local on the host.
- **AWS deployment mode:** `DYNAMODB_ENDPOINT` defaults to `""` in `backend/template.yaml`, so Lambda automatically uses normal AWS DynamoDB endpoints and IAM role credentials.

## Backend API Documentation

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/donations` | List all donations (newest first) |
| `POST` | `/donations` | Create a donation (`donorName`, `donorCity`, `itemType`, `quantity > 0` required) |
| `PATCH` | `/donations/{id}/status` | Update donation status (`Available` → `Requested` → `Picked Up` → `In Transit` → `Delivered`); returns `409` if requesting a non-available donation; syncs linked requests |
| `GET` | `/requests` | List all shelter requests (newest first) |
| `POST` | `/requests` | Create a shelter request (`shelterName`, `shelterCity`, `itemType`, `quantity > 0` required) |
| `PATCH` | `/requests/{id}/status` | Update request status (`Pending`, `Approved`, `Fulfilled`, `Cancelled`) |
| `GET` | `/stats` | Compute live KPI totals across donations and requests |
| `OPTIONS` | `/{proxy+}` | CORS preflight handler |

## Project Folder Structure

```text
satvik-winter-relief/
├── backend/
│   ├── lambda/
│   │   ├── index.mjs          # Single Node.js 20 AWS SDK v3 handler
│   │   ├── package.json
│   │   └── package-lock.json
│   ├── template.yaml          # AWS SAM template (HTTP API, Lambda, least-privilege IAM)
│   ├── env.local.json         # Local env overrides pointing Lambda at DynamoDB Local
│   ├── seed-local.ps1         # Idempotent seed script (8 donations, 4 requests)
│   └── deploy.ps1             # Idempotent AWS CLI deploy script (for activated accounts)
├── src/
│   ├── api.js                 # Single API abstraction with localStorage fallback
│   ├── App.tsx                # Routes (/, /donor, /shelter, /volunteer, /tracking, /admin, /donation/:id, /login, /get-started)
│   ├── components/            # Navbar, Footer, DashboardLayout, GlassCard, CanvasErrorBoundary, UI primitives
│   ├── pages/                 # Home, Donor, Shelter, Volunteer, Admin, DonationDetails, Login, GetStarted, NotFound
│   ├── three/                 # Lazy-loaded HeroCanvas, SnowParticles, WarmthObject, DonationCards3D
│   └── lib/                   # GSAP animation helpers and utilities
├── .env.example               # Example environment configuration (safe to commit)
├── .gitignore                 # Ignores .env, credentials, node_modules, dist, .aws-sam
└── package.json
```

## Prerequisites

- **Node.js 20+** and `npm` / `pnpm`
- **Docker Desktop** (running)
- **AWS CLI**
- **AWS SAM CLI** (tested with v1.175.0)

## Complete Local Setup Instructions

### 1. Start DynamoDB Local (Docker)

If the `satvik-dynamodb` container already exists:

```powershell
docker start satvik-dynamodb
```

First-time setup:

```powershell
docker run -d --name satvik-dynamodb -p 8000:8000 amazon/dynamodb-local -jar DynamoDBLocal.jar -sharedDb
```

### 2. Create DynamoDB Local tables (first time only)

```powershell
aws dynamodb create-table --table-name satvik-donations --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1
aws dynamodb create-table --table-name satvik-requests --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1
```

### 3. Seed sample Indian-city data (idempotent)

```powershell
powershell -ExecutionPolicy Bypass -File backend\seed-local.ps1
```

### 4. Build & start the SAM local API (port 3001)

```powershell
sam build --template-file backend\template.yaml --build-dir backend\.aws-sam\build
sam local start-api --template backend\.aws-sam\build\template.yaml --env-vars backend\env.local.json --host 127.0.0.1 --port 3001 --warm-containers EAGER
```

### 5. Configure environment variables

Copy `.env.example` to `.env` (`.env` is git-ignored):

```env
VITE_API_URL=http://127.0.0.1:3001
```

### 6. Start the frontend

```powershell
npm run dev    # http://localhost:8080
npm run build  # production bundle in dist/
```

## Testing Instructions

- **API smoke test:** Hit `http://127.0.0.1:3001/donations`, `/requests`, and `/stats` with `curl` or PowerShell `Invoke-RestMethod`.
- **Verify DynamoDB Local records:**
  ```powershell
  aws dynamodb scan --table-name satvik-donations --endpoint-url http://localhost:8000 --region ap-south-1 --select COUNT
  aws dynamodb scan --table-name satvik-requests --endpoint-url http://localhost:8000 --region ap-south-1 --select COUNT
  ```
- **End-to-end UI flow:**
  1. `/donor` → List a new donation.
  2. `/shelter` → Request that available donation (status becomes `Requested`, linked request is created).
  3. `/volunteer` or `/tracking` → Advance status `Requested` → `Picked Up` → `In Transit` → `Delivered`.
  4. `/admin` → Confirm updated KPIs, category chart, and activity table.
- **Fallback mode:** Stop the SAM API and reload — `src/api.js` automatically falls back to `localStorage` on network/5xx failure.

## Known Limitations

- Cloud deployment to AWS (`ap-south-1`) is blocked by the account-level `SubscriptionRequiredException` noted above.
- Login / role selection is a lightweight demo switcher without Cognito authentication.
- Live GPS map tracking is out of scope for the hackathon prototype; delivery tracking uses the 4-stage status timeline.

## AI Development Tools Used

- **Dyad** — Initial React + Vite + Tailwind UI scaffolding.
- **Antigravity (Google DeepMind)** — Bug fixing, 3D stability hardening, AWS SAM + Lambda + DynamoDB Local integration, testing, and documentation.
