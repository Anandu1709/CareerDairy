# Professional Journey Tracker

A single-user web app to record work activities, learning and achievements,
then review them weekly/monthly and summarize them for half-yearly and annual appraisals.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui |
| Forms | React Hook Form + Zod |
| Data fetching | TanStack Query |
| Backend | Python 3.12 + FastAPI + Pydantic v2 |
| ORM / Migrations | SQLAlchemy 2 + Alembic |
| Database | Neon PostgreSQL |
| Auth | Auth.js (Google) + HS256 JWT verified in FastAPI |

## Monorepo layout

```
professional-journey-tracker/
├── frontend/   # Next.js app
├── backend/    # FastAPI app
└── docs/       # Architecture and API notes
```

## Quick start

### Prerequisites

- Node 20+ and npm
- Python 3.12+ and pip
- A Neon PostgreSQL database URL

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # fill in real values
alembic upgrade head           # apply migrations
uvicorn app.main:app --reload  # http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local    # fill in real values
npm run dev                    # http://localhost:3000
```

### Tests

```bash
cd backend
source .venv/bin/activate
pytest -v
```

## API docs

Visit `http://localhost:8000/docs` when the backend is running.
