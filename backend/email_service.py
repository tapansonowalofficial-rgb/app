"""SendGrid email helper. Falls back to logging when no API key is present."""
import os
import asyncio
import logging
from typing import Optional

logger = logging.getLogger(__name__)


def _sendgrid_configured() -> bool:
    return bool(os.environ.get("SENDGRID_API_KEY")) and bool(os.environ.get("SENDER_EMAIL"))


def _send_sync(to: str, subject: str, html: str, text: str) -> bool:
    """Synchronous SendGrid call. Returns True on 2xx."""
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
    except ImportError:  # pragma: no cover
        logger.warning("sendgrid package not installed; skipping send")
        return False
    try:
        message = Mail(
            from_email=os.environ["SENDER_EMAIL"],
            to_emails=to,
            subject=subject,
            html_content=html,
            plain_text_content=text,
        )
        sg = SendGridAPIClient(os.environ["SENDGRID_API_KEY"])
        resp = sg.send(message)
        return 200 <= resp.status_code < 300
    except Exception as e:
        logger.exception(f"SendGrid send failed: {e}")
        return False


async def send_email(to: str, subject: str, html: str, text: Optional[str] = None) -> bool:
    """Async wrapper. No-op (returns False) when SendGrid isn't configured."""
    if not _sendgrid_configured():
        logger.info(f"[email-stub] would send to={to} subject={subject!r}")
        return False
    plain = text or _strip(html)
    return await asyncio.to_thread(_send_sync, to, subject, html, plain)


def _strip(html: str) -> str:
    import re
    return re.sub(r"<[^>]+>", "", html).strip()


def password_reset_email(full_name: str, reset_url: str) -> tuple[str, str, str]:
    """Returns (subject, html, plain) for the reset email."""
    subject = "Reset your Health-ID password"
    name = full_name.split(" ")[0] if full_name else "there"
    html = f"""
    <div style="font-family: -apple-system, system-ui, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; color: #0c1422;">
      <div style="background: linear-gradient(135deg,#10b981,#06b6d4); color:#04111a; padding: 18px 22px; border-radius: 14px;">
        <div style="font-size: 11px; letter-spacing: .22em; text-transform: uppercase; font-weight: 700;">Health-ID</div>
        <div style="font-size: 22px; font-weight: 600; margin-top: 4px;">Reset your password</div>
      </div>
      <p style="margin-top: 24px;">Hi {name},</p>
      <p>We received a request to reset your Health-ID password. Click the button below to choose a new one. This link expires in 2 hours and can only be used once.</p>
      <p style="margin: 28px 0;">
        <a href="{reset_url}" style="background:#10b981;color:#04111a;padding:12px 22px;border-radius:9999px;text-decoration:none;font-weight:600;">Reset password</a>
      </p>
      <p style="font-size: 12px; color:#5b6878;">Or copy this link into your browser:<br><span style="word-break:break-all">{reset_url}</span></p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0;">
      <p style="font-size: 11px; color:#7a8699;">If you didn't request this, you can ignore this email. Your password won't change.<br>Health-ID · www.health-id.in</p>
    </div>
    """
    plain = (
        f"Hi {name},\n\n"
        "We received a request to reset your Health-ID password.\n"
        f"Reset link (expires in 2 hours): {reset_url}\n\n"
        "If you didn't request this, you can ignore this email.\n— Health-ID"
    )
    return subject, html, plain
