# SATVIK – A Winter Relief Initiative

> **Connecting Warmth. Spreading Hope.**

A winter donation platform built for **AWS Winter Hacks 2026**, connecting **Donors**, **Shelters / NGOs**, **Volunteers**, and **Admins** across Indian cities to coordinate blankets, jackets, sweaters, winter clothes, and thermal supplies.

## Architecture

```text
React + Vite + TypeScript Frontend (src/)
        │
        ▼  src/api.js (VITE_API_URL, with localStorage fallback)
API Gateway HTTP API  ──(local: AWS SAM local start-api on :3001)
        │
        ▼
AWS Lambda: satvik-api (Node.js 20.x, AWS SDK v3 — backend/lambda/index.mjs)
        │
        ├──▶ DynamoDB: satvik-donations  (PK: id [String])
        └──▶ DynamoDB: satvik-requests   (PK: id [String])
             (local: DynamoDB Local Docker container on :8000)
```

- **Local Development / Demo Mode**: `DYNAMODB_ENDPOINT=http://host.docker.internal:8000` (passed via `backend/env.local.json` to `sam local start-api`) connects the Lambda container to DynamoDB Local (`satvik-dynamodb`).
- **AWS Deployment Mode**: Leaving `DYNAMODB_ENDPOINT` empty (the default in `backend/template.yaml`) uses normal AWS DynamoDB endpoints and IAM role credentials.

> **Honest AWS Account Status:** The newly created AWS account currently returns `SubscriptionRequiredException: The AWS Access Key Id needs a subscription for the service` on DynamoDB, Lambda, and API Gateway in `ap-south-1`. Cloud deployment via `backend/deploy.ps1` / `sam deploy` is prepared and ready, while all verified end-to-end tests in this demo environment run against **AWS SAM Local + DynamoDB Local (Docker)** — not deployed AWS cloud resources.

## API Endpoints

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/donations` | List all donations (newest first) |
| `POST` | `/donations` | Create a new donation |
| `GET` | `/requests` | List all shelter requests (newest first) |
| `POST` | `/requests` | Create a new shelter request |
| `PATCH` | `/donations/{id}/status` | Update donation status (`Available` → `Requested` → `Picked Up` → `In Transit` → `Delivered`) and sync linked requests |
| `PATCH` | `/requests/{id}/status` | Update request status (`Pending`, `Approved`, `Fulfilled`, `Cancelled`) |
| `GET` | `/stats` | Compute live KPI stats across donations and requests |
| `OPTIONS` | `/{proxy+}` | CORS preflight handler |

## Local Setup & Run Instructions

### Prerequisites
- Node.js 20+ and `npm` / `pnpm`
- Docker Desktop (running)
- AWS CLI and AWS SAM CLI

### 1. Start DynamoDB Local (Docker) & create tables

If the `satvik-dynamodb` container and tables are already created, make sure the container is running:

```powershell
docker start satvik-dynamodb
```

*(First-time setup only:)*
```powershell
docker run -d --name satvik-dynamodb -p 8000:8000 amazon/dynamodb-local -jar DynamoDBLocal.jar -sharedDb
aws dynamodb create-table --table-name satvik-donations --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1
aws dynamodb create-table --table-name satvik-requests --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1
```

### 2. Seed sample Indian-city data (idempotent)

```powershell
powershell -ExecutionPolicy Bypass -File backend\seed-local.ps1
```

### 3. Build & start the local SAM API (port 3001)

```powershell
sam build --template-file backend\template.yaml --build-dir backend\.aws-sam\build
sam local start-api --template backend\.aws-sam\build\template.yaml --env-vars backend\env.local.json --host 127.0.0.1 --port 3001 --warm-containers EAGER
```

### 4. Configure & run the frontend

Ensure `.env` (git-ignored) contains:

```env
VITE_API_URL=http://127.0.0.1:3001
```

Then start the Vite dev server:

```bash
npm run dev    # http://localhost:8080
npm run build  # production bundle in dist/
```

If `VITE_API_URL` is unset or the local API is stopped, `src/api.js` automatically falls back to `localStorage` so the UI remains usable offline.

## Security Notes

- No AWS credentials, access keys, or secrets are stored in this repository.
- `.env`, `.env.*`, `.aws-sam/`, and `backend/.aws-sam/` are ignored via `.gitignore`.
- Future AWS deployment (once the AWS account subscription block is cleared) is scripted in `backend/deploy.ps1` and `backend/template.yaml`.
