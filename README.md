# Finora — Personal Finance Manager

Finora is a full-stack personal finance application that helps users manage their income and expenses, track monthly budgets, and understand their spending habits through interactive dashboards and analytics.

## Features

- User registration, login, and authentication.
- Add, edit, and delete financial transactions.
- Separate income and expense tracking.
- Dashboard displaying total balance, monthly income, expenses, and savings.
- Monthly income vs. expense visualizations.
- Spending breakdown by category.
- Monthly budgets with spending limits and progress tracking.
- User-specific financial records.
- Indian Rupee formatting with Indian digit grouping.
- Responsive interface with a dark-themed design.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Driver | Psycopg 3 |
| Authentication | JWT, Argon2 |
| Data Validation | Pydantic |

## Project Structure

```text
finora-personal-finance-manager/
│
├── backend/
│   ├── app/
│   ├── sql/
│   │   └── examples.sql
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Python 3.10 or later
- Node.js 20.19 or later
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/Tushar7385/finora-personal-finance-manager.git
cd finora-personal-finance-manager
```

### 2. Configure the database

Create a PostgreSQL database and a user with access to it.

Create a `.env` file inside the `backend` directory using `.env.example` as a template.

Configure the following variables:

```env
DATABASE_URL=postgresql+psycopg://<user>:<password>@localhost:5432/<database>
SECRET_KEY=<your-secret-key>
```

Generate a secure application secret using:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### 3. Set up the backend

Open a terminal in the project root and run:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Start the FastAPI server:

```bash
python -m uvicorn app.main:app --reload
```

The backend runs at:

`http://127.0.0.1:8000`

Interactive API documentation is available at:

`http://127.0.0.1:8000/docs`

### 4. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at the local URL provided by Vite, usually:

`http://127.0.0.1:5173`

The frontend communicates with the backend through the configured API proxy.

## Database Design

The application uses PostgreSQL with SQLAlchemy for database operations.

The main database entities are:

- **Users:** Stores usernames, email addresses, and securely hashed passwords.
- **Transactions:** Stores transaction amounts, types, categories, descriptions, dates, and associated user IDs.
- **Budgets:** Stores monthly spending limits, categories, and associated user IDs.

Each user's financial records are associated with their account.

The `backend/sql/examples.sql` file contains SQL examples for inspecting the database schema, retrieving monthly transaction totals, and comparing budget limits against recorded expenses.

## Testing

### Backend tests

Run from the project root:

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests
```

### Frontend checks

Run from the frontend directory:

```bash
npm test
npm run lint
npm run build
```

## Configuration and Security

Database credentials and application secrets are stored in `backend/.env` and are excluded from version control.

Use `backend/.env.example` as a template when configuring the application locally.

Virtual environments, dependency folders, local database files, and build outputs are also excluded from the repository.

## About

Finora was developed as a personal finance management project, combining frontend development, REST API design, database management, authentication, and data visualization.

**Built with React, FastAPI, and PostgreSQL.**
