# Blog Post Manager

A full-stack app for writing and managing blog posts. Anyone can browse and read posts. Signed-in users can create posts and edit or delete their own.

- **Backend:** Node.js, Express 5, TypeScript, PostgreSQL
- **Frontend:** React 18, TypeScript, Vite, React Router
- **Extras:** JWT authentication, Docker Compose setup, GitHub Actions CI

---

## Running it

### Option 1: Docker (easiest)

You need Docker with Compose.

```bash
docker compose up --build
```

| What        | URL                              |
| ----------- | -------------------------------- |
| Web app     | http://localhost:8080            |
| API         | http://localhost:4000/api        |
| Health      | http://localhost:4000/api/health |
| PostgreSQL  | localhost:5432 (blog / blog)     |

The API creates the database tables on startup, so there's nothing else to set up. Register an account in the UI and start posting.

> For anything beyond local testing, set a real secret: `JWT_SECRET=$(openssl rand -hex 32) docker compose up --build`

### Option 2: Run locally

You need Node 20+ and a PostgreSQL instance. The quickest way to get the database is to run only the `db` service from the compose file:

```bash
docker compose up -d db
```

**API**

```bash
cd backend
cp .env.example .env     # adjust DATABASE_URL / JWT_SECRET if needed
npm install
npm run dev              # http://localhost:4000
```

**Web app** (in a second terminal)

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Vite proxies `/api` to `localhost:4000`, so you don't need to set up CORS during development.

### Tests

```bash
cd backend && npm test    # 50 tests: services, HTTP endpoints, SQL repositories
cd frontend && npm test   # form behaviour + validation helpers
```

Both packages also have `npm run lint`. The backend has `npm run typecheck` as well. CI runs all of these on every push.

---

## API

Base URL: `/api`. All bodies are JSON.

| Method | Endpoint             | Auth  | Description                                    |
| ------ | -------------------- | ----- | ---------------------------------------------- |
| GET    | `/posts`             | –     | List posts. Query: `page`, `limit` (≤50), `search` |
| GET    | `/posts/:id`         | –     | Get one post                                   |
| POST   | `/posts`             | ✔     | Create a post `{ title, content }`             |
| PUT    | `/posts/:id`         | owner | Update a post `{ title, content }`             |
| DELETE | `/posts/:id`         | owner | Delete a post (204)                            |
| POST   | `/auth/register`     | –     | `{ name, email, password }` → `{ token, user }` |
| POST   | `/auth/login`        | –     | `{ email, password }` → `{ token, user }`      |
| GET    | `/auth/me`           | ✔     | Current user                                   |
| GET    | `/health`            | –     | Liveness + DB check                            |

Authenticated requests send `Authorization: Bearer <token>`.

**Validation rules:** title is 3–150 characters, content is 10–20,000 characters, and both are trimmed. Passwords must be 8–72 characters with at least one letter and one number. Unknown fields are rejected.

