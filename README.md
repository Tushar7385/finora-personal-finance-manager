# Finora — Personal Finance Manager

Finora is a personal finance dashboard for recording income and expenses, reviewing account totals, and exploring transaction-based cashflow and spending analytics.

## Features

- Account registration, login, and sign out
- User-scoped transaction storage with add, edit, and delete actions
- Dashboard totals for balance, current-month income, expenses, and savings
- Monthly cashflow and spending-by-category analytics from recorded transactions
- Monthly category budgets with create, edit, delete, and progress calculated from recorded expenses
- Indian Rupee display with Indian digit grouping
- Empty-state messaging for accounts without transactions

## Technology stack

- Frontend: React 19, Vite 8, JavaScript, CSS
- Backend: Python, FastAPI, SQLAlchemy, Pydantic
- Database: PostgreSQL with Psycopg 3
- Authentication: JWT bearer tokens and Argon2 password hashing

## Requirements

- Python 3.10 or later
- Node.js 20.19 or later
- PostgreSQL running locally or reachable from the backend

## Setup

### 1. Configure PostgreSQL

Create a PostgreSQL role and database for the application, or use an existing role/database. Configure `backend/.env` with:

```dotenv
DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/<database>
SECRET_KEY=<a-long-random-secret>
```

Copy `backend/.env.example` to `backend/.env` and replace both placeholders. Generate a secret with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

URL-encode any reserved characters in the database username or password. The backend requires a PostgreSQL URL and will not fall back to SQLite. Missing database tables are created when the API starts; this is not a versioned migration system and does not alter existing tables.

The application connects to the PostgreSQL database configured by `DATABASE_URL` and creates missing tables from the SQLAlchemy models when the API starts. The schema contains:

- `users`: unique username and email, plus a password hash
- `transactions`: amount, type, category, description, date, and an owning user foreign key
- `budgets`: category, positive monthly limit, first-of-month date, and an owning user foreign key; each user can have one budget per month and category (case-insensitive)

Existing PostgreSQL records are retained when the budget table is created. The project does not use or fall back to SQLite. If a local SQLite file exists, preserve and inspect it separately before removing it; no SQLite migration is performed automatically.

Useful read-only PostgreSQL examples are in [`backend/sql/examples.sql`](backend/sql/examples.sql). They show how to inspect the schema, review monthly transaction totals, and compare budgets with recorded expenses. Connect with `psql` using the host, role, and database from your private configuration, then set `user_id` in the script to a local account ID.

### 2. Install and run the backend

From the repository root, in PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`; its interactive API documentation is at `http://127.0.0.1:8000/docs`.

### 3. Install and run the frontend

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (by default, `http://127.0.0.1:5173`). The Vite development server proxies `/api` requests to the backend at `http://127.0.0.1:8000`.

## Tests and checks

Run the backend unit tests (they use an isolated in-memory test database):

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests
```

Run the frontend lint and production build:

```powershell
cd frontend
npm test
npm run lint
npm run build
```

## Secrets and local files

Keep `backend/.env` private. Environment files, local databases, virtual environments, dependency folders, and build outputs are excluded by `.gitignore`. Only the placeholder-based `backend/.env.example` should be committed. If real credentials were ever pushed to a remote repository, rotate them.
