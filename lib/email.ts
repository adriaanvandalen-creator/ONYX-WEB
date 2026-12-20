import "server-only";
import { render } from "@react-email/render";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReactElement } from "react";
import { env } from "./env";
import { getSettings } from "./settings";

interface Mail {
  to: string | null | undefined;
  subject: string;
  body: ReactElement;
  attachments?: { filename: string; content: Buffer }[];
}

export const emailTransport = () => (env.RESEND_API_KEY ? "resend" : env.SMTP_HOST ? "smtp" : "outbox");

/** Sends through Resend or SMTP. With neither configured, writes the email to storage/outbox to read locally. */
export async function sendEmail({ to, subject, body, attachments }: Mail): Promise<boolean> {
  if (!to) return false;
  const [html, text, settings] = await Promise.all([render(body), render(body, { plainText: true }), getSettings()]);
  const replyTo = settings.email.replyTo || undefined;
  const transport = emailTransport();
  if (transport === "resend") {
    const { Resend } = await import("resend");
    const { error } = await new Resend(env.RESEND_API_KEY).emails.send({ from: env.EMAIL_FROM, to, subject, html, text, replyTo, attachments });
    if (error) throw new Error(`Resend: ${error.message}`);
    return true;
  }
  if (transport === "smtp") {
    const nodemailer = await import("nodemailer");
    const t = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined });
    await t.sendMail({ from: env.EMAIL_FROM, to, subject, html, text, replyTo, attachments });
    return true;
  }
  if (env.NODE_ENV === "production") {
    console.warn("email not sent: no RESEND_API_KEY or SMTP_HOST");
    return false;
  }
  // Next to the uploads: storage/outbox. A fixed path here would make the build pack saved emails into the deployment.
  const dir = path.resolve(env.STORAGE_LOCAL_DIR, "..", "outbox");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${subject.replace(/[^\w]+/g, "-").slice(0, 60)}`;
  await writeFile(path.join(dir, `${name}.html`), html);
  for (const a of attachments ?? []) await writeFile(path.join(dir, `${name}-${a.filename}`), a.content);
  return true;
}
