import logging
import re
import uuid
from datetime import date, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.database.base import Base
from app.database.connection import engine
from app.dependencies import get_current_user, get_db
from app.models import AccessGrant, ActivityLog, MedicalRecord, User, utc_now
from app.schemas import GrantRequest, LoginRequest, ProfileUpdate, RegisterRequest, UserStatusUpdate

logger = logging.getLogger(__name__)
settings = get_settings()
api_prefix = "/api/v1"
allowed_upload_types = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}

app = FastAPI(title="Carefolio API", version="1.0.0", description="Healthcare record management development API.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.on_event("startup")
def create_database_tables() -> None:
    Base.metadata.create_all(bind=engine)


def require_role(user: User, role: str) -> None:
    if user.role != role:
        raise HTTPException(status_code=403, detail="You do not have permission to access this resource")


def user_response(user: User) -> dict[str, str]:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "status": user.status,
    }


def doctor_response(user: User) -> dict[str, str | None]:
    return {
        **user_response(user),
        "specialty": user.specialty or "",
        "organization": user.organization or "",
    }


def record_response(record: MedicalRecord) -> dict[str, object]:
    return {
        "id": record.id,
        "name": record.name,
        "category": record.category,
        "reportDate": record.report_date.isoformat(),
        "uploadDate": record.upload_date.isoformat(),
        "status": record.status,
        "provider": record.provider,
        "summary": record.summary,
        "parameters": record.parameters,
    }


def grant_is_active(grant: AccessGrant) -> bool:
    expires_at = grant.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return grant.status == "Granted" and expires_at > utc_now()


def grant_response(grant: AccessGrant) -> dict[str, str]:
    return {
        "id": grant.id,
        "doctorId": grant.doctor_id,
        "patientId": grant.patient_id,
        "status": "Granted" if grant_is_active(grant) else "Revoked",
        "grantedAt": grant.granted_at.date().isoformat(),
        "expiresAt": grant.expires_at.date().isoformat(),
    }


def activity_response(event: ActivityLog) -> dict[str, str]:
    action = event.action
    if action == "Account created":
        message = f"{event.actor} created a {event.target.lower()}."
    elif action == "Profile details updated":
        message = f"{event.actor} updated their profile."
    elif action == "Report uploaded":
        message = f"{event.actor} uploaded a report to {event.target}."
    elif action == "Doctor access granted":
        message = f"{event.actor} gave {event.target} access to their records."
    elif action == "Doctor access revoked":
        message = f"{event.actor} removed {event.target}'s access to their records."
    elif action.startswith("Account "):
        message = f"{event.actor} changed {event.target}'s account status to {action.removeprefix('Account ').lower()}."
    elif action == "Demo workspace created":
        message = f"{event.actor}'s fictional demo account was created."
    elif action == "Patient shared records":
        message = f"{event.actor} was granted access to {event.target}'s fictional records."
    elif action == "Demo data initialized":
        message = f"{event.actor} initialized the fictional demo accounts."
    else:
        message = f"{event.actor}: {action} ({event.target})."
    created_at = event.created_at
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    india_time = created_at.astimezone(ZoneInfo("Asia/Kolkata"))
    return {
        "id": event.id,
        "actor": event.actor,
        "action": event.action,
        "target": event.target,
        "message": message,
        "time": india_time.strftime("%d %b %Y, %I:%M %p IST"),
        "category": event.category,
    }


def add_activity(
    db: Session,
    user: User,
    action: str,
    target: str,
    category: str,
) -> None:
    db.add(
        ActivityLog(
            id=str(uuid.uuid4()),
            actor_id=user.id,
            actor=user.name,
            action=action,
            target=target,
            category=category,
        )
    )


def active_grant(db: Session, patient_id: str, doctor_id: str) -> AccessGrant | None:
    grant = db.scalar(
        select(AccessGrant).where(
            AccessGrant.patient_id == patient_id,
            AccessGrant.doctor_id == doctor_id,
            AccessGrant.status == "Granted",
        )
    )
    return grant if grant is not None and grant_is_active(grant) else None


def require_record_access(db: Session, record: MedicalRecord, user: User) -> None:
    if user.role == "patient" and record.patient_id == user.id:
        return
    if user.role == "doctor" and active_grant(db, record.patient_id, user.id) is not None:
        return
    raise HTTPException(status_code=404, detail="Record not found")


