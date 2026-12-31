# Service Desk API

A containerized Service Desk application that allows requesters to create and track support tickets while agents manage assigned tickets and their status.

## 1. Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- Nginx

**Backend**
- Node.js
- Express
- TypeScript
- Prisma ORM
- JWT authentication
- bcrypt password hashing

**Database**
- PostgreSQL 16

**DevOps and CI/CD**
- Docker and Docker Compose
- GitHub Actions
- GitHub Container Registry (GHCR)
- Git-based immutable image tags

## 2. System Architecture

```mermaid
flowchart TD
    U[Requester / Agent] --> F[React Frontend]
    F --> N[Nginx]
    N --> B[Express REST API]
    B --> P[Prisma ORM]
    P --> D[(PostgreSQL)]
    B --> H[Health and Version Endpoints]
```

The application consists of three Docker services:

- **Frontend:** Serves the React application through Nginx.
- **Backend:** Provides authentication and ticket management APIs.
- **Database:** Stores users, tickets and ticket events.

PostgreSQL uses a named Docker volume (`pgdata`) to preserve data across container recreation and application deployments.

## 3. Application Features

### Authentication and Authorization
- Requester and Agent roles.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.

### Requester
- Log in to the application.
- Create support tickets.
- View their own tickets.
- Delete their own open tickets.

### Agent
- View assigned tickets.
- Update ticket status.
- Manage ticket progress.

### Ticket Management
- Ticket priorities and statuses.
- Automatic agent assignment.
- Ticket event history.
- Audit information containing the actor and timestamp.

Ticket transitions include:

`OPEN → IN_PROGRESS → RESOLVED`

## 4. Project Structure

```text
service desk/
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── tests/
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── .github/
│   └── workflows/
│       └── ci.yml
├── evidence/
├── compose.yaml
├── compose.unhealthy.yaml
├── .env.example
├── .gitignore
└── README.md
```

## 5. Local Setup

### Prerequisites
- Git
- Docker Desktop
- Docker Compose

### Clone the repository

```bash
git clone https://github.com/nahdiya-niyas/service-desk-api.git
cd service-desk-api
```

### Configure environment variables

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Update the values in `.env` with suitable local database credentials and a secure JWT secret.

Do not commit `.env` or expose real credentials.

### Start the application

```bash
docker compose up --build -d
```

Docker Compose starts the database, backend and frontend. The backend waits for the database health check and applies database migrations through its container entrypoint.

### Access the application

- Frontend: http://localhost
- Backend readiness: http://localhost:3000/health/ready
- Backend liveness: http://localhost:3000/health/live
- Deployment version: http://localhost:3000/version

## 6. Sample Accounts

The development seed data provides sample accounts.

| Role | Email | Password |
|---|---|---|
| Requester | alice@example.com | password123 |
| Requester | bob@example.com | password123 |
| Agent | carol@example.com | password123 |
| Agent | david@example.com | password123 |

These credentials are for demonstration purposes only.

## 7. Testing

Backend tests use Jest and Supertest.

Run backend tests:

```powershell
cd backend
npm ci
npx prisma generate
npm test
```

The backend test suite passed with:

- 2 test suites passed.
- 31 tests passed.

Build the backend:

```powershell
npm run build
```

Build the frontend:

```powershell
cd ..\frontend
npm ci
npm run build
```

## 8. CI/CD Pipeline

GitHub Actions automatically runs the pipeline when changes are pushed to the `main` branch or a pull request targets `main`.

The workflow includes:

1. Install backend dependencies.
2. Generate Prisma Client.
3. Execute backend tests.
4. Build the backend.
5. Install frontend dependencies.
6. Build the frontend.
7. Build Docker images.
8. Publish Docker images to GHCR on pushes to `main`.

The Docker image publishing job depends on successful backend and frontend jobs.

### Published images

Backend:

`ghcr.io/nahdiya-niyas/service-desk-api-backend`

Frontend:

`ghcr.io/nahdiya-niyas/service-desk-api-frontend`

