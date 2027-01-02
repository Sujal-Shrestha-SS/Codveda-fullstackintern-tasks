# Level 2 (Intermediate): Freelance Marketplace

Part of the **Codveda Technology Full-Stack Development Internship**.
Level 2 turns the Level 1 prototype into a real application: a MongoDB Atlas database, secure authentication with role-based access, and a React frontend.

## Level 2 Tasks

| Task | Description | Status |
|------|-------------|--------|
| Task 1 | Frontend with a JavaScript framework (React) | Done |
| Task 2 | Authentication and Authorization | Done |
| Task 3 | Database Integration | Done |

## Folder Structure

```
level-2-intermediate/
├── backend/
│   ├── src/
│   │   ├── config/          # Atlas connection
│   │   ├── models/          # User, Project, Proposal
│   │   ├── controllers/     # auth, user, project, proposal logic
│   │   ├── middleware/      # auth (protect/authorize), rate limiter, error handler
│   │   ├── routes/          # auth, users, projects (+ nested proposals)
│   │   ├── utils/           # token helpers, HttpError, asyncHandler
│   │   ├── scripts/seed.js  # sample data
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── lib/             # api client, formatters
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # useFetch
│   │   ├── components/      # reusable UI + feature components
│   │   └── pages/
│   ├── package.json
│   └── .env.example
└── README.md
```

## Getting Started

**1. Backend**

```bash
cd level-2-intermediate/backend
npm install
cp .env.example .env      # then fill in the values below
npm run seed              # sample data and indexes (clears the target database first)
npm run dev               # http://localhost:5000
```

`.env` values:

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB Atlas connection string, with the database name before the `?` |
| `JWT_SECRET` | Long random string (32+ characters). Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Frontend origin allowed to send the auth cookie, e.g. `http://localhost:5173` |
| `NODE_ENV` | `development` locally, `production` when deployed |

**2. Frontend**

