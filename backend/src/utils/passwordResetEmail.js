import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export const emailConfigured = Boolean(
  env.SMTP_HOST
  && env.SMTP_PORT
  && env.SMTP_USER
  && env.SMTP_PASSWORD
  && env.SMTP_FROM
);

const transporter = emailConfigured
  ? nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
  : null;

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!transporter) throw new Error('SMTP email delivery is not configured');

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject: 'Reset your SkillSwap password',
    text: [
      `Hello ${name},`,
      '',
      'Use the link below to reset your SkillSwap password. This link expires in 15 minutes and can only be used once.',
      resetUrl,
      '',
      'If you did not request a password reset, you can ignore this email.',
    ].join('\n'),
  });
}
