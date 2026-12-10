# CareFolio

CareFolio is a healthcare-record management prototype with patient, doctor,
and administrator workspaces. It uses fictional India-based demo data.
Authentication, uploads, and AI-style assistance are for demonstration only;
there is no real medical analysis.

## Features

- Patient profiles, medical records, report uploads, comparisons, and doctor
  access controls.
- Doctor dashboards showing patients who have granted access.
- Admin user management and a plain-language activity log.
- FastAPI backend with PostgreSQL storage for the local demo.
- India-oriented names, locations, and date/time presentation.

## Run locally with Git Bash

### Backend

Make sure PostgreSQL is running. In the first Git Bash terminal, from the
project root:

```bash
cd backend
if [ ! -f .env ]; then cp .env.example .env; fi
# Edit .env with your local PostgreSQL settings before continuing.
python -m venv .venv
source .venv/Scripts/activate
python -m pip install -r requirements.txt
python -m app.seed
python -m uvicorn app.main:app --reload
```

The seed command prompts for a password for newly created demo accounts.
Existing demo accounts keep their existing passwords. The API docs are at
<http://localhost:8000/docs>.

### Frontend

In a second Git Bash terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually
<http://localhost:5173>.

## Demo data and privacy

Use fictional names, records, and files only. Uploaded files are stored in the
configured local upload directory. The prototype does not connect to an LLM,
perform OCR, or provide medical advice.

## Contributors

- Rupam Agrawal
- Rahul Hadap
- Aryan Jadhav
- Vaishnavi Jadahv
