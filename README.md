
# SATVIK – A Winter Relief Initiative

> **Connecting Warmth. Spreading Hope.**

A technology-driven winter relief coordination platform built for **AWS Winter Hacks 2026**.

## Project Information

| Detail | Information |
|---|---|
| Project Name | SATVIK – A Winter Relief Initiative |
| Developer | Krish Kumar |
| Team Name | Binary Brains |
| Participation | Solo Developer |
| Event | AWS Winter Hacks 2026 |
| Project Category | Social Impact / Winter Relief |
| Development Tools | Dyad, Antigravity, OpenAI (ChatGPT), Anthropic (Claude) |

## Project Overview

SATVIK is a winter relief coordination platform designed to connect donors, shelters, NGOs, volunteers, and administrators through a centralized donation and delivery management system.

The platform focuses on improving the coordination and distribution of essential winter supplies such as blankets, jackets, sweaters, and thermal wear.

SATVIK manages the complete donation journey, from listing available winter essentials to shelter requests, volunteer pickups, and delivery completion.

**Core Workflow:**

Donor → Donation Listing → Shelter Request → Volunteer Pickup → Delivery → Admin Monitoring

## Problem Statement

During harsh Indian winters, vulnerable individuals and families often struggle to access essential winter supplies.

At the same time, donors may have unused blankets, jackets, sweaters, and other winter essentials that could help people in need. Night shelters and NGOs frequently require these supplies but may lack a simple and unified system to coordinate with donors and volunteers.

The absence of a centralized coordination platform can make donation management, request handling, and delivery tracking difficult.

SATVIK aims to address this gap by providing a unified platform that improves visibility, coordination, and transparency throughout the winter relief process.

## Proposed Solution

SATVIK provides four dedicated role-based interfaces.

### 1. Donors
- Submit donations of winter essentials.
- Provide item category, quantity, city, contact details, and additional notes.
- View and track donation status.

### 2. Shelters / NGOs
- Browse available winter donations.
- Request available donations.
- Submit custom requests based on requirements and urgency.
- Prevent duplicate requests for the same available donation.

### 3. Volunteers
- Coordinate donation pickups.
- Update delivery progress through different stages.
- Track donation delivery status.

### 4. Administrators
- Monitor donation and shelter-request statistics.
- View donation categories and platform activity.
- Search and monitor donation records and requests.

The donation lifecycle is:

`Available → Requested → Picked Up → In Transit → Delivered`

## Key Features

- **Role-based dashboards:** Dedicated interfaces for donors, shelters, volunteers, and administrators.
- **Donation management:** Create and manage winter-essential donation listings.
- **Shelter requests:** Browse available donations and submit supply requests.
- **Duplicate-request prevention:** Server-side conflict handling and client-side protection against repeated requests.
- **Delivery tracking:** Track donations through a four-stage delivery workflow.
- **Status synchronization:** Donation status updates automatically synchronize linked shelter requests.
- **Dashboard statistics:** View donation totals, open requests, completed deliveries, and other platform statistics.
- **API error handling:** Validation errors and duplicate-request conflicts are surfaced clearly in the frontend.
- **Fallback support:** The frontend can use localStorage when the API is unavailable or returns a network/server error.
- **Responsive interface:** Designed with a navy, amber, and cream visual theme.
- **3D visual experience:** Lazy-loaded Three.js hero elements and snow particle effects, with mobile handling and WebGL fallback protection.

## Application Workflow

1. A donor lists available winter essentials.
2. A shelter or NGO browses available donations and requests the required items.
3. The system checks availability and prevents duplicate requests.
4. A volunteer coordinates the pickup and updates the donation status.
5. The donation progresses through Picked Up, In Transit, and Delivered.
6. The linked shelter request is synchronized with the donation lifecycle.
7. Administrators monitor donation activity and platform statistics.

## Application Screenshots

Add actual application screenshots in a `screenshots` folder.

### Home Page

![SATVIK Home Page](screenshots/home.png)

### Donor Dashboard

![Donor Dashboard](screenshots/donor.png)

### Shelter Dashboard

![Shelter Dashboard](screenshots/shelter.png)

### Volunteer Dashboard

![Volunteer Dashboard](screenshots/volunteer.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin.png)

## Project Demo

**YouTube Demo:** [Watch SATVIK in Action](YOUR_YOUTUBE_VIDEO_URL)

## Technology Stack

### Frontend
- React 19
- Vite 8
- TypeScript
- Tailwind CSS
- shadcn/ui
- Radix UI
- React Router v6
- React Hook Form
- Zod
- Three.js
- React Three Fiber
- Drei
- GSAP

### Backend
- Node.js 20.x
- AWS Lambda
- AWS SDK for JavaScript v3
- `@aws-sdk/client-dynamodb`
- `@aws-sdk/lib-dynamodb`

