/**
 * Renders the email templates to firebase/functions/preview/*.html
 * for visual review in a browser.
 *
 * Usage: npm run preview:emails   (builds first, then runs this)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const previewDir = join(__dirname, "..", "preview");

const { buildNotificationEmail } = await import("../lib/templates/notificationEmail.js");
const { buildConfirmationEmail } = await import("../lib/templates/confirmationEmail.js");
const modelsModule = await import("../lib/models.js");
const formConfigs = modelsModule.default?.default || modelsModule.default;

const config = formConfigs["contact"];
const sampleData = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  company: "Analytical Post",
  teamSize: "3-15",
  message: "We manage ~20 clients and are drowning in review links.\nDoes Pasdiu handle versioned approvals?",
};

mkdirSync(previewDir, { recursive: true });
const notification = buildNotificationEmail(config, sampleData, "es");
writeFileSync(join(previewDir, "notification.html"), notification.html);
writeFileSync(join(previewDir, "notification.txt"), notification.text);

for (const locale of ["en", "es"]) {
  const confirmation = buildConfirmationEmail(config, locale);
  writeFileSync(join(previewDir, `confirmation.${locale}.html`), confirmation.html);
  writeFileSync(join(previewDir, `confirmation.${locale}.txt`), confirmation.text);
}

console.log(`✓ Wrote preview/notification.{html,txt} and preview/confirmation.{en,es}.{html,txt}`);
