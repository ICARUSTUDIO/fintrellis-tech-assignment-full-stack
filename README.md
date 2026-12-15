# Blog Post Manager

A full-stack app for writing and managing blog posts. Anyone can read posts. Once you sign up, you can write your own and edit or delete them.

**Stack:** React + TypeScript (frontend) · Node.js + Express + TypeScript (API) · PostgreSQL · Docker

---

## Quick start

```bash
docker compose up --build
```

Then open **http://localhost:8080**, create an account and write a post.

That one command starts the database, the API and the web app. The database tables are created automatically.

<details>
<summary>Running without Docker</summary>

You need Node 20+ and a PostgreSQL database (`docker compose up -d db` gives you one).

```bash
# terminal 1 – API on :4000
cd backend && cp .env.example .env && npm install && npm run dev

# terminal 2 – web app on :5173
cd frontend && npm install && npm run dev
```
</details>

---

## What's covered

| Requirement | How |
| --- | --- |
| RESTful API with CRUD | `GET/POST/PUT/DELETE /api/posts`, plus search and pagination |
| Error handling, logging, validation | One consistent error format, structured request logs, input checked on every request |
| SOLID principles | Clear layers, each class with one job, dependencies passed in through interfaces |
| Database | PostgreSQL |
| Unit tests | 50 backend tests + 13 frontend tests, run in CI on every push |
| React UI with forms | Create, edit and delete forms with inline validation |
| List/grid, responsive | Card grid that adapts from desktop to phone |
| React state management | `useState` for forms, Context for login state and notifications |
| **Bonus:** React Router | Home, view post, new post, edit post, login, sign up, 404 |
| **Bonus:** Docker | Database + API + web app with one command |
| **Bonus:** Authentication | Sign up / log in; only a post's author can edit or delete it |

---

## How it's built

```
Browser ──► React app ──► Express API ──► PostgreSQL
                              │
             routes → controller → service → repository
```

Each layer of the API has one job:

- **Controller:** reads the request and sends the response.
- **Service:** the business rules, e.g. "only the author can edit this post".
- **Repository:** talks to the database.

The service depends on an interface, not on Postgres directly. That keeps it easy to test, and the database could be swapped without touching the business logic.

---

## Key decisions

- **Security is enforced on the server.** The UI hides the Edit button on other people's posts, but the API checks ownership too. Hiding a button isn't security.
- **Errors are predictable.** Every error comes back in the same shape with a clear message. Validation errors point to the exact field, so the form highlights the right input.
- **Nothing sensitive leaks.** Passwords are hashed, unexpected errors return a generic message (no stack traces), and passwords and tokens are hidden from the logs.
- **The basics are protected.** Login is rate-limited, security headers are on, queries are parameterised (no SQL injection), and post content is shown as plain text (no XSS).
- **I kept it simple on purpose.** Plain SQL instead of an ORM and React's built-in state instead of a state library. For two tables and a handful of screens, the extra tools would add more setup than value.

---

## API at a glance

| Method | Endpoint | Login needed |
| --- | --- | --- |
| GET | `/api/posts?page=1&search=react` | No |
| GET | `/api/posts/:id` | No |
| POST | `/api/posts` | Yes |
| PUT | `/api/posts/:id` | Yes, and you must be the author |
| DELETE | `/api/posts/:id` | Yes, and you must be the author |
| POST | `/api/auth/register` · `/api/auth/login` | No |

Errors always look like this:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed",
             "details": [{ "field": "title", "message": "Title must be at least 3 characters" }] } }
```

---

## Tests

```bash
cd backend && npm test     # services, API endpoints and real SQL (in-memory Postgres)
cd frontend && npm test    # form behaviour and validation
```

---

## What I'd do next

- Move the login token into a secure cookie instead of browser storage.
- Add Markdown support for posts, plus drafts and tags.
- Add end-to-end tests that click through the real app.
- Use Postgres full-text search once there are lots of posts.
