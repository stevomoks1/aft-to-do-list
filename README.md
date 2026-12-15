# TaskFlow

TaskFlow is a to-do list app with verified accounts, task organization, and list sharing. The frontend is hosted on Vercel and the FastAPI backend is hosted on Render.

## What Was Built

TaskFlow is a full-stack to-do list application with account verification, task organization, and list sharing.

### Features

- Create an account, verify your email, sign in, and reset your password.
- Create, rename, and delete lists; create, edit, complete, reopen, and delete tasks.
- Set task due dates and use Today, Upcoming, and Completed views.
- Filter tasks by status, clear completed tasks, and reorder tasks with drag and drop.
- Share lists with other users as viewers or editors, and manage their access.
- Choose light or dark mode.

  
####Test account
email:stevemokaya13102@gmail.com
password:@Mokaya13102

## Stack and Hosting

- **Frontend:** React 19 and Vite 6
- **Backend:** FastAPI, Pydantic, SQLAlchemy, and Uvicorn
- **Database:** PostgreSQL (recommended for production) or SQLite for local development
- **Email:** Brevo API for verification and password-reset links
- **Frontend hosting:** [Vercel](https://frontend-atf-warmup.vercel.app)
- **Backend hosting:** Render Web Service

### Deployment Configuration

The frontend and backend are separate services. Configure the frontend to use the public Render backend URL, and configure the backend to allow requests from the deployed Vercel domain.

#### Backend on Render

Create a Render Web Service from this repository with:

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn main:app --host 0.0.0.0 --port $PORT` |

Add a Render PostgreSQL database and set the service's `DATABASE_URL` to its connection URL. SQLite is suitable for local development, but its data can be lost when a hosted service restarts or redeploys.

Set these environment variables in the Render service:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Render PostgreSQL connection URL |
| `SECRET_KEY` | A strong, randomly generated secret |
| `ALLOWED_ORIGINS` | `https://frontend-atf-warmup.vercel.app` |
| `APP_BASE_URL` | `https://frontend-atf-warmup.vercel.app` |
| `BREVO_API_KEY` | Brevo API key |
| `BREVO_SENDER_EMAIL` | Verified sender address in Brevo |
| `BREVO_SENDER_NAME` | Optional sender display name; defaults to `TaskFlow` |

If you use a custom Vercel domain, include its origin in `ALLOWED_ORIGINS` as well. Separate multiple origins with commas; do not include a trailing slash.

After deployment, the backend's interactive API documentation is available at `https://<your-render-service>.onrender.com/docs`.

#### Frontend on Vercel

Configure the Vercel project with:

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variable | `VITE_API_URL=https://<your-render-service>.onrender.com` |

Replace the example Render URL with the public URL of your backend service. Set `VITE_API_URL` for the production environment and redeploy the frontend after changing it. The Vercel rewrite in `frontend/vercel.json` supports the app's client-side routes; API calls go directly to `VITE_API_URL`.

## Run Locally (Windows PowerShell)

You need Python, Node.js/npm, and either PostgreSQL or SQLite.

### Start the backend

From the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
Copy-Item .env.example .env
python -m pip install -r requirements.txt
```

Edit `backend/.env`:

- Set `DATABASE_URL` to your PostgreSQL connection URL, or use `sqlite:///./todo.db` for a local SQLite database.
- Set `SECRET_KEY` to a random development secret.
- Configure `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` to send verification and password-reset emails.
- Set `APP_BASE_URL=http://127.0.0.1:5173` for links back to the local frontend.

Start the API from the `backend` directory:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API documentation is at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### Start the frontend

In a second PowerShell terminal, from the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). The example frontend environment points to the local API at `http://127.0.0.1:8000`.

## Known Issues

- SQLite is intended for local development. Render's filesystem is ephemeral by default, so use PostgreSQL to retain production data across restarts and deploys.

