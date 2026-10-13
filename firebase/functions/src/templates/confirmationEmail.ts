import type { FormConfig } from "../models.js";
import type { Locale } from "../helpers/locale.js";
import { escapeHtml } from "../helpers/escapeHtml.js";

const STRINGS: Record<Locale, {
  greeting: string;
  body: string;
  signature: string;
  tagline: string;
  rights: string;
}> = {
  en: {
    greeting: "Hi there,",
    body: "Thanks for reaching out — we received your message and will get back to you shortly.",
    signature: "— The Pasdiu Team",
    tagline: "Client-work logistics for media creators",
    rights: "All rights reserved.",
  },
  es: {
    greeting: "¡Hola!",
    body: "Gracias por escribirnos. Recibimos tu mensaje y te responderemos en breve.",
    signature: "— El equipo de Pasdiu",
    tagline: "Logística de trabajo con clientes para creadores de medios",
    rights: "Todos los derechos reservados.",
  },
};

/**
 * User-facing confirmation email matching the website dark theme.
 *
 * Its content is deliberately FIXED — no name, message or any other submitted
 * field. It goes to an address the visitor typed, so anything interpolated here
 * would let anyone use us to deliver their text to any inbox
 * (docs/mtmcya-mailer.md, rule 1). `locale` only selects one of the fixed
 * translations above.
 */
export function buildConfirmationEmail(
  config: FormConfig,
  locale: Locale,
): { subject: string; html: string; text: string } {
  const s = STRINGS[locale];
  const subject = config.confirmationSubject[locale];
  const year = new Date().getFullYear();

  const text = `${s.greeting}

${s.body}

${s.signature}

Pasdiu · ${s.tagline}
https://pasdiu.com`;

  const html = `<!DOCTYPE html>
<html lang="${locale}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#121212;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#1e1e1e;border:1px solid #333333;border-top:3px solid #22d3ee;border-radius:12px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,0.6);">
            <!-- Header -->
            <tr>
              <td style="background:#161616;padding:24px 32px;border-bottom:1px solid #2a2a2a;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left">
                      <a href="https://pasdiu.com" style="text-decoration:none;">
                        <span style="font-family:'B612 Mono',ui-monospace,SFMono-Regular,Consolas,'Courier New',monospace;font-size:18px;font-weight:700;color:#ffffff;letter-spacing:1.5px;">PASDIU</span>
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:32px;color:#f5f5f5;font-size:14px;line-height:1.6;">
                <h1 style="margin:0 0 16px 0;font-size:18px;font-weight:600;color:#ffffff;line-height:1.4;">${escapeHtml(s.greeting)}</h1>
                <p style="margin:0 0 16px 0;color:#a3a3a3;">${escapeHtml(s.body)}</p>
                <div style="margin-top:28px;padding-top:20px;border-top:1px solid #262626;">
                  <p style="margin:0;color:#ffffff;font-weight:600;">${escapeHtml(s.signature)}</p>
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 32px;background:#161616;border-top:1px solid #2a2a2a;font-size:12px;color:#a3a3a3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.5;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" style="color:#a3a3a3;">
                      <strong>Pasdiu</strong> · ${escapeHtml(s.tagline)}
                    </td>
                    <td align="right">
                      <a href="https://pasdiu.com" style="color:#22d3ee;text-decoration:none;font-weight:500;">pasdiu.com</a>
                    </td>
                  </tr>
                  <tr>
                    <td colspan="2" style="padding-top:8px;font-size:11px;color:#737373;">
                      © ${year} Pasdiu. ${escapeHtml(s.rights)}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}
