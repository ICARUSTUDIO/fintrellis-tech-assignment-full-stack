# Blog Post Manager

This is my submission for the Fintrellis full-stack assignment. It's a small blog app where anyone can read posts, and once you sign up you can write your own posts and edit or delete them.

The backend is Node.js, Express and TypeScript with a PostgreSQL database. The frontend is React with TypeScript. Everything runs in Docker.

## Running it

You need Docker installed. From the project folder, run:

```bash
docker compose up --build
```

The first build takes a minute or two. When it's done, open http://localhost:8080, create an account and try writing, editing and deleting a post.

This starts three containers: the database, the API on port 4000 and the web app on port 8080. The database tables are created automatically when the API starts.

To stop it, press `Ctrl+C`. Running `docker compose down -v` removes the containers and wipes the database.

<details>
<summary>Running without Docker</summary>

You need Node 20 or newer and a PostgreSQL database (`docker compose up -d db` starts one).

```bash
# terminal 1: API on port 4000
cd backend && cp .env.example .env && npm install && npm run dev

# terminal 2: web app on port 5173
cd frontend && npm install && npm run dev
```
</details>

## What I built

I covered everything the brief asked for and added all three bonus items.

**Backend**
- REST API for posts with create, read, update and delete, plus search and pagination
- Input validation on every request, and errors that always come back in the same format
- Structured logging, with an id on each request so it's easy to trace
- Code split into layers that follow SOLID (more on that below)
- PostgreSQL database
- 50 unit and API tests

**Frontend**
- React app with forms to add, edit and delete posts, with validation on each field
- Posts shown in a card grid that works on desktop and mobile
- State managed with React's own tools (`useState` and Context)
- 13 tests

**Bonus**
- React Router with pages for home, view post, new post, edit post, login, sign up and 404
- Docker setup that runs the whole app with one command
- Sign up and login, where only the author of a post can edit or delete it

## How the backend is structured

Every request goes through the same path:

```
routes → controller → service → repository → PostgreSQL
```

The controller handles the HTTP side, the service holds the business rules (like "only the author can edit this post"), and the repository is the only part that talks to the database. The service receives the repository as an interface, so I can test it with a fake one, and the database could be swapped out without touching the business rules.

## Decisions worth mentioning

- The UI hides the edit button on other people's posts, but the API checks ownership as well. Hiding a button isn't security.
- When validation fails, the API says which field is wrong, so the form can show the message under the right input.
- Passwords are hashed with bcrypt, and passwords and tokens never show up in the logs. Unexpected errors return a generic message instead of a stack trace.
- Login is rate limited, security headers are turned on, all SQL queries are parameterised, and post content is shown as plain text, so there's no room for SQL injection or XSS.
- I used plain SQL instead of an ORM, and React's built-in state instead of something like Redux. With two tables and a handful of pages, those tools would add more setup than they're worth.

## API

| Method | Endpoint | Login needed |
| --- | --- | --- |
| GET | `/api/posts?page=1&search=react` | No |
| GET | `/api/posts/:id` | No |
| POST | `/api/posts` | Yes |
| PUT | `/api/posts/:id` | Yes, and only the author |
| DELETE | `/api/posts/:id` | Yes, and only the author |
| POST | `/api/auth/register` and `/api/auth/login` | No |

Errors always have this shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed",
             "details": [{ "field": "title", "message": "Title must be at least 3 characters" }] } }
```

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

The backend tests cover the services, the API endpoints and the SQL itself, using an in-memory Postgres. The frontend tests cover the form and the validation rules. GitHub Actions runs linting, type checks, tests and the build on every push.

## How I used AI

The brief encourages using AI tools, so I built this together with Claude Code, an AI coding agent. I treated it like a fast pair programmer: I decided what to build and how it should work, it wrote a lot of the code, and I reviewed, tested and pushed back until things were right.

What that looked like in practice:

- **I planned the work.** I went through the brief requirement by requirement, decided what to build first, and chose to go for all three bonus items.
- **I made the technical calls.** When the Java tools wouldn't install on my machine, I switched the backend to TypeScript so the whole project could be built and tested rather than shipped untested.
- **I ran and tested it myself.** I set up Docker on my machine, fixed a permissions problem so it runs without `sudo`, brought up the full stack and went through signing up, writing, editing and deleting posts by hand.
- **I caught a real bug.** While testing, I noticed my browser kept showing the old design after a rebuild. We traced it to nginx not sending cache headers for `index.html` and fixed it, which also brought back security headers that were missing on static files.
- **I pushed for a better UI.** After using the first version I wasn't happy with how plain it looked, so I asked for a bolder, more professional blog design and reviewed it in the browser.
- **I set the quality bar.** Readable code with comments only where they help, a commit history that tells the story of the build, 63 automated tests and CI on every push.
- **I looked after the repo.** GitHub setup, authentication, CI, and editing this README so a reviewer can get the important parts quickly.
