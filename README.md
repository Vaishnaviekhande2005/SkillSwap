# SkillSwap — Skill Exchange Platform

SkillSwap is a peer-to-peer learning platform where members share skills they can teach and request skills they want to learn. Exchanges are coordinated through requests rather than payments.

## Problem statement

People often have useful knowledge to share but lack an accessible way to find someone who can teach them something in return. SkillSwap helps members discover one another and coordinate reciprocal learning.

## Project objectives

- Make it easy to publish and discover teachable skills.
- Support a complete exchange-request workflow between members.
- Keep profile, skill, request, dashboard and preference data in MongoDB.
- Protect authenticated operations and user data.
- Provide a responsive interface without changing the existing product design.

## Features

- Account registration, login, logout and session restoration.
- Profile editing and persisted notification preferences.
- Skill creation, editing and archiving; archived skills are removed from discovery while exchange history is retained.
- Skill discovery by text, category and level. Text search uses MongoDB full-text indexes and returns at most 100 results.
- Exchange requests with accept/reject decisions and ownership checks.
- Dashboard statistics and recent request activity from the database.
- Protected application routes, loading/error states and success messages.
- A separate administrator panel with MongoDB-backed overview, user controls, skill moderation and read-only exchange monitoring.
- Backend-enforced role authorization; inactive accounts are denied and their existing sessions are revoked.
- HttpOnly cookie authentication; the frontend does not store JWTs in LocalStorage.

Notification preferences are persisted, but delivery through email, push or another external channel is not currently implemented.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express 5, Mongoose, Zod |
| Database | MongoDB |
| Authentication | JWT, bcryptjs, HttpOnly cookies |
| Quality tools | ESLint, TypeScript, Node.js test runner, Supertest |

## Architecture

```mermaid
flowchart LR
  Browser[React + TypeScript frontend] -->|JSON API, credentials included| API[Express REST API]
  API --> Auth[JWT cookie authentication]
  API --> Models[Mongoose models and validation]
  Models --> DB[(MongoDB)]
```

The frontend sends requests through `src/lib/api.ts`. The API validates input, authorizes protected operations, and reads or writes data through Mongoose. Registration and login issue an HttpOnly session cookie; `/api/auth/me` restores the session after a reload. Logout revokes existing sessions by incrementing the account's token version and clears the cookie.

## Requirements

- Node.js 22 LTS (or a compatible current LTS release)
- npm
- A running MongoDB instance, local or hosted

## Installation and setup

### 1. Configure MongoDB and the backend

In PowerShell:

```powershell
cd .\backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env`:

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/skillswap
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12
```

Use your MongoDB connection string for `MONGODB_URI`. Replace the placeholder JWT secret with a private random value of at least 32 characters. For example, generate one locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env` files or share secrets. The checked-in `.env.example` files contain placeholders only.

Password reset email delivery requires all five SMTP settings in `backend/.env`:

```dotenv
SMTP_HOST=smtp.your-provider.example
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASSWORD=your-provider-app-password
SMTP_FROM=noreply@your-domain.example
```

Use the SMTP host, port, credentials/app password, and verified sender address from your email provider. Port `465` uses implicit TLS; other configured ports use the provider's SMTP transport. Keep these values private. If they are not configured, `/api/auth/forgot-password` returns `503` and does not claim that an email was sent.

Start the API in its own terminal:

```powershell
cd .\backend
npm run dev
```

The API listens on `http://localhost:5000` by default. Check `/api/health/ready` to confirm that the server can reach MongoDB.

### Provision the initial administrator

There is no public administrator registration. After MongoDB is configured, set the bootstrap values in the local `backend/.env` file and run the one-time seed command:

```dotenv
BOOTSTRAP_ADMIN_NAME=Platform Administrator
BOOTSTRAP_ADMIN_EMAIL=admin@example.com
BOOTSTRAP_ADMIN_PASSWORD=use-a-unique-password-of-at-least-12-characters
```

```powershell
cd .\backend
npm run seed:admin
```

The script hashes the password, refuses to promote an existing account, and refuses to create another administrator once one exists. Remove the bootstrap values from `.env` after successful provisioning. Never commit or share the `.env` file. Administrators sign in at `/admin/login`; public registration always creates a regular user.

### 2. Configure and run the frontend

