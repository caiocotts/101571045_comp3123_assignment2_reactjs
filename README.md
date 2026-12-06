# Staffbook: COMP3123 Assignment 2

A full-stack MERN employee management app. Users sign up, log in, and manage their own employee directory: they can add, view, update, delete and search employees and upload a profile picture for each one. The backend is the Assignment 1 REST API, extended with JWT auth, per-user ownership, search, picture uploads and security middleware. The frontend is a React app built with Material UI.

- **Student:** Caio Cotts (101571045)
- **Course:** COMP3123 Full Stack Development I, George Brown Polytechnic

![Employee list](docs/screenshots/06-employee-list.png)

## Contents

- [Architecture](#architecture)
- [Running it](#running-it)
- [Configuration](#configuration)
- [API](#api)
- [Authentication and ownership](#authentication-and-ownership)
- [Security](#security)
- [Frontend](#frontend)
- [Logging and health check](#logging-and-health-check)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [Known limitations](#known-limitations)

## Architecture

```
 Browser ──► frontend (nginx, React build) :8080
    │
    └── Axios, Authorization: Bearer <jwt> ──► backend (Express) :3000 ──► mongo :27017
                                                  │                          ▲
                                                  └── /uploads (volume)      └── mongo-express :8081
```

- **frontend/** – React 19 + TypeScript (Vite), Material UI, React Router, Axios. In Docker, nginx serves the production build.
- **backend/** – Node.js 24 + Express 5 + Mongoose. It runs the TypeScript sources directly with Node's built-in type stripping, so there is no build step.
- **mongo** – MongoDB 8, database `comp3123_assignment2`. Only the backend connects to it.
- **mongo-express** – database UI for inspecting the collections. It is bound to localhost only.

```
.
├── docker-compose.yml
├── mise.toml                     Node/pnpm versions + compose settings
├── postman/                      Postman collection
├── docs/screenshots/             submission screenshots
├── backend/
│   ├── Dockerfile, mise.toml (local dev settings)
│   ├── main.ts, app.ts, config.ts
│   ├── api/                      routers + validation helpers (+ tests)
│   ├── middleware/               auth, upload, rate limit, request logger, errors
│   ├── model/                    Mongoose models (User, Employee)
│   └── services/                 JWT, picture storage, logger
└── frontend/
    ├── Dockerfile, nginx.conf, mise.toml (local dev settings)
    └── src/
        ├── api/                  Axios instance + auth/employee API modules
        ├── context/              AuthContext (session), NotificationContext (toasts)
        ├── components/           layout, route guards, employee form, dialogs…
        ├── pages/                Login, Signup, list, add, details, edit, 404
        ├── hooks/, services/, utils/
        └── theme.ts
```

## Running it

### With Docker Compose (recommended)

You need Docker with the Compose plugin, and [mise](https://mise.jdx.dev), which supplies the Compose settings from the `[env]` section of `mise.toml`.

```sh
git clone https://github.com/caiocotts/101571045_comp3123_assignment2_reactjs.git
cd 101571045_comp3123_assignment2_reactjs
mise trust
```

Put the database and mongo-express credentials and `JWT_SECRET` in `mise.local.toml`, which is git-ignored. `mise.toml` marks the passwords and `JWT_SECRET` as required, so mise won't run (not even `mise install`) until they are set:

```toml
[env]
MONGO_ROOT_USERNAME = "root"
MONGO_ROOT_PASSWORD = "change-me"
MONGO_EXPRESS_USERNAME = "admin"
MONGO_EXPRESS_PASSWORD = "change-me"
JWT_SECRET = "replace-with-a-long-random-string"
```

Then start everything:

```sh
mise exec -- docker compose up --build
```

If your shell runs `mise activate`, plain `docker compose up --build` works too. Without mise, export the `[env]` values from `mise.toml` and the three secrets in your shell first.

| URL | What |
|---|---|
| http://localhost:8080 | React app |
| http://localhost:3000/health | API health check |
| http://localhost:8081 | mongo-express (login from `MONGO_EXPRESS_USERNAME` / `MONGO_EXPRESS_PASSWORD`) |

Uploaded pictures and logs are kept in the `uploads` and `logs` named volumes. The database is kept in `mongo-data`. To reset everything, run `docker compose down -v`.

#### Images

Both images use multi-stage builds, with pnpm in the build stage only:

- **backend:** dependencies are installed with `pnpm install --prod`. The runtime image is plain `alpine` plus the `node` binary. It has no npm, yarn or corepack, and runs as a non-root user (about 57 MB compressed).
- **frontend:** the Vite build is served by `nginx:alpine`.

### Locally, without Docker

You need [mise](https://mise.jdx.dev), which installs Node 24 and pnpm from `mise.toml`, and a MongoDB instance. You can run just the database with `docker compose up -d mongo`, after exposing its port in compose.

```sh
mise install
cd backend  && pnpm install && pnpm dev     # http://localhost:3000
cd frontend && pnpm install && pnpm dev     # http://localhost:5173
```

mise loads the settings from each package's `mise.toml`, and `JWT_SECRET` from the root `mise.local.toml`. If your shell doesn't run `mise activate`, prefix the commands with `mise exec --`.

## Configuration

These are in the `[env]` section of the root `mise.toml`, which Docker Compose reads from the environment. The usernames, passwords and `JWT_SECRET` go in `mise.local.toml` instead:

| Variable | Purpose |
|---|---|
| `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD` | MongoDB root user. The backend's `MONGODB_URI` is built from these. |
| `MONGO_EXPRESS_USERNAME`, `MONGO_EXPRESS_PASSWORD`, `MONGO_EXPRESS_PORT` | mongo-express basic auth and host port |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT signing secret and lifetime (default `2h`) |
| `AUTH_RATE_LIMIT` | Allowed login and signup requests per IP per 15 minutes (default 20) |
| `FRONTEND_URL` | Frontend origin. The backend uses it as `CORS_ORIGIN`. |
| `BACKEND_URL` | API origin. It is baked into the frontend build as `VITE_API_URL`. |

For local runs, `backend/mise.toml` sets `MONGODB_URI` and `CORS_ORIGIN` (comma-separated origins). The backend also reads `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `UPLOAD_DIR`, `LOG_DIR`, `AUTH_RATE_LIMIT` and `AUTH_RATE_WINDOW_MINUTES`; all of them except `JWT_SECRET` have defaults.

`frontend/mise.toml` sets `VITE_API_URL`, the API origin (`http://localhost:3000`). It ends up in the browser bundle, so it must not be a secret.

## API

Base URL: `http://localhost:3000`. All `/api/v1/emp` routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Success | Notes |
|---|---|---|---|
| POST | `/api/v1/user/signup` | 201 | `{username, email, password}`. Returns 409 if the username or email is taken. |
| POST | `/api/v1/user/login` | 200 | `{username or email, password}`. Returns `{message, token, user}`. |
| GET | `/api/v1/emp/employees` | 200 | The caller's employees only |
| POST | `/api/v1/emp/employees` | 201 | JSON, or `multipart/form-data` with an optional `profilePicture` file |
| GET | `/api/v1/emp/employees/search?department=&position=` | 200 | Case-insensitive partial match. At least one term is required. |
| GET | `/api/v1/emp/employees/:eid` | 200 | Returns 404 if the employee doesn't exist or belongs to someone else |
| PUT | `/api/v1/emp/employees/:eid` | 200 | Partial update. An optional `profilePicture` file replaces the picture, and `removePicture=true` clears it. |
| DELETE | `/api/v1/emp/employees?eid=` | 204 | Also deletes the stored picture |
| GET | `/health` | 200 | `{status, database, uptimeSeconds}`. Returns 503 if the database is down. |

Employee fields are `firstName`, `lastName`, `email`, `position`, `department`, `salary` (≥ 0), `dateOfJoining` and `profilePicture`. `profilePicture` is a URL path such as `/uploads/<uuid>.png`, or `null`.

Errors are always JSON. Validation errors return `400 {error: "Validation failed", fields: {field: message}}`. The other codes are 401 (no token or a bad one), 404, 409, 429 (rate limited) and 500 (`{error: "Internal server error"}`, with no stack trace).

### Search

- Accepts `department`, `position`, or both. Matching is case-insensitive and partial.
- User input is regex-escaped before the query runs, so `.*` matches only a literal `.*`.
- Each term must be a single value of at most 100 characters.
- Returns `[]` with 200 when nothing matches.
- Results are always limited to the caller's own employees.
- The route is registered before `/employees/:eid`.

### Profile pictures

- Handled by Multer with disk storage. Only `image/jpeg`, `image/png` and `image/webp` are accepted.
- Size limit is 2 MB, and only one file is allowed per request.
- After upload, the file's first bytes are checked against the declared type. A file named `.png` that isn't really a PNG is deleted and rejected with 400.
- Files get a random UUID name. The original filename is never used, so path traversal isn't possible.
- Files are served by `express.static` from `/uploads`.
- When a picture is replaced or an employee is deleted, the old file is removed. A failed request also cleans up whatever it uploaded.

## Authentication and ownership

1. **Signup** hashes the password with bcrypt (cost 12). The password is never returned or logged.
2. **Login** checks the hash and returns a JWT, signed with HS256 using `jose`. The token's `sub` is the user id, and it expires after `JWT_EXPIRES_IN`.
3. **On every `/emp` request**, the `requireAuth` middleware:
   - verifies the token's signature and expiry;
   - checks that the user still exists;
   - stores the user id for the route.
4. **Employees carry an `owner` field** set from the token. The client never supplies it; an `owner` field in the request body is ignored. Every query filters by `{owner: <caller>}`.
5. **Another user's employee therefore returns 404**, the same as one that doesn't exist. This doesn't reveal that the id is real. The `owner` field is also left out of API responses.

**Frontend:** the token and the public user object are stored in `localStorage` under `staffbook.*`, so the session survives a page refresh. An Axios request interceptor adds the `Authorization` header to every request. A response interceptor catches any 401 on an authenticated request: it clears the session and redirects to `/login` with a "session expired" message. On page load, a token whose `exp` has passed is thrown away.

**About `localStorage`:** any script running on the page can read it, so an XSS bug would expose the token. The alternative is an `httpOnly`, `SameSite` cookie, which is out of JavaScript's reach but brings CSRF handling and cross-origin cookie setup with it. The app reduces the risk instead:

- React escapes rendered output, and the app never injects raw HTML;
- tokens are short-lived;
- the token is never logged.

## Security

| Measure | How |
|---|---|
| Password hashing | bcrypt, cost 12 |
| Auth | JWT bearer tokens, verified on every protected route |
| Authorization | Per-user ownership enforced in every query |
| Helmet | Default headers, with `crossOriginResourcePolicy: cross-origin` so the React app on another origin can display `/uploads` images |
| CORS | Only the origins in `CORS_ORIGIN` (no wildcard). Allows the `Content-Type` and `Authorization` headers and the GET/POST/PUT/DELETE methods. |
| Rate limiting | `express-rate-limit` on signup and login (`AUTH_RATE_LIMIT` per 15 min per IP). Returns a JSON 429. |
| Validation | Explicit field checks plus Mongoose schema validation. Query parameters are type-checked, and the JSON body is limited to 100 kB. |
| Uploads | Type allow-list, content signature check, 2 MB limit, random file names |
| Secrets | Read from environment variables only. Secrets go in `mise.local.toml`, which is git-ignored. The committed `mise.toml` files only hold non-secret defaults. |

## Frontend

| Route | Screen | Access |
|---|---|---|
| `/login` | Log in with username or email | Public (logged-in users go to `/employees`) |
| `/signup` | Create an account | Public |
| `/employees` | Employee table with search | Logged in |
| `/employees/add` | Add employee form | Logged in |
| `/employees/:id` | Employee details | Logged in |
| `/employees/:id/edit` | Edit employee form | Logged in |
| `*` | Not found | Anyone |

**Routing**
- `ProtectedRoute` and `PublicOnlyRoute` guards wrap the routes.
- Logging out clears the session and replaces the history entry. The guards then keep the back button from reopening protected pages.

**Forms**
- Login, signup and employee forms are controlled components.
- Client-side validation mirrors the backend's rules.
- Backend field errors are shown next to the matching fields.
- The submit button shows a loading state and is disabled while a request is in flight.

**Employee list**
- The table shows a picture thumbnail (or initials as a placeholder), name, email, position, department, joining date, salary and actions.
- It has separate loading, empty, no-results and error states with a retry button.
- Delete asks for confirmation first.

**Search**
- Department and position fields call the search API, debounced by 400 ms.
- The active terms show as removable chips, and there is a "Clear search" button.
- Search terms are kept in the URL query string.

**Picture upload**
- The picture is previewed before saving.
- The type and the 2 MB limit are checked in the browser, and the backend's rejection messages are shown too.
- When editing, the picture can be replaced or removed.

**Errors**
- Every failed request maps to a friendly message: invalid login, user exists, validation, not found, 429, server error and network failure.
- Raw errors and stack traces are never shown.

**UI**
- Material UI theme with light and dark modes that follow the system setting.
- Responsive: columns collapse on phones.
- Labelled, keyboard-accessible forms.
- Snackbar toasts confirm actions.

**Code layout**
- `src/api/client.ts` creates the Axios instance, with `baseURL` from `VITE_API_URL`, and the interceptors.
- `src/api/auth.ts` and `src/api/employees.ts` wrap the endpoints.
- `src/context/AuthContext.tsx` holds the session state.

## Logging and health check

The backend writes JSON lines to `LOG_DIR`, which is the `logs` volume in Docker:

- `access.log` – one line per request: method, path, status, duration, IP, and the user id when authenticated;
- `app.log` – startup, database connection and rate-limit warnings;
- `error.log` – unhandled errors with stack traces. The client only ever gets a generic 500.

Request bodies, passwords, tokens and headers are never logged.

```sh
docker compose exec backend tail -f logs/access.log
```

`GET /health` returns `{"status":"ok","database":"connected","uptimeSeconds":…}`. It returns 503 when MongoDB is disconnected. Docker Compose uses it as the backend's health check, and the frontend container waits for it to pass before starting.

## Testing

- **Automated:** run `cd backend && pnpm test`. It runs 44 Vitest and supertest tests against an in-memory MongoDB, covering:
  - signup and login, and that login returns a JWT;
  - 401 without a token or with a bad one;
  - ownership: one user can't read, update or delete another user's employees;
  - search: partial and case-insensitive matching, regex escaping and validation;
  - picture upload: success, wrong type, spoofed content, too large, and file cleanup on replace and delete;
  - the health check.
- **Postman:** import `postman/COMP3123_Assignment2.postman_collection.json`.
  - Run the folders in order. Login saves `token`, and Create saves `employeeId`.
  - The three picture requests need you to choose a file in the `profilePicture` form-data row.
  - Every request has a status-code test, covering both success and failure cases.
- **Code quality:** each package has `pnpm format` / `pnpm format:check` ([oxfmt](https://oxc.rs/docs/guide/usage/formatter)) and `pnpm lint` ([Biome](https://biomejs.dev) linter and import sorting). The backend also has `pnpm typecheck`.
- **Two-user check:** sign up two users and give each some employees. Each user then:
  - sees only their own employees in the list and in search results;
  - gets "Employee not found" when opening `/employees/<other user's id>` or its `/edit` page.

  Screenshots 23–26 show this check.

## Screenshots

Every screenshot is in [`docs/screenshots`](docs/screenshots). The main ones:

| | |
|---|---|
| ![Search](docs/screenshots/08-search-by-department-and-position.png) | ![Add employee](docs/screenshots/14-add-employee-filled-with-picture-preview.png) |
| ![Details](docs/screenshots/17-employee-details-after-update.png) | ![Delete](docs/screenshots/19-delete-confirmation-dialog.png) |
| ![Two users](docs/screenshots/25-two-users-bob-cannot-open-alices-employee.png) | ![Rate limit](docs/screenshots/34-rate-limit-429-message.png) |

## Known limitations

- **Rate-limit counters reset on restart.** They live in memory, so restarting the backend clears them, and they aren't shared if you run more than one backend instance.
- **Pictures are stored on the local disk** (the Docker volume). A cloud deployment with an ephemeral disk would need object storage instead.
- **Logged-out tokens stay valid until they expire.** Tokens can't be revoked, but they are short-lived.
- **The API address is baked into the frontend.** `VITE_API_URL` is set when the frontend is built, so changing the API URL means rebuilding the image.