def recent_activity(db: Session, user: User, limit: int = 8) -> list[dict[str, str]]:
    query = select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit)
    if user.role != "admin":
        query = query.where(ActivityLog.actor_id == user.id)
    return [activity_response(event) for event in db.scalars(query).all()]


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.exception("Database health check failed")
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok", "database": "connected"}


@app.post(f"{api_prefix}/auth/login", tags=["auth"])
def login(body: LoginRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    user = db.scalar(select(User).where(func.lower(User.email) == str(body.email).lower()))
    if user is None or user.status != "Active" or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {
        "access_token": create_access_token(user.id, user.role),
        "token_type": "bearer",
        "user": user_response(user),
    }


@app.post(f"{api_prefix}/auth/register", status_code=201, tags=["auth"])
def register(body: RegisterRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    if body.role == "doctor" and not (body.specialty or "").strip():
        raise HTTPException(status_code=422, detail="Doctor specialty is required")
    user = User(
        id=str(uuid.uuid4()),
        name=body.name.strip(),
        email=str(body.email).lower(),
        password_hash=hash_password(body.password),
        role=body.role,
        specialty=(body.specialty or "").strip() or None,
    )
    db.add(user)
    add_activity(db, user, "Account created", f"{user.role.title()} account", "Account")
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    db.refresh(user)
    return {
        "access_token": create_access_token(user.id, user.role),
        "token_type": "bearer",
        "user": user_response(user),
    }


@app.get(f"{api_prefix}/auth/me", tags=["auth"])
def who_am_i(user: User = Depends(get_current_user)) -> dict[str, str]:
    return user_response(user)


@app.get(f"{api_prefix}/patients/me", tags=["patients"])
def get_patient_profile(
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    require_role(user, "patient")
    return {
        "name": user.name,
        "email": user.email,
        "city": user.city or "",
        "phone": user.phone or "",
        "date_of_birth": user.date_of_birth or "",
    }


@app.put(f"{api_prefix}/patients/me", tags=["patients"])
def update_patient_profile(
    body: ProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    require_role(user, "patient")
    normalized_email = str(body.email).lower()
    other_user = db.scalar(select(User).where(func.lower(User.email) == normalized_email, User.id != user.id))
    if other_user is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user.name = body.name.strip()
    user.email = normalized_email
    user.city = body.city.strip() or None
    user.phone = body.phone.strip() or None
    user.date_of_birth = body.date_of_birth.strip() or None
    add_activity(db, user, "Profile details updated", "Account profile", "Account")
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    db.refresh(user)
    return user_response(user)


@app.get(f"{api_prefix}/dashboard/{{role}}", tags=["dashboard"])
def dashboard(
    role: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, object]:
    require_role(user, role)
    events = recent_activity(db, user)
    if role == "patient":
        records = db.scalars(
            select(MedicalRecord)
            .where(MedicalRecord.patient_id == user.id)
            .order_by(MedicalRecord.report_date.desc())
        ).all()
        grants = db.scalars(
            select(AccessGrant).where(
                AccessGrant.patient_id == user.id,
                AccessGrant.status == "Granted",
            )
        ).all()
        return {
            "total_records": len(records),
            "recent_reports": [record_response(record) for record in records[:5]],
            "doctor_access_count": sum(grant_is_active(grant) for grant in grants),
            "recent_activity": events,
        }
    if role == "doctor":
        patient_grants = db.scalars(
            select(AccessGrant).where(AccessGrant.doctor_id == user.id, AccessGrant.status == "Granted")
        ).all()
        active_patient_ids = {
            grant.patient_id
            for grant in patient_grants
            if grant_is_active(grant)
            and (patient := db.get(User, grant.patient_id)) is not None
            and patient.status == "Active"
        }
        reviewed_count = db.scalar(
            select(func.count(MedicalRecord.id)).where(MedicalRecord.patient_id.in_(active_patient_ids))
        ) if active_patient_ids else 0
        return {
            "authorized_patient_count": len(active_patient_ids),
            "reports_reviewed": reviewed_count or 0,
            "recent_activity": events,
        }
    if role == "admin":
        users = db.scalars(select(User)).all()
        return {
            "total_users": len(users),
            "total_patients": sum(candidate.role == "patient" for candidate in users),
            "total_doctors": sum(candidate.role == "doctor" for candidate in users),
            "active_users": sum(candidate.status == "Active" for candidate in users),
            "recent_activity": events,
        }
    raise HTTPException(status_code=404, detail="Dashboard not found")


@app.get(f"{api_prefix}/records", tags=["records"])
def list_records(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, object]]:
    if user.role == "patient":
        query = select(MedicalRecord).where(MedicalRecord.patient_id == user.id)
    elif user.role == "doctor":
        grants = db.scalars(
            select(AccessGrant).where(AccessGrant.doctor_id == user.id, AccessGrant.status == "Granted")
        ).all()
        patient_ids = {
            grant.patient_id
            for grant in grants
            if grant_is_active(grant)
            and (patient := db.get(User, grant.patient_id)) is not None
            and patient.status == "Active"
        }
        query = select(MedicalRecord).where(MedicalRecord.patient_id.in_(patient_ids))
    else:
        raise HTTPException(status_code=403, detail="Administrators cannot access private medical records")
    records = db.scalars(query.order_by(MedicalRecord.report_date.desc())).all()
    return [record_response(record) for record in records]


@app.get(f"{api_prefix}/records/{{record_id}}", tags=["records"])
def get_record(
    record_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, object]:
    record = db.get(MedicalRecord, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    require_record_access(db, record, user)
    return record_response(record)


@app.post(f"{api_prefix}/records", status_code=201, tags=["records"])
async def upload_record(
    name: str = Form(min_length=1, max_length=180),
    category: str = Form(min_length=1, max_length=80),
    report_date: date = Form(),
    file: UploadFile = File(),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, object]:
    require_role(user, "patient")
    suffix = Path(file.filename or "").suffix.lower()
    expected_content_type = allowed_upload_types.get(suffix)
    if expected_content_type is None or file.content_type != expected_content_type:
        raise HTTPException(status_code=415, detail="Choose a PDF, PNG, JPG or WebP file")
    content = await file.read(settings.max_upload_size_mb * 1024 * 1024 + 1)
    if len(content) > settings.max_upload_size_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail="The uploaded file exceeds the configured size limit")
    report_name = name.strip()
    prefix = f"{category.strip()}:"
    if not report_name.casefold().startswith(prefix.casefold()):
        report_name = f"{prefix} {report_name}"
    if len(report_name) > 180:
        raise HTTPException(status_code=422, detail="The report name is too long after adding its category")
    category_prefix = re.sub(r"[^a-z0-9]+", "-", category.lower()).strip("-") or "report"
    stored_name = f"{category_prefix}-{uuid.uuid4()}{suffix}"
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_path = upload_dir / stored_name
    stored_path.write_bytes(content)
    record = MedicalRecord(
        id=str(uuid.uuid4()),
        patient_id=user.id,
        name=report_name,
        category=category.strip(),
        report_date=report_date,
        upload_date=utc_now().date(),
        status="Needs review",
        provider="Patient uploaded",
        summary="A fictional document was uploaded. No OCR or AI analysis was performed.",
        parameters=[],
        file_path=str(stored_path),
        original_filename=f"{category.strip()}: {Path(file.filename or 'report').name}"[:255],
    )
    db.add(record)
    add_activity(db, user, "Report uploaded", "their health records", "Record")
    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        stored_path.unlink(missing_ok=True)
        logger.exception("Failed to save uploaded report metadata")
        raise HTTPException(status_code=500, detail="The report could not be saved") from exc
    db.refresh(record)
    return record_response(record)


@app.get(f"{api_prefix}/access-grants", tags=["access"])
def list_access_grants(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, str]]:
    require_role(user, "patient")
    grants = db.scalars(
        select(AccessGrant).where(AccessGrant.patient_id == user.id).order_by(AccessGrant.granted_at.desc())
    ).all()
    return [grant_response(grant) for grant in grants]


@app.post(f"{api_prefix}/access-grants", status_code=201, tags=["access"])
def create_access_grant(
    body: GrantRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    require_role(user, "patient")
    doctor = db.get(User, body.doctor_id)
    if doctor is None or doctor.role != "doctor" or doctor.status != "Active":
        raise HTTPException(status_code=404, detail="Active doctor not found")
    now = utc_now()
    grant = db.scalar(
        select(AccessGrant).where(
            AccessGrant.patient_id == user.id,
            AccessGrant.doctor_id == doctor.id,
        )
    )
    if grant is None:
        grant = AccessGrant(
            id=str(uuid.uuid4()),
            patient_id=user.id,
            doctor_id=doctor.id,
            status="Granted",
            granted_at=now,
            expires_at=now + timedelta(days=365),
        )
        db.add(grant)
    else:
        grant.status = "Granted"
        grant.granted_at = now
        grant.expires_at = now + timedelta(days=365)
    add_activity(db, user, "Doctor access granted", doctor.name, "Access")
    db.commit()
    db.refresh(grant)
    return grant_response(grant)


@app.delete(f"{api_prefix}/access-grants/{{grant_id}}", status_code=204, tags=["access"])
def revoke_access_grant(
    grant_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    require_role(user, "patient")
    grant = db.get(AccessGrant, grant_id)
    if grant is None or grant.patient_id != user.id:
        raise HTTPException(status_code=404, detail="Access grant not found")
    grant.status = "Revoked"
    doctor = db.get(User, grant.doctor_id)
    add_activity(db, user, "Doctor access revoked", doctor.name if doctor else "Clinician", "Access")
    db.commit()


@app.get(f"{api_prefix}/doctors/directory", tags=["doctors"])
def doctor_directory(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, str | None]]:
    require_role(user, "patient")
    doctors = db.scalars(
        select(User).where(User.role == "doctor", User.status == "Active").order_by(User.name)
    ).all()
    return [doctor_response(doctor) for doctor in doctors]


@app.get(f"{api_prefix}/doctors/me/patients", tags=["doctors"])
def doctor_patients(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, str]]:
    require_role(user, "doctor")
    grants = db.scalars(
        select(AccessGrant).where(AccessGrant.doctor_id == user.id, AccessGrant.status == "Granted")
    ).all()
    patient_ids = {
        grant.patient_id
        for grant in grants
        if grant_is_active(grant)
        and (patient := db.get(User, grant.patient_id)) is not None
        and patient.status == "Active"
    }
    patients = db.scalars(
        select(User).where(User.id.in_(patient_ids)).order_by(User.name)
    ).all() if patient_ids else []
    return [user_response(patient) for patient in patients]


@app.get(f"{api_prefix}/doctors/me/patients/{{patient_id}}", tags=["doctors"])
def doctor_patient_detail(
    patient_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, object]:
    require_role(user, "doctor")
    if active_grant(db, patient_id, user.id) is None:
        raise HTTPException(status_code=404, detail="Patient not found or access has expired")
    patient = db.get(User, patient_id)
    if patient is None or patient.role != "patient" or patient.status != "Active":
        raise HTTPException(status_code=404, detail="Patient not found or access has expired")
    records = db.scalars(
        select(MedicalRecord)
        .where(MedicalRecord.patient_id == patient.id)
        .order_by(MedicalRecord.report_date.desc())
    ).all()
    return {
        **user_response(patient),
        "city": patient.city or "",
        "age": patient.age or 0,
        "records": [record_response(record) for record in records],
    }


@app.get(f"{api_prefix}/admin/users", tags=["admin"])
def admin_users(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, str]]:
    require_role(user, "admin")
    users = db.scalars(select(User).order_by(User.name)).all()
    return [user_response(candidate) for candidate in users]


@app.patch(f"{api_prefix}/admin/users/{{user_id}}/status", tags=["admin"])
def set_user_status(
    user_id: str,
    body: UserStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    require_role(user, "admin")
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == user.id and body.status == "Inactive":
        raise HTTPException(status_code=409, detail="You cannot deactivate your own account")
    target.status = body.status
    add_activity(db, user, f"Account {body.status.lower()}", target.name, "Account")
    db.commit()
    db.refresh(target)
    return user_response(target)


@app.get(f"{api_prefix}/admin/activity", tags=["admin"])
def admin_activity(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, str]]:
    require_role(user, "admin")
    events = db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(200)).all()
    return [activity_response(event) for event in events]