```bash
cd level-2-intermediate/frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

**Demo accounts** created by the seed (development only), password `Password123!`:

| Email | Role |
|-------|------|
| client@example.com | client |
| freelancer@example.com | freelancer |
| admin@example.com | admin |

---

## Task 3: Database Integration

### Objective
Replace the in-memory data with MongoDB Atlas using Mongoose, with related models, indexes, optimization techniques, and validation.

### Data Models

| Model | Fields |
|-------|--------|
| **User** | name, email (unique), password (hashed, never returned), role, skills[], bio |
| **Project** | client → User, title, description, budget, deadline, skills[], status |
| **Proposal** | project → Project, freelancer → User, bidAmount, coverNote, status |

Relationships: one client has many projects; one project has many proposals; one freelancer has many proposals. Related data is loaded with `populate()`.

### Indexes

| Collection | Index | Purpose |
|------------|-------|---------|
| User | `email` (unique) | Fast login lookup, no duplicate accounts |
| Project | `status + createdAt` | Browse page: filter by status, newest first |
| Project | `client + createdAt` | A client's own projects |
| Project | `skills` | Filter by skill |
| Project | text index on `title` and `description` (title weighted higher) | Keyword search |
| Proposal | `project + freelancer` (unique) | One proposal per freelancer per project, enforced by the database |
| Proposal | `project + status` | List a project's proposals by status |
| Proposal | `freelancer + createdAt` | A freelancer's own proposals |

### Optimization Techniques
- **Pagination** on every list (`page` and `limit`, capped at 50)
- **`.lean()`** on read-only queries to skip Mongoose document overhead
- **Field selection** in `populate()` so only the needed fields are fetched
- **Parallel queries** with `Promise.all` for the page of results and the total count
- **Cascade delete:** removing a project also removes its proposals

### Validation
Schema-level rules (required fields, min/max lengths, enums, a valid email format, a deadline that cannot be in the past, at most 10 skills per project). A central error handler turns Mongoose errors into clean responses:

| Situation | Status |
|-----------|--------|
| Validation failed | 400 with a `details` list |
| Invalid ObjectId in the URL | 400 |
| Duplicate unique value (email, or a second proposal) | 409 |
| Resource not found | 404 |

![Atlas collections and indexes](./screenshots/level2-atlas-collections.png)

---

## Task 2: Authentication and Authorization

### Objective
Secure the API with bcrypt-hashed passwords and JWT sessions, and restrict routes by user role.

### How It Works

1. **Signup / login:** the password is validated, then hashed with bcrypt (cost 12) by a model hook before saving.
2. **Session:** the server signs a JWT and sends it in an **HTTP-only cookie**, so browser JavaScript can never read it (protection against token theft through XSS).
3. **Every protected request:** the `protect` middleware verifies the token and loads the user fresh from the database, so deleted accounts and role changes apply immediately.
4. **Role checks:** `authorize(...roles)` restricts a route to certain roles, and controllers check ownership.

### Endpoints and Access

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/signup`, `/api/auth/login` | Public (rate limited) |
| POST | `/api/auth/logout` | Anyone |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/projects`, `/api/projects/:id` | Public |
| POST | `/api/projects` | client |
| PUT / DELETE | `/api/projects/:id` | Project owner or admin |
| POST | `/api/projects/:id/proposals` | freelancer |
| GET | `/api/projects/:id/proposals` | Owner or admin sees all; a freelancer sees only their own |
| GET | `/api/users` | admin |
| PATCH | `/api/users/:id/role` | admin |

### Security Measures

| Measure | Detail |
|---------|--------|
| Password hashing | bcrypt, cost 12; the password field is excluded from queries and JSON output |
| Token storage | HTTP-only cookie; `Secure` and `SameSite=None` in production, `SameSite=Lax` in development |
| No self-promotion | Signup accepts only `client` or `freelancer`; only an admin can change roles |
| Ownership from the session | The project owner and proposal author always come from the logged-in user, never from the request body |
| Uniform login errors | Wrong password and unknown email return the same message, with a dummy hash comparison to even out timing |
| Input type checks | Login requires strings, which blocks NoSQL operator injection such as `{"$gt": ""}` |
| Rate limiting | 20 signup/login attempts per IP per 15 minutes |
| Mass-assignment protection | Updates only accept a whitelist of fields |
| CORS | A single allowed origin with credentials, never `*` |
| Startup check | The server refuses to start without a strong `JWT_SECRET` |

![Login response with HttpOnly cookie](./screenshots/level2-login-cookie.png)
![403 for a freelancer posting a project](./screenshots/level2-forbidden.png)

---

## Task 1: Frontend with React

### Objective
Rebuild the frontend with React using functional components, state management, API calls with loading states, and reusable UI components.

### Tech Stack
React 18, Vite, React Router, Tailwind CSS v4. Fonts (bundled with the app): Bricolage Grotesque, Newsreader, and Sora.

### Pages

| Route | Page | Access |
|-------|------|--------|
| `/` | Project list with search, status filter, sort, and pagination | Public |
| `/projects/:id` | Project details, proposals, edit and delete | Public (actions by role) |
| `/projects/new` | Post a project | client |
| `/projects/:id/edit` | Edit a project | Owner or admin |
| `/login`, `/signup` | Authentication | Public |

### How It Maps to the Objectives

| Objective | Implementation |
|-----------|----------------|
| Set up a React project | Vite + React Router + Tailwind |
| Functional components and state management | Hooks everywhere; `AuthContext` holds the logged-in user globally; list filters live in the URL query string so views can be shared |
| API calls and loading states | A single `api()` client (sends the cookie, parses errors) and a `useFetch` hook; every list shows a spinner, an error with retry, and an empty state |
| Reusable UI components | `Button`, `FormField`, `Badge`, `Spinner`, `ErrorAlert`, plus feature components such as `ProjectForm`, which serves both the create and edit pages |

### Role-Based UI
- Logged-out visitors are redirected to the login page from protected routes, then returned to where they were going
- `ProtectedRoute` shows an "Access denied" page for the wrong role
- Edit and Delete appear only for the project's owner or an admin
- Freelancers see the proposal form; owners and admins see every proposal

### Design
White background with a sky-blue accent, flat bordered cards (no shadows), a floating pill navigation bar, a large stacked brand title with a catchphrase and a wide search bar on the home page. Bold display type for project names, italic serif for descriptions, and a clean geometric font for prices, dates, and status badges.

![Home page](./screenshots/level2-home.png)
![Project details with proposals](./screenshots/level2-project-details.png)
![Mobile view](./screenshots/level2-mobile.png)

---

## Testing Checklist

| # | Scenario | Expected |
|---|----------|----------|
| 1 | `GET /api/health` | `"database": "connected"` |
| 2 | Sign up with `role: "admin"` | 400, admins cannot self-register |
| 3 | Log in with a wrong password, then with an unknown email | 401 with the same message both times |
| 4 | `GET /api/auth/me` without logging in | 401 |
| 5 | Freelancer calls `POST /api/projects` | 403 |
| 6 | A second client edits someone else's project | 403 |
| 7 | A freelancer sends two proposals to one project | Second returns 409 |
| 8 | Client calls `GET /api/users` | 403; admin gets 200 |
| 9 | Search, filter, sort, and paginate on the home page | The URL updates and the list changes |
| 10 | Stop the backend and reload the frontend | A readable error with a retry button |

## What I Learned
- Modelling relationships and designing indexes in MongoDB with Mongoose
- Implementing secure authentication: password hashing, JWT, and HTTP-only cookies
- Enforcing authorization with role checks and ownership rules
- Handling errors centrally so the API always returns consistent JSON
- Building a React app with context, custom hooks, protected routes, and reusable components
- Working with cookies and CORS across a separate frontend and backend

## Result

A secure, database-backed full-stack application: users can register as clients or freelancers, clients post and manage projects, freelancers send proposals, admins moderate, and everything is protected by role-based access on both the API and the UI. This is the foundation for Level 3: real-time chat, deployment, and performance work.