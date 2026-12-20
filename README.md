# SATVIK – A Winter Relief Initiative

A winter donation platform connecting **Donors**, **Shelters / NGOs**, **Volunteers**, and **Admins** across Indian cities to coordinate blankets, jackets, sweaters, winter clothes, and thermal supplies.

## Architecture

```text
React + Vite Frontend (src/)
        │
        ▼  src/api.js (VITE_API_URL, with localStorage fallback)
Amazon API Gateway (HTTP API v2, CORS enabled)
        │
        ▼
AWS Lambda — satvik-api (Node.js 20.x, AWS SDK v3)
        │
        ├──▶ DynamoDB: satvik-donations  (PK: id [String], on-demand)
        └──▶ DynamoDB: satvik-requests   (PK: id [String], on-demand)
```

## AWS Services Used (`ap-south-1`)

- **Amazon API Gateway (HTTP API)**: `satvik-api-gw` exposing `GET/POST /donations`, `GET/POST /requests`, `PATCH /donations/{id}/status`, `PATCH /requests/{id}/status`, `GET /stats`, and `OPTIONS /{proxy+}` with CORS enabled.
- **AWS Lambda**: `satvik-api` (`nodejs20.x`, single handler in `backend/lambda/index.mjs`) using AWS SDK v3 DynamoDB Document Client.
- **Amazon DynamoDB**: On-demand tables `satvik-donations` and `satvik-requests` (partition key: `id`, String).
- **AWS IAM**: `satvik-api-role` with `AWSLambdaBasicExecutionRole` and a scoped inline policy for both tables.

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

## Deploy the Backend

Ensure AWS CLI is configured and your account has active access to DynamoDB, Lambda, IAM, and API Gateway in `ap-south-1`:

```powershell
powershell -ExecutionPolicy Bypass -File backend\deploy.ps1
```

The script is idempotent (safe to re-run), seeds 8 Indian-city sample donations and 4 linked requests only if those IDs do not exist, and prints the deployed API URL.

Copy the printed URL into `.env` (git-ignored):

```env
VITE_API_URL=https://<api-id>.execute-api.ap-south-1.amazonaws.com
```

## Run the Frontend Locally

```bash
pnpm install   # or npm install
npm run dev    # http://localhost:8080
npm run build  # production bundle in dist/
```

If `VITE_API_URL` is unset or the API cannot be reached, `src/api.js` automatically falls back to `localStorage` with seeded sample data so the app remains usable offline.

## Security Notes

- No AWS credentials or secrets are stored in this repository.
- `.env` is excluded via `.gitignore`.
