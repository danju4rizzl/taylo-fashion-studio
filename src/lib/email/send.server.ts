const RESEND_URL = "https://api.resend.com/emails";
// Must be an address on a domain verified in Resend (currently mailer.taylo.shop).
const DEFAULT_FROM = "Taylo <notifications@mailer.taylo.shop>";

export async function sendEmail(to: string, msg: { subject: string; html: string }, idempotencyKey?: string) {
  const resendKey = process.env["RESEND_API_KEY"];
  if (!resendKey) throw new Error("Email is not configured");
  const from = process.env["RESEND_FROM"] || DEFAULT_FROM;
  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({ from, to: [to], subject: msg.subject, html: msg.html }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Resend send failed [${res.status}]: ${body}`);
    throw new Error(`Email send failed [${res.status}]`);
  }
  return true;
}
