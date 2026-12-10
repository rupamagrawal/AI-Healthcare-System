from datetime import date, timedelta
from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.database.base import Base
from app.database.connection import SessionLocal, engine
from app.models import AccessGrant, ActivityLog, MedicalRecord, User, utc_now


DEMO_USERS = {
    "patient": {
        "id": "demo-patient-001",
        "name": "Aarav Mehta",
        "email": "demo.patient@carefolio-demo.com",
        "role": "patient",
        "age": 34,
        "blood_type": "O+",
        "city": "Bengaluru, Karnataka",
        "phone": "+91 90000 00001",
        "date_of_birth": "1992-03-14",
        "member_since": "2025-01-12",
    },
    "doctor": {
        "id": "demo-doctor-001",
        "name": "Dr. Priya Shah",
        "email": "demo.doctor@carefolio-demo.com",
        "role": "doctor",
        "specialty": "Internal Medicine",
        "organization": "Aarogya Family Clinic",
    },
    "admin": {
        "id": "demo-admin-001",
        "name": "Carefolio Admin",
        "email": "demo.admin@carefolio-demo.com",
        "role": "admin",
    },
}

MORE_DEMO_PATIENTS = [
    {
        "id": "demo-patient-002",
        "name": "Riya Sharma",
        "email": "riya.sharma@carefolio-demo.com",
        "role": "patient",
        "age": 46,
        "blood_type": "A+",
        "city": "Mumbai, Maharashtra",
        "phone": "+91 90000 00002",
        "date_of_birth": "1980-06-22",
        "member_since": "2025-02-04",
    },
    {
        "id": "demo-patient-003",
        "name": "Arjun Nair",
        "email": "arjun.nair@carefolio-demo.com",
        "role": "patient",
        "age": 29,
        "blood_type": "B+",
        "city": "Chennai, Tamil Nadu",
        "phone": "+91 90000 00003",
        "date_of_birth": "1997-01-09",
        "member_since": "2025-03-16",
    },
    {
        "id": "demo-patient-004",
        "name": "Kavya Iyer",
        "email": "kavya.iyer@carefolio-demo.com",
        "role": "patient",
        "age": 53,
        "blood_type": "O-",
        "city": "Pune, Maharashtra",
        "phone": "+91 90000 00004",
        "date_of_birth": "1973-09-11",
        "member_since": "2025-04-02",
    },
    {
        "id": "demo-patient-005",
        "name": "Nisha Patel",
        "email": "nisha.patel@carefolio-demo.com",
        "role": "patient",
        "age": 38,
        "blood_type": "AB+",
        "city": "Hyderabad, Telangana",
        "phone": "+91 90000 00005",
        "date_of_birth": "1988-02-27",
        "member_since": "2025-05-08",
    },
]

MORE_DEMO_DOCTORS = [
    {
        "id": "demo-doctor-002",
        "name": "Dr. Ananya Rao",
        "email": "ananya.rao@carefolio-demo.com",
        "role": "doctor",
        "specialty": "Family Medicine",
        "organization": "Sahyadri Health Centre",
    },
    {
        "id": "demo-doctor-003",
        "name": "Dr. Vikram Menon",
        "email": "vikram.menon@carefolio-demo.com",
        "role": "doctor",
        "specialty": "Cardiology",
        "organization": "Aarogya Family Clinic",
    },
]

EXTRA_DOCTOR_PATIENT_GRANTS = {
    "demo-doctor-002": ["demo-patient-001", "demo-patient-003"],
    "demo-doctor-003": ["demo-patient-002", "demo-patient-005"],
}