Errors always have the same shape, so the frontend handles them all in one place:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "title", "message": "Title must be at least 3 characters" }],
    "requestId": "7c1d..."
  }
}
```

Status codes: `400` (validation or bad JSON), `401` (missing or invalid token), `403` (not your post), `404`, `409` (email already registered), `413` (body too large), `429` (rate limited), `500`.

Example:

```bash
TOKEN=$(curl -s localhost:4000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Ada","email":"ada@example.com","password":"secret123"}' | jq -r .token)

curl -s localhost:4000/api/posts -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Hello","content":"My very first post"}'
```

---

## Project structure

```
backend/
  src/
    app.ts                 # builds the express app from injected dependencies
    server.ts              # composition root: real DB, bcrypt, JWT -> createApp()
    config/env.ts          # env vars validated with zod, fails fast on boot
    db/                    # pg pool, migration runner, SQL migrations
    middleware/            # auth + centralised error handling
    lib/                   # error classes, logger, request helpers
    modules/
      posts/               # routes -> controller -> service -> repository
      auth/                # same layering for users/auth
  tests/                   # vitest + supertest + pg-mem
frontend/
  src/
    api/                   # fetch wrapper + typed endpoint functions
    context/               # AuthContext, ToastContext
    hooks/                 # usePosts / usePost, useDebounce, ...
    components/            # PostForm, PostCard, ConfirmDialog, Layout, ...
    pages/                 # one component per route
    utils/                 # client-side validation, formatting
```

---

## Design choices

### Backend

**Layering and SOLID.** Each module is split into routes → controller → service → repository:

- Controllers only deal with HTTP: they parse input and set status codes.
- Services hold the business rules, such as "only the author can edit".
- Repositories own the SQL.

Services depend on interfaces (`PostRepository`, `UserRepository`, `PasswordHasher`, `TokenService`), not on concrete classes. `server.ts` is the only place that knows we're using Postgres, bcrypt and JWT, and it passes them into `createApp()`. That's what makes the tests straightforward: unit tests use mocks, API tests use in-memory fakes, and repository tests run the real SQL against [pg-mem](https://github.com/oguimbal/pg-mem). None of them need Docker.

**Raw SQL instead of an ORM.** The data model is two tables, and the queries are short enough to read at a glance. An ORM would add more setup than it saves here. A small migration runner (`db/migrate.ts`) applies the `.sql` files in order and records which ones have run.

**Validation** uses zod schemas at the edge, in the controllers. The same schemas also produce the TypeScript types for the service inputs, so validation and types can't drift apart. Environment variables go through zod too, and the server refuses to start if the config is invalid.

**Error handling.** There's a small hierarchy of `AppError` subclasses (`NotFoundError`, `ForbiddenError`, ...). Every error ends up in one middleware that produces the JSON shape above. Unexpected errors are logged with their full stack, but the client only gets a generic 500 and the request id. No stack traces or SQL errors leak out.

**Logging.** Logs are structured JSON from pino, with one log line per request. Each request gets an `x-request-id`: it's taken from the incoming header if there is one, otherwise generated, and it's echoed back in error responses so a user report can be matched to the logs. Authorization headers and passwords are redacted.

**Security measures:**

- Passwords are hashed with bcrypt. Login returns the same error for an unknown email and a wrong password, so it doesn't reveal which emails are registered.
- JWTs are signed with HS256, and verification only accepts HS256 (no `alg: none` tricks).
- The ownership check happens on the server, not just by hiding buttons in the UI.
- `helmet` adds security headers, and the `x-powered-by` header is disabled.
- CORS is restricted to the configured origin.
- Request bodies are capped at 100 KB.
- Rate limiting applies to the whole API, with a much stricter limit on login and register.
- All queries are parameterised, and LIKE wildcards are escaped in search.
- The Docker image runs as a non-root user.

### Frontend

**State management** uses only React's built-in tools, which is enough at this size:

- `useState` for form inputs and errors.
- `AuthContext` for the current user and token.
- `ToastContext` for notifications.
- A small `useAsync`-style hook (`usePosts` / `usePost`) for loading, error and retry states. It also ignores responses that arrive after the user has moved on.

I'd use React Query or similar in a bigger app, but it would be overkill here.

**Routing** (React Router): `/`, `/posts/:id`, `/posts/new`, `/posts/:id/edit`, `/login` and `/register`, plus a 404 page. The create and edit pages are wrapped in `RequireAuth`, which sends you to login and then back to where you were. The home page keeps the page number and search term in the URL, so refreshing, the back button and shared links all work.

**Forms** validate on the client with the same rules as the API, so you get instant feedback. If the server still rejects something, its field-level errors are mapped back onto the right inputs. An error clears as soon as you start editing that field. Deleting a post goes through a confirmation dialog, where the "Cancel" button is focused by default.

**UX details:**

- Search is debounced.
- The post list is a responsive grid.
- Loading, empty and error states each have a "try again" action.
- Toasts confirm actions.
- There's a reading-time estimate.
- Dark mode follows the system setting.
- Inputs are labelled, and errors are linked to their inputs with `aria-describedby`.

**XSS.** Post content is rendered as plain text (`white-space: pre-wrap`), never through `dangerouslySetInnerHTML`. Whatever someone types into a post can't run as script. The production nginx config also sends a strict Content-Security-Policy.

---

## Trade-offs and what I'd do next

- **Token storage.** The JWT lives in `localStorage` to keep things simple. In production I'd use an httpOnly, SameSite cookie plus refresh tokens, so a token can't be read by injected JavaScript.
- **Pagination** uses offset/limit, which is fine for this scale. For large datasets I'd switch to cursor-based pagination on `(created_at, id)`.
- **Search** uses `ILIKE`. Postgres full-text search (a `tsvector` column with a GIN index) would be the next step.
- **Possible features:** Markdown rendering (with sanitisation), drafts vs published posts, tags, an OpenAPI/Swagger spec, and end-to-end tests with Playwright.
