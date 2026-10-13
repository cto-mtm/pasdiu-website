import { z } from "zod";
import type { Locale } from "./helpers/locale.js";

export interface FormConfig {
  schema: z.ZodObject<z.ZodRawShape>;
  notifyEmail: string;
  subject: string; // internal notification — English only
  confirmationSubject: Record<Locale, string>;
  requiredFields: string[];
  optionalFields: string[];
}

const formConfigs: Record<string, FormConfig> = {
  "contact": {
    schema: z.object({
      name: z.string().min(1),
      email: z.string().email(),
      company: z.string().optional(),
      teamSize: z.string().optional(),
      message: z.string().min(1),
    }),
    requiredFields: ["name", "email", "message"],
    optionalFields: ["company", "teamSize"],
    notifyEmail: "mercedes@mtmcya.com",
    subject: "New Pasdiu Contact Form Submission",
    confirmationSubject: {
      en: "We received your message — Pasdiu",
      es: "Recibimos tu mensaje — Pasdiu",
    },
  },
  // Add more form types here (e.g., "request-demo", "newsletter")
  // following the same shape.
};

export default formConfigs;