DEMO_RECORDS = [
    {
        "id": "r-104",
        "name": "Annual wellness panel",
        "category": "Lab results",
        "report_date": date(2025, 4, 18),
        "upload_date": date(2025, 4, 20),
        "provider": "Aarogya Family Clinic",
        "summary": "Fictional example of a routine wellness panel. Values are for interface demonstration only.",
        "parameters": [
            {"name": "Vitamin D", "value": 32, "unit": "ng/mL", "reference": "20–50"},
            {"name": "Hemoglobin", "value": 13.8, "unit": "g/dL", "reference": "12.0–16.0"},
            {"name": "Total cholesterol", "value": 182, "unit": "mg/dL", "reference": "125–200"},
        ],
    },
    {
        "id": "r-103",
        "name": "Complete blood count",
        "category": "Lab results",
        "report_date": date(2025, 2, 20),
        "upload_date": date(2025, 2, 22),
        "provider": "Aarogya Family Clinic",
        "summary": "Fictional example blood count for the Carefolio demonstration. Not a real patient result.",
        "parameters": [
            {"name": "Hemoglobin", "value": 13.5, "unit": "g/dL", "reference": "12.0–16.0"},
            {"name": "White blood cells", "value": 6.2, "unit": "10^9/L", "reference": "4.0–11.0"},
            {"name": "Platelets", "value": 245, "unit": "10^9/L", "reference": "150–400"},
        ],
    },
    {
        "id": "r-102",
        "name": "Vitamin D follow-up",
        "category": "Lab results",
        "report_date": date(2024, 12, 12),
        "upload_date": date(2024, 12, 14),
        "provider": "Sahyadri Health Centre",
        "summary": "Fictional follow-up result used to demonstrate the report comparison screen.",
        "parameters": [
            {"name": "Vitamin D", "value": 28, "unit": "ng/mL", "reference": "20–50"},
            {"name": "Calcium", "value": 9.4, "unit": "mg/dL", "reference": "8.5–10.5"},
        ],
    },
]

MORE_DEMO_RECORDS = [
    (
        "demo-patient-002",
        {
            "id": "r-201",
            "name": "Lab results: Lipid panel",
            "category": "Lab results",
            "report_date": date(2025, 5, 12),
            "upload_date": date(2025, 5, 14),
            "provider": "Aarogya Family Clinic",
            "summary": "Fictional lipid panel for demonstrating a shared patient record.",
            "parameters": [
                {"name": "Total cholesterol", "value": 176, "unit": "mg/dL", "reference": "125–200"},
                {"name": "HDL cholesterol", "value": 54, "unit": "mg/dL", "reference": "40–60"},
            ],
        },
    ),
    (
        "demo-patient-003",
        {
            "id": "r-301",
            "name": "Visit notes: Wellness check",
            "category": "Visit notes",
            "report_date": date(2025, 6, 8),
            "upload_date": date(2025, 6, 10),
            "provider": "Sahyadri Health Centre",
            "summary": "Fictional visit summary for the Carefolio demonstration.",
            "parameters": [],
        },
    ),
    (
        "demo-patient-004",
        {
            "id": "r-401",
            "name": "Imaging: Example chest X-ray",
            "category": "Imaging",
            "report_date": date(2025, 7, 3),
            "upload_date": date(2025, 7, 5),
            "provider": "Aarogya Family Clinic",
            "summary": "Fictional imaging record metadata; no real image or clinical finding is included.",
            "parameters": [],
        },
    ),
    (
        "demo-patient-005",
        {
            "id": "r-501",
            "name": "Lab results: Metabolic panel",
            "category": "Lab results",
            "report_date": date(2025, 8, 17),
            "upload_date": date(2025, 8, 19),
            "provider": "Sahyadri Health Centre",
            "summary": "Fictional metabolic panel for demonstrating a shared patient record.",
            "parameters": [
                {"name": "Glucose", "value": 91, "unit": "mg/dL", "reference": "70–99"},
                {"name": "Sodium", "value": 139, "unit": "mmol/L", "reference": "135–145"},
            ],
        },
    ),
]


