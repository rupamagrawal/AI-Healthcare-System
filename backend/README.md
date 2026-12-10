# Carefolio backend

The API uses the PostgreSQL connection and other settings in `backend/.env`.
Keep that file private; it is ignored by Git. Run backend commands from this
directory so the settings loader finds `.env`.

## Set up and seed fictional data

From the project root, open a Git Bash terminal in `backend`, create and
activate a virtual environment, then install requirements:

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate
python -m pip install -r requirements.txt
```

Add your PostgreSQL `DATABASE_URL` to `.env`. On first use, initialize the
database with fictional records, five patient accounts, three doctor
accounts, and one admin account:

```bash
python -m app.seed
```

The seed command prompts you to choose and confirm a password for any newly
created accounts. Passwords are hashed before being stored. The seed data is
fictional and the command can be run again without duplicating seeded records.

| Role | Email |
| --- | --- |
| Patient | `demo.patient@carefolio-demo.com` |
| Doctor | `demo.doctor@carefolio-demo.com` |
| Doctor | `ananya.rao@carefolio-demo.com` |
| Doctor | `vikram.menon@carefolio-demo.com` |
| Admin | `demo.admin@carefolio-demo.com` |

Additional fictional patient accounts:

- `riya.sharma@carefolio-demo.com`
- `arjun.nair@carefolio-demo.com`
- `kavya.iyer@carefolio-demo.com`
- `nisha.patel@carefolio-demo.com`

New demo accounts use the password entered during seeding. Existing accounts
keep their current passwords when the seed command is run again.

The additional doctors have fictional patient access so their dashboards can
demonstrate the patient-sharing workflow.

Start the API from the `backend` directory:

```bash
python -m uvicorn app.main:app --reload
```

The API is available at `http://localhost:8000`; interactive API docs are at
`http://localhost:8000/docs`. The health check at `/health` confirms that the
database is reachable. The frontend should be running at
`http://localhost:5173`.

Patient uploads are stored under the configured `UPLOAD_DIR`; the backend
prefixes uploaded report titles and stored filenames with their category. The
activity log records plain-language account, report-upload, and sharing
changes using Indian Standard Time; it does not contain report contents.
Seeded sample names, cities, hospitals, and dates are India-oriented. The
backend does not perform OCR, AI analysis, or real medical interpretation.
Use fictional data and files only.

## Start the frontend

In a second Git Bash terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).
