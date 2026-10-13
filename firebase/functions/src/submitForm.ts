import { randomUUID } from "node:crypto";
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions/v2";
import { ZodError } from "zod";
import formConfigs from "./models.js";
import { sendMail } from "./helpers/mailer.js";
import { verifyRecaptcha } from "./helpers/recaptcha.js";
import { toLocale } from "./helpers/locale.js";
import { buildNotificationEmail } from "./templates/notificationEmail.js";
import { buildConfirmationEmail } from "./templates/confirmationEmail.js";

const RECAPTCHA_SECRET_KEY = defineSecret("RECAPTCHA_SECRET_KEY");

const ALLOWED_ORIGINS = [
  "https://pasdiu.com",
  "https://www.pasdiu.com",
  "https://pasdiu-website.web.app",
  "https://pasdiu-website.firebaseapp.com",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

export const submitForm = onRequest(
  {
    cors: ALLOWED_ORIGINS,
    region: "us-central1",
    maxInstances: 10,
    secrets: [RECAPTCHA_SECRET_KEY],
  },
  async (req, res) => {
    try {
      if (req.method !== "POST") {
        res.status(405).json({ success: false, error: "Method not allowed" });
        return;
      }

      const { formType, data, recaptchaToken, locale: rawLocale } = (req.body ?? {}) as {
        formType?: string;
        data?: Record<string, unknown>;
        recaptchaToken?: string;
        locale?: unknown;
      };
      const locale = toLocale(rawLocale);

      const config = formType ? formConfigs[formType] : undefined;
      if (!formType || !config) {
        res.status(400).json({
          success: false,
          error: `Unknown formType "${formType ?? ""}". Valid types: ${Object.keys(formConfigs).join(", ")}`,
        });
        return;
      }

      let recaptchaSecret = "";
      try {
        recaptchaSecret = RECAPTCHA_SECRET_KEY.value();
      } catch (err) {
        logger.warn("RECAPTCHA_SECRET_KEY secret not available", { error: String(err) });
      }

      const recaptcha = await verifyRecaptcha(
        recaptchaToken,
        recaptchaSecret,
      );
      if (!recaptcha.success) {
        logger.warn("reCAPTCHA verification failed", { formType, error: recaptcha.error });
        res.status(403).json({ success: false, error: "reCAPTCHA verification failed" });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = config.schema.parse(data ?? {});
      } catch (err) {
        if (err instanceof ZodError) {
          res.status(400).json({ success: false, error: "Validation failed", details: err.flatten() });
          return;
        }
        throw err;
      }

      // No submission is stored, so each accepted request is its own business event.
      const submissionId = randomUUID();
      const name = typeof parsed.name === "string" ? parsed.name : "Unknown";
      const userEmail = typeof parsed.email === "string" && parsed.email ? parsed.email : undefined;

      // Notification: destination is hardcoded in formConfigs; the visitor only ever goes in replyTo.
      const notification = buildNotificationEmail(config, parsed, locale);
      const notified = await sendMail({
        to: config.notifyEmail,
        fromName: "Pasdiu",
        replyTo: userEmail,
        subject: `${config.subject} — ${name.replace(/[\r\n]/g, " ")}`.slice(0, 200),
        text: notification.text,
        html: notification.html,
        kind: formType,
        idempotencyKey: `${formType}-${submissionId}`,
      });

      // The notification IS the submission (nothing else records it), so a refusal has to
      // reach the visitor — otherwise their message is silently lost.
      if (!notified.ok && notified.error !== "mailer_not_configured") {
        logger.error("Notification email not accepted", { formType, status: notified.status, error: notified.error });
        res.status(502).json({ success: false, error: "We couldn't deliver your message. Please try again shortly." });
        return;
      }
      if (notified.ok && "mailId" in notified) {
        logger.info("Notification email queued", { formType, mailId: notified.mailId });
      }

      // Confirmation to the submitter: fixed content only (see the template), best-effort.
      if (userEmail) {
        const confirmation = buildConfirmationEmail(config, locale);
        const confirmed = await sendMail({
          to: userEmail,
          fromName: "Pasdiu",
          replyTo: config.notifyEmail,
          subject: confirmation.subject,
          text: confirmation.text,
          html: confirmation.html,
          kind: `${formType}-confirmation`,
          idempotencyKey: `${formType}-confirmation-${submissionId}`,
        });
        if (confirmed.ok && "mailId" in confirmed) {
          logger.info("Confirmation email queued", { formType, mailId: confirmed.mailId });
        }
      }

      res.status(200).json({ success: true });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      logger.error("Unhandled error processing submitForm request", {
        error: errMsg,
        stack: err instanceof Error ? err.stack : undefined,
      });
      res.status(500).json({ success: false, error: "Internal server error", details: errMsg });
    }
  },
);