In a second terminal from the project root:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend uses `VITE_API_URL=http://localhost:5000/api` by default. Set `CLIENT_ORIGIN` in `backend/.env` to the exact frontend origin (including scheme and port). Keep the frontend and API on the same site for the development `SameSite=Lax` session cookie to work.

For production, serve the frontend and API over HTTPS, set `NODE_ENV=production` so session cookies are Secure, configure the exact frontend origin, and provide production-grade MongoDB and JWT secrets through the deployment environment.

## Development commands

Run these commands from the project root:

```powershell
npm run typecheck
npm run lint
npm run build
```

Run backend integration tests and its dependency audit from `backend`:

```powershell
cd .\backend
npm test
npm audit
```

Run `npm audit` separately from the project root to audit frontend dependencies. The backend integration test uses the local `skillswap_backend_test` database and drops that database before and after the test. **Only run it when that dedicated test database is disposable and contains no data you need.** The frontend currently has no automated unit or end-to-end test script.

## REST API

Base URL: `http://localhost:5000/api`. Protected routes require the `skillswap_session` HttpOnly cookie issued by registration or login. The browser sends it automatically with API requests. Requests from an unconfigured origin are rejected.

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Create an account and set a session cookie |
| `POST` | `/auth/login` | Public | Verify credentials and set a session cookie |
| `POST` | `/auth/forgot-password` | Public, rate-limited | Send a single-use, 15-minute reset link if the account exists |
| `POST` | `/auth/reset-password` | Public, rate-limited | Consume the reset token, hash the new password, and revoke prior sessions |
| `GET` | `/auth/me` | Session | Return the currently authenticated user |
| `POST` | `/auth/logout` | Session | Revoke the session and clear the cookie |

Forgot-password accepts `{ "email": "member@example.com" }`. Reset-password accepts `{ "token": "<link-token>", "newPassword": "<new-password>" }`; the frontend also requires matching confirmation. Reset tokens are random, stored only as SHA-256 hashes, expire after 15 minutes, and are consumed atomically. Passwords are hashed with the existing bcrypt salt-round configuration.

Administrator authentication uses the same HttpOnly session cookie, but only accepts provisioned administrator accounts:

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/admin/auth/login` | Public, rate-limited | Authenticate an active administrator and set a session cookie |
| `GET` | `/admin/auth/me` | Administrator | Verify administrator access and return the session user |
| `POST` | `/admin/auth/logout` | Administrator | Revoke the administrator session and clear the cookie |

Public registration ignores any submitted role and creates a `user`. The administrator role can only be assigned by the one-time local bootstrap process; all `/admin` management APIs also enforce the role on the backend.

Registration body:

```json
{
  "name": "Avery Member",
  "email": "avery@example.com",
  "password": "use-a-unique-password"
}
```

Login accepts `email` and `password`. Authenticated responses do not include the JWT in JSON.

### Users and preferences

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/users/public` | Public | Browse public member profiles and total count |
| `GET` | `/users` | Session | List other members |
| `GET` | `/users/me` | Session | Get the current profile |
| `PATCH` | `/users/me` | Session | Update profile fields (`name`, `bio`, `location`, `avatarColor`) |
| `GET` | `/users/me/notification-preferences` | Session | Get persisted notification preferences |
| `PATCH` | `/users/me/notification-preferences` | Session | Update one or more preference booleans |

### Skills

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/skills` | Public | Browse skills; optional `search`, `category` and `level` query parameters |
| `GET` | `/skills/mine` | Session | List the current member's active skills |
| `GET` | `/skills/:id` | Public | Get an active skill |
| `POST` | `/skills` | Session | Add a skill |
| `PATCH` | `/skills/:id` | Owner | Edit an active skill |
| `DELETE` | `/skills/:id` | Owner | Archive a skill and close its pending requests without deleting history |

Example skill body:

```json
{
  "title": "Watercolor basics",
  "category": "Design",
  "level": "Beginner",
  "description": "Learn essential watercolor techniques through guided practice."
}
```

Text search is word-based (MongoDB full-text search), not arbitrary substring matching. Search strings are limited to 100 characters and results are capped at 100.

### Exchange requests

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/requests` | Session | List requests; optional `direction=incoming\|outgoing\|all` and `status=pending\|accepted\|rejected` |
| `POST` | `/requests` | Session | Request an exchange |
| `PATCH` | `/requests/:id/status` | Recipient | Accept or reject a pending request |

