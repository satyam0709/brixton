import crypto from "node:crypto";
import nodemailer from "nodemailer";
import {
  assertSafeAddressHeader,
  assertSafeHeaderValue,
} from "./mailTemplates.js";

function assertMailEnvelopeSafe(mail) {
  assertSafeAddressHeader(mail.from, "from");
  assertSafeAddressHeader(mail.to, "to");
  if (mail.replyTo) {
    assertSafeAddressHeader(mail.replyTo, "replyTo");
  }
  assertSafeHeaderValue(mail.subject, "subject");
}

export function createCaptureTransport({ maxMessages = 200 } = {}) {
  const messages = [];

  return {
    mode: "capture",
    async sendMail(mail) {
      assertMailEnvelopeSafe(mail);
      const providerMessageId = `capture_${crypto.randomUUID().replaceAll("-", "")}`;
      messages.push({
        from: mail.from,
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        providerMessageId,
        capturedAt: new Date().toISOString(),
      });
      if (messages.length > maxMessages) {
        messages.shift();
      }
      return { providerMessageId };
    },
    getCapturedMessages() {
      return [...messages];
    },
    clearCapturedMessages() {
      messages.length = 0;
    },
  };
}

export function createSmtpTransport(env) {
  if (env.nodeEnv === "test") {
    throw new Error("Real SMTP transport is forbidden in test environment");
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    ...(env.smtpUser
      ? {
          auth: {
            user: env.smtpUser,
            pass: env.smtpPass,
          },
        }
      : {}),
  });

  return {
    mode: "smtp",
    async sendMail(mail) {
      assertMailEnvelopeSafe(mail);
      const info = await transporter.sendMail({
        from: mail.from,
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      return {
        providerMessageId: info.messageId || `smtp_${crypto.randomUUID().replaceAll("-", "")}`,
      };
    },
    close() {
      transporter.close();
    },
  };
}

export function createMailTransport(env) {
  if (env.mailMode === "capture" || (env.nodeEnv === "test" && env.mailMode !== "smtp")) {
    return createCaptureTransport();
  }
  return createSmtpTransport(env);
}