def seed_demo_data() -> None:
    Base.metadata.create_all(bind=engine)
    password = getpass("Choose a password for any new local demo accounts (at least 8 characters): ")
    if len(password) < 8:
        raise SystemExit("Password must contain at least 8 characters.")
    confirmation = getpass("Confirm demo account password: ")
    if password != confirmation:
        raise SystemExit("Passwords did not match; no demo data was added.")

    with SessionLocal.begin() as db:
        users: dict[str, User] = {}
        for key, details in DEMO_USERS.items():
            user = db.get(User, details["id"])
            if user is None:
                user = db.scalar(select(User).where(User.email == details["email"]))
            if user is None:
                user = User(
                    **details,
                    password_hash=hash_password(password),
                    status="Active",
                )
                db.add(user)
                db.flush()
            user.email = details["email"]
            for field, value in details.items():
                if field not in {"id", "email", "role"}:
                    setattr(user, field, value)
            users[key] = user

        patient = users["patient"]
        doctor = users["doctor"]
        admin = users["admin"]
        doctors_by_demo_id = {DEMO_USERS["doctor"]["id"]: doctor}
        for details in MORE_DEMO_DOCTORS:
            demo_doctor = db.get(User, details["id"])
            if demo_doctor is None:
                demo_doctor = db.scalar(select(User).where(User.email == details["email"]))
            if demo_doctor is None:
                demo_doctor = User(
                    **details,
                    password_hash=hash_password(password),
                    status="Active",
                )
                db.add(demo_doctor)
                db.flush()
            demo_doctor.email = details["email"]
            for field, value in details.items():
                if field not in {"id", "email", "role"}:
                    setattr(demo_doctor, field, value)
            doctors_by_demo_id[details["id"]] = demo_doctor

        patients = [patient]
        patients_by_demo_id = {DEMO_USERS["patient"]["id"]: patient}
        for details in MORE_DEMO_PATIENTS:
            demo_patient = db.get(User, details["id"])
            if demo_patient is None:
                demo_patient = db.scalar(select(User).where(User.email == details["email"]))
            if demo_patient is None:
                demo_patient = User(
                    **details,
                    password_hash=hash_password(password),
                    status="Active",
                )
                db.add(demo_patient)
                db.flush()
            demo_patient.email = details["email"]
            for field, value in details.items():
                if field not in {"id", "email", "role"}:
                    setattr(demo_patient, field, value)
            patients.append(demo_patient)
            patients_by_demo_id[details["id"]] = demo_patient

        for details in DEMO_RECORDS:
            record = db.get(MedicalRecord, details["id"])
            if record is None:
                db.add(
                    MedicalRecord(
                        **details,
                        patient_id=patient.id,
                        status="Ready",
                    )
                )
            else:
                record.provider = details["provider"]

        for doctor_id, patient_ids in EXTRA_DOCTOR_PATIENT_GRANTS.items():
            demo_doctor = doctors_by_demo_id[doctor_id]
            for patient_id in patient_ids:
                demo_patient = patients_by_demo_id[patient_id]
                grant = db.scalar(
                    select(AccessGrant).where(
                        AccessGrant.patient_id == demo_patient.id,
                        AccessGrant.doctor_id == demo_doctor.id,
                    )
                )
                if grant is None:
                    now = utc_now()
                    db.add(
                        AccessGrant(
                            id=f"demo-grant-{doctor_id[-3:]}-{patient_id[-3:]}",
                            patient_id=demo_patient.id,
                            doctor_id=demo_doctor.id,
                            status="Granted",
                            granted_at=now,
                            expires_at=now + timedelta(days=365),
                        )
                    )

        for patient_id, details in MORE_DEMO_RECORDS:
            record = db.get(MedicalRecord, details["id"])
            if record is None:
                db.add(
                    MedicalRecord(
                        **details,
                        patient_id=patients_by_demo_id[patient_id].id,
                        status="Ready",
                    )
                )
            else:
                record.provider = details["provider"]

        for index, demo_patient in enumerate(patients, start=1):
            grant = db.scalar(
                select(AccessGrant).where(
                    AccessGrant.patient_id == demo_patient.id,
                    AccessGrant.doctor_id == doctor.id,
                )
            )
            if grant is None:
                now = utc_now()
                db.add(
                    AccessGrant(
                        id=f"demo-grant-{index:03d}",
                        patient_id=demo_patient.id,
                        doctor_id=doctor.id,
                        status="Granted",
                        granted_at=now,
                        expires_at=now + timedelta(days=365),
                    )
                )

        seed_events = [
            ("demo-event-patient", patient, "Demo workspace created", "Fictional sample account", "Account"),
            ("demo-event-doctor", doctor, "Patient shared records", patient.name, "Access"),
            ("demo-event-admin", admin, "Demo data initialized", "Fictional sample accounts", "Account"),
        ]
        for event_id, actor, action, target, category in seed_events:
            if db.get(ActivityLog, event_id) is None:
                db.add(
                    ActivityLog(
                        id=event_id,
                        actor_id=actor.id,
                        actor=actor.name,
                        action=action,
                        target=target,
                        category=category,
                    )
                )
        for index, demo_patient in enumerate(patients[1:], start=2):
            event_id = f"demo-event-patient-{index:03d}"
            if db.get(ActivityLog, event_id) is None:
                db.add(
                    ActivityLog(
                        id=event_id,
                        actor_id=demo_patient.id,
                        actor=demo_patient.name,
                        action="Demo workspace created",
                        target="Fictional sample account",
                        category="Account",
                    )
                )
            grant_event_id = f"demo-event-grant-{index:03d}"
            if db.get(ActivityLog, grant_event_id) is None:
                db.add(
                    ActivityLog(
                        id=grant_event_id,
                        actor_id=demo_patient.id,
                        actor=demo_patient.name,
                        action="Doctor access granted",
                        target=doctor.name,
                        category="Access",
                    )
                )
        old_names = {
            "Alex Morgan": "Aarav Mehta",
            "Jordan Lee": "Riya Sharma",
            "Sam Rivera": "Arjun Nair",
            "Taylor Brooks": "Kavya Iyer",
            "Casey Patel": "Nisha Patel",
            "Dr. Olivia Chen": "Dr. Ananya Rao",
            "Dr. Mateo Silva": "Dr. Vikram Menon",
        }
        for event in db.scalars(select(ActivityLog)).all():
            for old_name, new_name in old_names.items():
                event.actor = event.actor.replace(old_name, new_name)
                event.target = event.target.replace(old_name, new_name)
        for doctor_index, (doctor_id, patient_ids) in enumerate(EXTRA_DOCTOR_PATIENT_GRANTS.items(), start=2):
            demo_doctor = doctors_by_demo_id[doctor_id]
            account_event_id = f"demo-event-doctor-{doctor_index:03d}"
            if db.get(ActivityLog, account_event_id) is None:
                db.add(
                    ActivityLog(
                        id=account_event_id,
                        actor_id=demo_doctor.id,
                        actor=demo_doctor.name,
                        action="Account created",
                        target="Doctor account",
                        category="Account",
                    )
                )
            for patient_id in patient_ids:
                demo_patient = patients_by_demo_id[patient_id]
                grant_event_id = f"demo-event-grant-{doctor_index:03d}-{patient_id[-3:]}"
                if db.get(ActivityLog, grant_event_id) is None:
                    db.add(
                        ActivityLog(
                            id=grant_event_id,
                            actor_id=demo_patient.id,
                            actor=demo_patient.name,
                            action="Doctor access granted",
                            target=demo_doctor.name,
                            category="Access",
                        )
                    )
    print("Demo data is ready.")
    for key in ("patient", "doctor", "admin"):
        print(f"{key.title()} login: {DEMO_USERS[key]['email']}")
    for demo_doctor in MORE_DEMO_DOCTORS:
        print(f"Additional doctor login: {demo_doctor['email']}")
    for demo_patient in MORE_DEMO_PATIENTS:
        print(f"Additional patient login: {demo_patient['email']}")
    print("New accounts use the password you entered; existing accounts keep their current passwords.")


if __name__ == "__main__":
    seed_demo_data()