Create a request with `{ "skillId": "<skill-id>", "message": "..." }`. Decide a request with `{ "status": "accepted" }` or `{ "status": "rejected" }`. Decisions are applied atomically; a second concurrent decision receives a conflict response.

### Dashboard, statistics and health

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/dashboard` | Session | Database-backed dashboard summary and recent activity |
| `GET` | `/stats` | Public | Public member, active-skill and accepted-exchange counts |
| `GET` | `/health` | Public | API and database connection status |
| `GET` | `/health/ready` | Public | Readiness status; returns `503` if MongoDB is unavailable |

### Administrator APIs

All management endpoints below require an authenticated administrator cookie. Lists are paginated (`page`, default `1`; `limit`, default `20`, maximum `100`).

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/admin/dashboard` | Live user, skill and request totals from MongoDB |
| `GET` | `/admin/users` | Search by member name or email; filter with `status=all\|active\|inactive` |
| `GET` | `/admin/users/:id` | View a member profile |
| `PATCH` | `/admin/users/:id/status` | Activate/deactivate a regular account with `{ "isActive": true }` or `{ "isActive": false }`; deactivation revokes sessions |
| `GET` | `/admin/skills` | Search skills; filter with `status=all\|listed\|archived`; includes the owner |
| `PATCH` | `/admin/skills/:id/archive` | Archive a listing; pending requests are rejected and history is retained |
| `GET` | `/admin/requests` | Read-only request monitoring with `status=all\|pending\|accepted\|rejected` |

Administrators cannot deactivate administrator accounts in the user-management UI/API, which prevents accidental loss of the active administrator account. Exchange management is intentionally read-only; administrators cannot rewrite participant decisions or completed history.

Common API errors use a JSON `message` field. Validation failures may also include `errors`. Typical statuses are `400` for invalid input, `401` for missing/invalid authentication, `403` for an untrusted request origin, `404` for missing or unauthorized resources, and `409` for duplicate or already-resolved operations.

## Screenshots

## Screenshots

Screenshots of CodeZero architecture analysis, backend testing, frontend quality checks and security review are available in the [SkillSwap Evidence](./skillswap_evidence/) folder.

1. Built the responsive React and TypeScript application pages and shared UI components.
2. Developed Express REST endpoints with Mongoose models, validation and MongoDB persistence.
3. Implemented account registration, password hashing, cookie-backed JWT sessions and protected routes.
4. Connected skill discovery and exchange workflows, including safe skill archiving and preserved exchange history.
5. Added persisted notification preferences, provisioned role-based administrator tools and verified them with frontend checks and MongoDB-backed API integration tests.

## Future scope

- Deliver notifications through email or push providers.
- Add session scheduling, availability and exchange completion tracking.
- Add member feedback, ratings and moderation workflows.
- Add cursor-based pagination for larger skill and request collections.
- Add automated frontend component and browser end-to-end test coverage.
## CodeZero Usage and Development Evidence

CodeZero (Frigga Labs) was used during the development and quality assessment of the SkillSwap project to analyze the codebase, validate functionality, and review security practices.

### Activities Performed

**1. Project Architecture Analysis**
- Analyzed the overall project architecture.
- Reviewed frontend and backend structure.
- Examined API communication and database integration.
- Identified the major modules and their responsibilities.

**2. Backend Testing**
- Executed the backend test suite using `npm test`.
- Verified authentication, authorization, user management, skills, and exchange requests.
- Result: 1 test passed, 0 failed.

**3. Frontend Quality Checks**
- Executed ESLint to check code quality.
- Performed TypeScript type checking.
- Generated the production build.
- Results:
  - Lint: Passed.
  - Typecheck: Passed.
  - Build: Passed.

**4. Security Review**
- Reviewed authentication and authorization mechanisms.
- Examined password hashing and JWT-based authentication.
- Reviewed input validation, CORS, and account protection.
- Identified additional security-hardening opportunities.

### Evidence

Screenshots of the CodeZero activities and their results are available in the [SkillSwap Evidence](./skillswap_evidence/) folder.
### Security Improvement Status

The following improvements were identified for further consideration:

- Stronger JWT secret validation.
- JWT issuer and audience claim validation.
- Content Security Policy (CSP) and Cache-Control headers.

These improvements are recommendations from the security review and should not be considered implemented until the changes are completed and tested.