/**
 * AgriAI HTTPS Email Relay (Google Apps Script)
 * ==============================================
 * Deploy this in Google Apps Script (https://script.google.com) under your Gmail
 * account so external servers like Render Free Tier (which blocks SMTP ports 587/465)
 * can send Forgot Password OTP and login alert emails over HTTPS port 443.
 *
 * Setup steps:
 * 1. Open https://script.google.com -> "New project".
 * 2. Paste this file into Code.gs and save.
 * 3. Optional security: replace "" in WEBHOOK_SECRET with a random secret string,
 *    and set the same value as EMAIL_WEBHOOK_SECRET on Render.
 * 4. Click Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me (your Gmail)
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (ends with /exec) and add it in Render -> Environment:
 *    EMAIL_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
 */

const WEBHOOK_SECRET = ""; // Optional: match EMAIL_WEBHOOK_SECRET in backend env

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    if (WEBHOOK_SECRET && data.secret !== WEBHOOK_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Unauthorized webhook secret" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const recipients = Array.isArray(data.recipients)
      ? data.recipients.join(",")
      : (data.to || "");

    if (!recipients || !data.subject) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Missing recipient or subject" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    GmailApp.sendEmail(recipients, data.subject, data.textBody || "", {
      htmlBody: data.htmlBody || undefined,
      name: data.fromName || "AgriAI Account Security"
    });

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
