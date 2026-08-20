import { formatDateLong, formatTime } from "./format";

interface BookingEmailDetails {
  to: string;
  studentName: string;
  roomName: string;
  startTimeIso: string;
  endTimeIso: string;
  bookingId: string;
}

/**
 * Sends the booking confirmation email via the Gmail API, authenticating as
 * a Google account you own using an OAuth2 refresh token (per the PRD).
 *
 * Requires four env vars — see .env.example / README.md for how to obtain
 * them from Google Cloud Console (OAuth client) + the OAuth Playground
 * (refresh token, with the gmail.send scope, for GMAIL_SENDER_EMAIL):
 *   GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_SENDER_EMAIL
 *
 * If any are missing, this silently no-ops (and logs to the server console)
 * instead of throwing — the booking itself still succeeds either way.
 */
export async function sendBookingConfirmationEmail(
  details: BookingEmailDetails
): Promise<{ sent: boolean; error?: string }> {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
  const senderEmail = process.env.GMAIL_SENDER_EMAIL;

  if (!clientId || !clientSecret || !refreshToken || !senderEmail) {
    console.log(
      `[email] Gmail API env vars not fully configured — skipping confirmation email for booking ${details.bookingId}`
    );
    return { sent: false, error: "Gmail API not configured" };
  }

  const date = formatDateLong(details.startTimeIso);
  const time = `${formatTime(details.startTimeIso)} - ${formatTime(details.endTimeIso)}`;

  try {
    const accessToken = await getGmailAccessToken(clientId, clientSecret, refreshToken);

    const subject = `Booking confirmed: ${details.roomName} on ${date}`;
    const html = `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #001e40;">Booking confirmed</h2>
        <p>Hi ${escapeHtml(details.studentName)},</p>
        <p>Your room booking is confirmed. Here are the details:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 8px 0; color: #43474f;">Room</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(details.roomName)}</td></tr>
          <tr><td style="padding: 8px 0; color: #43474f;">Date</td><td style="padding: 8px 0; font-weight: 600;">${date}</td></tr>
          <tr><td style="padding: 8px 0; color: #43474f;">Time</td><td style="padding: 8px 0; font-weight: 600;">${time}</td></tr>
        </table>
        <p style="color: #43474f; font-size: 14px;">If you need to make changes, please contact campus facilities directly.</p>
      </div>
    `;

    const raw = buildMimeMessage({
      from: senderEmail,
      to: details.to,
      subject,
      html,
    });

    const res = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      }
    );

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[email] Gmail API error:", res.status, body);
      return { sent: false, error: `Gmail API returned ${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.error("[email] Failed to send confirmation email:", err);
    return { sent: false, error: err instanceof Error ? err.message : "unknown error" };
  }
}

async function getGmailAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Failed to refresh Gmail access token (${res.status}): ${body}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Gmail token refresh response missing access_token");
  }
  return data.access_token;
}

function buildMimeMessage(msg: {
  from: string;
  to: string;
  subject: string;
  html: string;
}): string {
  const message = [
    `From: ${msg.from}`,
    `To: ${msg.to}`,
    `Subject: ${encodeSubject(msg.subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "",
    msg.html,
  ].join("\r\n");

  // Gmail API expects URL-safe, unpadded base64.
  return Buffer.from(message, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function encodeSubject(subject: string): string {
  return `=?UTF-8?B?${Buffer.from(subject, "utf-8").toString("base64")}?=`;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