### Immutable image tags

Images use commit-derived tags:

`sha-<full-git-commit-sha>`

Example deployed release:

`sha-c1095fdb488f50557fa28cddccfe57e2964450a4`

This makes it possible to identify and restore a specific application version.

## 9. Deployment Verification

Check running containers:

```powershell
docker compose ps
```

Check backend readiness:

```powershell
Invoke-RestMethod http://localhost:3000/health/ready
```

Check deployed version:

```powershell
Invoke-RestMethod http://localhost:3000/version
```

The version endpoint reports:
- Application version.
- Git commit SHA.
- Docker image tag.

## 10. Rollback Demonstration

The rollback demonstration uses a deliberately faulty health-check configuration to simulate an unhealthy release.

### Step 1: Deploy the healthy release

Deploy the published GHCR images using their commit-specific tags.

Verify the application and database are healthy.

### Step 2: Create a test ticket

Create a ticket titled:

`Rollback Persistence Test`

This ticket is used to verify database persistence.

### Step 3: Simulate an unhealthy deployment

A temporary Compose override changes the backend health-check endpoint to an invalid endpoint.

```powershell
docker compose -f compose.yaml -f compose.unhealthy.yaml up -d --no-deps backend
```

Check the health status:

```powershell
Start-Sleep -Seconds 30
docker inspect servicedesk-backend-1 --format '{{.State.Health.Status}}'
```

Expected result:

`unhealthy`

### Step 4: Restore the known-good release

Select the previous published image tags:

```powershell
$sha = "c1095fdb488f50557fa28cddccfe57e2964450a4"
$tag = "sha-$sha"

$env:BACKEND_IMAGE = "ghcr.io/nahdiya-niyas/service-desk-api-backend:$tag"
$env:FRONTEND_IMAGE = "ghcr.io/nahdiya-niyas/service-desk-api-frontend:$tag"
$env:IMAGE_TAG = $tag
$env:GIT_COMMIT_SHA = $sha
```

Restore the original Compose configuration:

```powershell
docker compose up -d --no-build backend frontend
```

Verify recovery:

```powershell
docker compose ps
Invoke-RestMethod http://localhost:3000/health/ready
```

### Step 5: Verify database persistence

Log in again and check that `Rollback Persistence Test` still exists.

The PostgreSQL named volume is retained throughout the demonstration.

**Important:** Never use `docker compose down -v` during deployment or rollback because it removes named volumes.

This demonstration simulates an unhealthy release through a faulty health-check configuration. It does not represent a separately built faulty application image.

## 11. Evidence

The `evidence/` directory contains deployment and rollback evidence, including:

- Healthy deployment status.
- Deployed image version and commit.
- Database readiness.
- Ticket before failure.
- Unhealthy health-check result.
- Successful rollback.
- Ticket after rollback.
- Backend logs and final container status.

Screenshots and command outputs are retained to support the demonstration.

## 12. Security and Reliability

- Passwords are hashed using bcrypt.
- JWT authentication protects application endpoints.
- Role-based authorization restricts access.
- Environment variables are used for sensitive configuration.
- Database credentials are not committed to the repository.
- Backend Docker image uses a non-root runtime user.
- Database health checks are configured.
- Backend health checks are configured.
- PostgreSQL data is stored in a persistent named volume.
- Commit-specific image tags support version traceability and rollback.

## 13. Assumptions and Limitations

- This project is designed as a local/sandbox demonstration.
- Sample credentials are intended only for development.
- The rollback demonstration uses a simulated health-check failure rather than a faulty application image.
- A production deployment would require additional security hardening, monitoring and operational controls.
- The current CI workflow performs tests, builds and Docker image publishing; separate lint checks are not yet configured.

## 14. AI and Tool Assistance

AI tools were used for development assistance, debugging, documentation support and troubleshooting. All generated changes were reviewed and tested as part of the implementation.

---

**Repository:** https://github.com/nahdiya-niyas/service-desk-api
