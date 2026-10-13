import type { FormConfig } from "../models.js";
import type { Locale } from "../helpers/locale.js";
import { escapeHtml } from "../helpers/escapeHtml.js";

const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", es: "Spanish" };

/**
 * Internal notification email: a centered card listing every submitted field matching the website dark theme.
 * Stays in English (it goes to our team); the visitor's site language is listed so replies can match it.
 */
export function buildNotificationEmail(
  config: FormConfig,
  data: Record<string, unknown>,
  locale: Locale,
): { html: string; text: string } {
  const entries: [string, unknown][] = [...config.requiredFields, ...config.optionalFields]
    .filter((field) => data[field] !== undefined && data[field] !== "")
    .map((field) => [field, data[field]]);
  entries.push(["language", LANGUAGE_NAMES[locale]]);

  const text = `${config.subject}\n\n${entries
    .map(([label, value]) => `${label}:\n${String(value)}`)
    .join("\n\n")}`;

  const rows = entries
    .map(
      ([label, value], index, arr) => `
        <tr>
          <td style="padding:12px 16px;border-bottom:${index === arr.length - 1 ? "none" : "1px solid #262626"};font-weight:600;color:#22d3ee;font-size:12px;text-transform:uppercase;letter-spacing:1px;vertical-align:top;width:140px;font-family:'B612 Mono',ui-monospace,SFMono-Regular,Consolas,monospace;">${escapeHtml(label)}</td>
          <td style="padding:12px 16px;border-bottom:${index === arr.length - 1 ? "none" : "1px solid #262626"};color:#f5f5f5;font-size:14px;line-height:1.6;white-space:pre-wrap;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  const year = new Date().getFullYear();

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(config.subject)}</title>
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
                    <td align="right">
                      <span style="display:inline-block;background:rgba(34,211,238,0.1);color:#22d3ee;border:1px solid rgba(34,211,238,0.25);font-size:11px;font-weight:600;padding:4px 10px;border-radius:9999px;text-transform:uppercase;letter-spacing:1px;font-family:'B612 Mono',ui-monospace,SFMono-Regular,Consolas,monospace;">Notification</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 20px 0;font-size:18px;font-weight:600;color:#ffffff;line-height:1.4;">${escapeHtml(config.subject)}</h1>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#161616;border:1px solid #2a2a2a;border-radius:8px;overflow:hidden;">
                  ${rows}
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 32px;background:#161616;border-top:1px solid #2a2a2a;font-size:12px;color:#a3a3a3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.5;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="left" style="color:#a3a3a3;">
                      <strong>Pasdiu</strong> · Client-work logistics for media creators
                    </td>
                    <td align="right">
                      <a href="https://pasdiu.com" style="color:#22d3ee;text-decoration:none;font-weight:500;">pasdiu.com</a>
                    </td>
                  </tr>
                  <tr>
                    <td colspan="2" style="padding-top:8px;font-size:11px;color:#737373;">
                      © ${year} Pasdiu. All rights reserved.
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

  return { html, text };
}
