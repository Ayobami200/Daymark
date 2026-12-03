# DAYMARK

> Your life, intentionally lived.

DAYMARK is a personal life management and self-development platform designed to help you live more intentionally, establish sustainable routines, document your life, manage daily responsibilities, and understand your personal progress.

## Architecture Overview

- **Frontend (`apps/web`)**: Next.js (App Router), TypeScript, Tailwind CSS, Base UI, Lucide icons, PWA.
- **Backend (`backend`)**: Python, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, JWT + Argon2id.
- **Database**: PostgreSQL (Docker Compose locally, Neon in production).
- **AI & Storage**: Provider-independent abstractions. AI is optional and disabled by default (`AI_ENABLED=false`).

See [docs/architecture.md](docs/architecture.md) for the full architecture, database schema, and milestone breakdown.

## Local Development

### Prerequisites

- Docker (for PostgreSQL)
- Python 3.12+
- Node.js 20+

### 1. Environment Configuration

Copy `.env.example` to `.env` at the repository root:

```powershell
Copy-Item .env.example .env
```

### 2. Start PostgreSQL

```powershell
docker compose up -d
```

### 3. Backend Setup *(available after Phase 1.2)*

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend Setup *(available after Phase 1.4)*

```powershell
cd apps/web
npm install
npm run dev
```

- Web App: `http://localhost:3000`
- API Docs: `http://localhost:8000/docs`
