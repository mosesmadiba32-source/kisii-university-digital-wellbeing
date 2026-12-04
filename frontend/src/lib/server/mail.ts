// src/lib/server/mail.ts — sends "Stay Updated" emails to subscribers.
// Set SMTP_URL (for example smtps://user:password@smtp.example.ac.ke:465) and MAIL_FROM in .env.local.
// SMTP_URL=log prints the emails in the server window instead of sending them (for testing).
import "server-only";
import nodemailer from "nodemailer";

export const mailEnabled = () => !!process.env.SMTP_URL && !!process.env.MAIL_FROM;

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const url = process.env.SMTP_URL!;
  const transport = url === "log" ? nodemailer.createTransport({ jsonTransport: true }) : nodemailer.createTransport(url);
  const info = await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
  if (url === "log") console.log("[mail:log]", to, subject);
  void info;
}
