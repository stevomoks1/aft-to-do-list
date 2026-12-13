# TaskFlow

TaskFlow is a personal to-do list app with email-verified accounts and per-user task data.

## Features

- Sign up, email verification, sign in, and sign out.
- Password reset by email for verified accounts. Reset links expire after one hour and can only be used once. Unverified accounts receive a verification link instead.
- Create, rename, and delete lists; create, edit, complete, reopen, and delete tasks.
- Optional task due dates, Today and Upcoming views, overdue highlighting, and completed-task filtering.
- Per-list All, Open, and Done filters, open-task counts, clear completed, and drag-and-drop ordering.
- Server-side storage with list and task ownership checks.

## Stack

- Frontend: React 19 and Vite 6.
- Backend: FastAPI, Pydantic, SQLAlchemy, and Uvicorn.
- Database: PostgreSQL via Psycopg, or SQLite when configured with a SQLite `DATABASE_URL`.
- Authentication: JWT access tokens and bcrypt password hashes.
- Transactional email: Brevo API for verification and password-reset links.

## Hosting

- The frontend is configured for Vercel in `frontend/vercel.json`. The app has been seen at [frontend-atf-warmup.vercel.app](https://frontend-atf-warmup.vercel.app).
- The backend is a separate FastAPI service. This repository does not specify its production hosting provider or URL; set the frontend and backend environment variables to match your deployment.
- Vercel's rewrite sends frontend paths to `index.html`; API requests are made to the URL configured by `VITE_API_URL`.

## Run Locally (Windows PowerShell)

You need Python, Node.js/npm, and a local PostgreSQL database, or you can configure SQLite.

### Backend

From the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
Copy-Item .env.example .env
python -m pip install -r requirements.txt
```

Edit `backend/.env` before starting the API:

- `DATABASE_URL` must point to a database you can access. The example uses `todo_local` on local PostgreSQL. To use a local SQLite file instead, set `DATABASE_URL=sqlite:///./todo.db`.
- Set `SECRET_KEY` to a random secret for local use; use a strong private value in production.
- Set `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` to enable verification and password-reset emails.
- `APP_BASE_URL` should be `http://127.0.0.1:5173` for local email links.

Start the API from the `backend` directory:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

API documentation is available at http://127.0.0.1:8000/docs.

### Frontend

Open a second PowerShell terminal from the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open http://127.0.0.1:5173. The example frontend environment points to the local API at `http://127.0.0.1:8000`.

## Production Configuration

Configure these values in the hosting providers rather than committing secrets:

- Frontend: `VITE_API_URL` set to the deployed backend URL.
- Backend: `DATABASE_URL`, `SECRET_KEY`, `ALLOWED_ORIGINS`, `APP_BASE_URL`, `BREVO_API_KEY`, and `BREVO_SENDER_EMAIL`.
- `ALLOWED_ORIGINS` must include the deployed frontend origin. `APP_BASE_URL` must be the frontend URL so verification and reset links return to the deployed app.

## Known Issues and Limitations

- The backend hosting provider and production API URL are not specified in this repository. A deployed frontend needs `VITE_API_URL` and a matching backend CORS allowlist to work outside localhost.
- Verification and reset emails require valid Brevo credentials. Password-reset requests intentionally return a generic response to avoid exposing whether an account exists; check backend logs and Brevo configuration if an expected email does not arrive.
- Schema creation runs when the API starts, and the item-order column has a small startup migration. There is no full migration framework such as Alembic yet.
- The Sharing navigation entries are placeholders; list sharing is not implemented.
- No automated test suite is currently included in the repository.
