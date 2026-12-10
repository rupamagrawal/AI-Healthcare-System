from datetime import date
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["patient", "doctor"]
    specialty: str | None = Field(default=None, max_length=120)


class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    city: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=40)
    date_of_birth: str = Field(default="", max_length=10)

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: str) -> str:
        if not value:
            return value
        try:
            parsed = date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("Enter a valid date of birth") from exc
        if parsed > date.today():
            raise ValueError("Date of birth cannot be in the future")
        return parsed.isoformat()


class GrantRequest(BaseModel):
    doctor_id: str = Field(min_length=1, max_length=36)


class UserStatusUpdate(BaseModel):
    status: Literal["Active", "Inactive"]
