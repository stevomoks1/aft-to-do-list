import datetime
import hashlib
import os
from pathlib import Path
import secrets
from dotenv import load_dotenv
import httpx

load_dotenv(Path(__file__).resolve().parent / ".env")

BREVO_SMTP_URL = "https://api.brevo.com/v3/smtp/email"


def create_verification_token() -> tuple[str, str, datetime.datetime]:
    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_verification_token(raw_token)
    expires_at = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=24)
    return raw_token, token_hash, expires_at


def create_password_reset_token() -> tuple[str, str, datetime.datetime]:
    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_verification_token(raw_token)
    expires_at = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)
    return raw_token, token_hash, expires_at


def hash_verification_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


async def send_verification_email(to_email: str, to_name: str, raw_token: str) -> None:
    api_key = os.getenv("BREVO_API_KEY", "").strip()
    sender_email = os.getenv("BREVO_SENDER_EMAIL", "").strip()
    sender_name = os.getenv("BREVO_SENDER_NAME", "TaskFlow").strip()
    app_base_url = os.getenv("APP_BASE_URL", "http://localhost:5173").rstrip("/")

    if not api_key or not sender_email:
        raise RuntimeError("BREVO_API_KEY and BREVO_SENDER_EMAIL must be configured in .env")

    verify_link = f"{app_base_url}/verify-email?token={raw_token}"

    payload = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": to_email, "name": to_name}],
        "subject": "Verify your TaskFlow email",
        "htmlContent": (
            f"<p>Hi {to_name},</p>"
            f"<p>Welcome to TaskFlow! Please verify your email address by clicking the link below "
            f"(this link expires in 24 hours):</p>"
            f'<p><a href="{verify_link}">Verify My Email</a></p>'
            f"<p>If you did not sign up for TaskFlow, you can safely ignore this email.</p>"
        ),
        "textContent": f"Hi {to_name}, verify your TaskFlow email here: {verify_link}",
    }

    headers = {
        "api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(BREVO_SMTP_URL, json=payload, headers=headers)
        response.raise_for_status()


async def send_password_reset_email(to_email: str, to_name: str, raw_token: str) -> None:
    api_key = os.getenv("BREVO_API_KEY", "").strip()
    sender_email = os.getenv("BREVO_SENDER_EMAIL", "").strip()
    sender_name = os.getenv("BREVO_SENDER_NAME", "TaskFlow").strip()
    app_base_url = os.getenv("APP_BASE_URL", "http://localhost:5173").rstrip("/")

    if not api_key or not sender_email:
        raise RuntimeError("BREVO_API_KEY and BREVO_SENDER_EMAIL must be configured in .env")

    reset_link = f"{app_base_url}/?reset_token={raw_token}"
    payload = {
        "sender": {"name": sender_name, "email": sender_email},
        "to": [{"email": to_email, "name": to_name}],
        "subject": "Reset your TaskFlow password",
        "htmlContent": (
            f"<p>Hi {to_name},</p>"
            "<p>We received a request to reset your TaskFlow password. "
            "This link expires in one hour and can only be used once:</p>"
            f'<p><a href="{reset_link}">Reset My Password</a></p>'
            "<p>If you did not request this, you can safely ignore this email.</p>"
        ),
        "textContent": f"Hi {to_name}, reset your TaskFlow password here: {reset_link}",
    }
    headers = {
        "api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.post(BREVO_SMTP_URL, json=payload, headers=headers)
        response.raise_for_status()