### Database and Infrastructure
- Amazon DynamoDB
- Amazon API Gateway (HTTP API v2)
- AWS Serverless Application Model (AWS SAM)
- Docker
- DynamoDB Local
- AWS CLI

## System Architecture

SATVIK follows a serverless backend architecture in which the frontend communicates with HTTP API endpoints, which invoke Lambda functions to process donation and shelter-request operations.

```text
             USER INTERFACES
                     |
                     v
          React + Vite Frontend
                  (src/)
                     |
                     v
               src/api.js
                     |
                     v
          API Gateway HTTP API
                     |
                     v
             AWS Lambda
             Node.js 20.x
                     |
             AWS SDK for JS v3
                     |
              +------+------+
              |             |
              v             v
       DynamoDB          DynamoDB
       Donations         Requests
       Table             Table
```

### Local Development Architecture

```text
React Frontend
     |
     v
http://127.0.0.1:3001
     |
     v
AWS SAM Local API
     |
     v
Lambda Docker Runtime
     |
     v
DynamoDB Local
     |
     v
Docker Container
localhost:8000
```

The frontend uses `src/api.js` as a centralized API abstraction. The `VITE_API_URL` environment variable determines the backend endpoint.

## AWS Services and Implementation

SATVIK is designed around AWS serverless technologies.

| AWS Service / Tool | Purpose | Implementation Status |
|---|---|---|
| AWS Lambda | Processes donation, request, status, and statistics operations | Built and tested locally using SAM |
| Amazon API Gateway | Defines HTTP API routes and connects the frontend to Lambda | Configured in SAM template and tested locally |
| Amazon DynamoDB | Stores donation and shelter-request records | Database operations tested using DynamoDB Local |
| AWS IAM | Provides scoped database permissions | Least-privilege policy defined in SAM template |
| AWS SAM CLI | Defines, validates, builds, and runs the serverless application | Used for local development and testing |
| AWS SDK for JavaScript v3 | Performs DynamoDB operations from Lambda | Integrated into backend |

### Backend Implementation

The Lambda backend implements:

- Donation creation and retrieval.
- Shelter-request creation and retrieval.
- Donation status updates.
- Shelter-request status updates.
- Duplicate-request protection.
- Linked request synchronization.
- Dashboard statistics.

### Local Testing Environment

The serverless backend was tested using:

- AWS SAM CLI.
- Docker.
- AWS Lambda Node.js 20 runtime container.
- DynamoDB Local.

The project includes a SAM template defining the HTTP API, Lambda function, DynamoDB resources, and scoped IAM permissions for future cloud deployment.

### Cloud Deployment Status

**Important: Actual AWS cloud deployment has not yet been completed.**

During development, the newly created AWS account returned the following account-level error when attempting to access AWS services in `ap-south-1`:

`SubscriptionRequiredException: The AWS Access Key Id needs a subscription for the service`

Therefore:

- No live AWS Lambda deployment is claimed.
- No live API Gateway endpoint is claimed.
- No cloud-hosted DynamoDB tables are claimed.
- Backend functionality was verified using AWS SAM Local and DynamoDB Local through Docker.

The project is structured for future AWS deployment once the account-level restriction is resolved.

### Local vs. AWS Deployment Mode

**Local Mode**

- Uses `backend/env.local.json`.
- Runs the API using `sam local start-api`.
- Connects the Lambda container to DynamoDB Local through `host.docker.internal:8000`.

**AWS Deployment Mode**

- Uses the AWS endpoints configured by the AWS SDK.
- Uses IAM execution-role permissions.
- Uses the AWS SAM template and deployment script.
- Requires an activated AWS account and successful cloud deployment.

## Backend API Documentation

| Method | Route | Description |
|---|---|---|
| GET | `/donations` | List all donations (newest first) |
| POST | `/donations` | Create a donation |
| PATCH | `/donations/{id}/status` | Update donation status |
| GET | `/requests` | List all shelter requests |
| POST | `/requests` | Create a shelter request |
| PATCH | `/requests/{id}/status` | Update shelter-request status |
| GET | `/stats` | Compute dashboard statistics |
| OPTIONS | `/{proxy+}` | Handle CORS preflight requests |

### API Validation

**Donation creation (`POST /donations`)**

Required fields:
- `donorName`
- `donorCity`
- `itemType`
- `quantity` greater than zero

**Shelter request creation (`POST /requests`)**

Required fields:
- `shelterName`
- `shelterCity`
- `itemType`
- `quantity` greater than zero

**Donation status updates**

Supported lifecycle:

`Available → Requested → Picked Up → In Transit → Delivered`

The API returns a `409 Conflict` when a request attempts to reserve a donation that is no longer available.

**Shelter request statuses**

- Pending
- Approved
- Fulfilled
- Cancelled

## Project Folder Structure

