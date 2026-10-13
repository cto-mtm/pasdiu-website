import { GoogleAuth } from "google-auth-library";
import { logger } from "firebase-functions/v2";

// All email goes through mtmcya-mailer — see docs/mtmcya-mailer.md before changing anything here.
// MAILER_URL comes from the committed functions/.env; the emulator never sends real mail
// (it also bypasses reCAPTCHA, which the submitter confirmation relies on).
const MAILER_URL = process.env.FUNCTIONS_EMULATOR === "true" ? undefined : process.env.MAILER_URL;
const auth = new GoogleAuth();

export interface SendMailInput {
  to: string | string[]; // 1–10; never untrusted input (see docs rule 1)
  subject: string; // 1–200 chars
  text: string; // required plain-text version (≤ 256 KB)
  html?: string; // our own rendered template (≤ 256 KB), sent as-is
  kind: string; // /^[a-z0-9-]{1,40}$/
  idempotencyKey?: string; // ≤ 128 chars, derived from the business event
  from?: string; // defaults to no-reply@pasdiu.com (set by the mailer's senders doc)
  fromName?: string; // display name override, ≤ 64
  replyTo?: string; // replies to no-reply@ bounce — set this whenever someone should answer
  unsubscribeTopic?: string; // never on mail a person must receive
}

export type SendMailResult =
  | { ok: true; mailId: string; duplicate: boolean }
  | { ok: true; suppressed: true } // recipient unsubscribed from this topic; nothing sent
  | { ok: false; status: number; error: string };

/**
 * Queue an email. Never throws — email must not break the caller's flow.
 * Retries once on network errors / 5xx; safe because of idempotencyKey.
 * Logs only kind, status, mailId and error codes — never recipients, subjects or bodies.
 */
export async function sendMail(input: SendMailInput): Promise<SendMailResult> {
  if (!MAILER_URL) {
    logger.info("mail skipped (MAILER_URL unset)", { kind: input.kind });
    return { ok: false, status: 0, error: "mailer_not_configured" };
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const client = await auth.getIdTokenClient(MAILER_URL);
      const res = await client.request<{ mailId: string; duplicate?: boolean; suppressed?: boolean; error?: string }>({
        url: MAILER_URL,
        method: "POST",
        data: input,
        validateStatus: () => true, // handle every status below
      });

      if (res.status === 200 && res.data.suppressed) {
        return { ok: true, suppressed: true };
      }
      if (res.status === 202 || res.status === 200) {
        return { ok: true, mailId: res.data.mailId, duplicate: res.data.duplicate === true };
      }
      if (res.status >= 500 && attempt === 1) continue;

      // 403 from Cloud Run is an HTML page, not JSON — fall back to the status code.
      const error = (typeof res.data === "object" && res.data?.error) || `http_${res.status}`;
      logger.warn("mail rejected", { kind: input.kind, status: res.status, error });
      return { ok: false, status: res.status, error };
    } catch (err) {
      if (attempt === 1) continue;
      logger.warn("mail request failed", { kind: input.kind, error: (err as Error).message });
      return { ok: false, status: 0, error: "network_error" };
    }
  }
  return { ok: false, status: 0, error: "unreachable" };
}
