import os
import sys
import smtplib
import email.utils
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

# Load backend/.env
backend_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(backend_dir, ".env"), override=True)

smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip()
try:
    smtp_port = int(os.environ.get("SMTP_PORT", 587))
except (ValueError, TypeError):
    smtp_port = 587

raw_user = os.environ.get("SMTP_USER") or os.environ.get("GMAIL_USER")
raw_pass = os.environ.get("SMTP_PASSWORD") or os.environ.get("GMAIL_APP_PASSWORD")

print("=" * 60)
print("  AgriAI Gmail SMTP Dispatch Diagnostic Tool")
print("=" * 60)
print(f"SMTP Host: {smtp_host}")
print(f"SMTP Port: {smtp_port}")
print(f"SMTP User: {raw_user if raw_user else '<NOT CONFIGURED>'}")
print(f"SMTP Pass: {'*' * len(raw_pass) if raw_pass else '<NOT CONFIGURED>'}")

if not raw_user or not raw_pass:
    print("\n[INFO] SMTP credentials are not yet set in backend/.env.")
    print("To enable real-world Gmail delivery:")
    print("  1. Go to https://myaccount.google.com/apppasswords")
    print("  2. Create an App name (e.g. 'AgriAI OTP')")
    print("  3. Copy the 16-character code into backend/.env:")
    print("     SMTP_USER=your_email@gmail.com")
    print("     SMTP_PASSWORD=xxxx xxxx xxxx xxxx")
    sys.exit(0)

clean_user = raw_user.strip()
clean_pass = raw_pass.replace(" ", "").strip()
clean_from = (os.environ.get("SMTP_FROM") or clean_user).strip()

recipient = sys.argv[1] if len(sys.argv) > 1 else clean_user
test_otp = "842195"

msg = MIMEMultipart("alternative")
msg["Subject"] = f"{test_otp} is your AgriAI Test Verification Code"
msg["From"] = email.utils.formataddr(("AgriAI Account Security", clean_from))
msg["To"] = recipient
msg["Date"] = email.utils.formatdate(localtime=True)
msg["Message-ID"] = email.utils.make_msgid(domain="agriai.org")

plain_text = f"Your AgriAI test verification OTP code is: {test_otp}"
msg.attach(MIMEText(plain_text, "plain", "utf-8"))

print(f"\nAttempting to connect to {smtp_host}:{smtp_port}...")
try:
    if smtp_port == 465:
        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as s:
            print("Connected via SSL. Logging in...")
            s.login(clean_user, clean_pass)
            print("Sending test message...")
            s.send_message(msg)
    else:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as s:
            print("Connected via STARTTLS. Upgrading connection...")
            s.ehlo()
            s.starttls()
            s.ehlo()
            print("Logging in...")
            s.login(clean_user, clean_pass)
            print(f"Sending test message to {recipient}...")
            s.send_message(msg)

    print(f"\n[SUCCESS] Live test email delivered successfully to {recipient}!")
except smtplib.SMTPAuthenticationError as err:
    print(f"\n[ERROR] Authentication failed: {err}")
    print("Hint: Google requires a 16-character App Password, NOT your personal Google password.")
except Exception as e:
    print(f"\n[ERROR] SMTP dispatch failed: {type(e).__name__}: {e}")