```text
satvik-winter-relief/
├── backend/
│   ├── lambda/
│   │   ├── index.mjs
│   │   ├── package.json
│   │   └── package-lock.json
│   ├── template.yaml
│   ├── env.local.json
│   ├── seed-local.ps1
│   └── deploy.ps1
├── src/
│   ├── api.js
│   ├── App.tsx
│   ├── components/
│   ├── pages/
│   ├── three/
│   └── lib/
├── screenshots/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- Node.js 20 or later
- npm or pnpm
- Docker Desktop
- AWS CLI
- AWS SAM CLI

## Complete Local Setup Instructions

### 1. Clone the Repository

```powershell
git clone https://github.com/krish028kumar/satvik-winter-relief.git
cd satvik-winter-relief
```

### 2. Start DynamoDB Local

If the `satvik-dynamodb` container already exists:

```powershell
docker start satvik-dynamodb
```

For first-time setup:

```powershell
docker run -d --name satvik-dynamodb -p 8000:8000 amazon/dynamodb-local -jar DynamoDBLocal.jar -sharedDb
```

### 3. Create DynamoDB Local Tables

Run these commands for first-time setup:

```powershell
aws dynamodb create-table --table-name satvik-donations --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1

aws dynamodb create-table --table-name satvik-requests --attribute-definitions AttributeName=id,AttributeType=S --key-schema AttributeName=id,KeyType=HASH --billing-mode PAY_PER_REQUEST --endpoint-url http://localhost:8000 --region ap-south-1
```

### 4. Seed Sample Data

```powershell
powershell -ExecutionPolicy Bypass -File backend\seed-local.ps1
```

The seed script initializes sample donation and shelter-request records across Indian cities.

### 5. Build and Start the SAM Local API

```powershell
sam build --template-file backend\template.yaml --build-dir backend\.aws-sam\build

sam local start-api --template backend\.aws-sam\build\template.yaml --env-vars backend\env.local.json --host 127.0.0.1 --port 3001 --warm-containers EAGER
```

The local API will be available at:

`http://127.0.0.1:3001`

### 6. Configure Environment Variables

Copy `.env.example` to `.env` and configure:

```env
VITE_API_URL=http://127.0.0.1:3001
```

### 7. Start the Frontend

Open another terminal:

```powershell
npm install
npm run dev
```

The frontend will be available at:

`http://localhost:8080`

To generate a production build:

```powershell
npm run build
```

## Testing and Verification

The backend and frontend were tested through local development workflows.

### API Testing

The following were verified:

- CORS preflight requests.
- Donation retrieval.
- Shelter-request retrieval.
- Donation creation.
- Shelter-request creation.
- Donation status updates.
- Linked request synchronization.
- Dashboard statistics.
- Input validation.
- Missing-record handling.
- Duplicate-request conflict handling.

### Database Persistence

Direct DynamoDB Local queries were used to verify that donation and shelter-request records were persisted.

### End-to-End Workflow

1. Open `/donor` and create a donation.
2. Open `/shelter` and request the available donation.
3. Open `/volunteer` or `/tracking` and advance its status.
4. Verify the status progression from Requested to Picked Up, In Transit, and Delivered.
5. Open `/admin` and verify updated dashboard statistics and activity.

### Fallback Testing

When the local API is unavailable, the frontend can fall back to localStorage for supported operations.

### Build and Code Validation

The following checks were performed successfully during development:

- `sam validate`
- `sam build`
- `node --check backend/lambda/index.mjs`
- `npx tsc --noEmit`
- `npx eslint`
- `npm run build`

## Known Limitations

- Actual AWS cloud deployment is pending resolution of the account-level `SubscriptionRequiredException`.
- Login and role selection currently use a lightweight demo switcher without Amazon Cognito authentication.
- Live GPS tracking is outside the scope of the current prototype. Delivery progress is represented through a four-stage status timeline.
- The current local backend uses DynamoDB Local rather than cloud-hosted DynamoDB.

## Future Enhancements

- Deploy the serverless backend to actual AWS cloud infrastructure.
- Integrate Amazon Cognito for secure authentication and role-based access.
- Add live delivery location tracking.
- Introduce notification support for donation and request updates.
- Improve analytics for donation distribution and shelter requirements.
- Expand NGO and shelter participation across more Indian cities.


## AI Development Tools Used

- **Dyad** — Initial React, Vite, and Tailwind CSS project scaffolding and UI development.
- **Antigravity** — AI-assisted coding, debugging, backend integration, testing, and documentation.
- **OpenAI (ChatGPT)** — Technical architecture guidance, code analysis, debugging, problem-solving, and development assistance.
- **Anthropic (Claude)** — Code review assistance, technical reasoning, implementation suggestions, and documentation support.

AI tools were used as development assistants throughout the project. The developer was responsible for reviewing generated suggestions, integrating components, validating functionality, and making final implementation decisions.


## Repository

**GitHub:** https://github.com/krish028kumar/satvik-winter-relief

---

> **SATVIK – Connecting Warmth. Spreading Hope.**
>
> Making winter relief coordination more organized, transparent, and accessible through technology.
