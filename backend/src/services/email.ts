import { Resend } from "resend";
import { config } from "../config";

const resend = new Resend(config.email.resendApiKey);

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  const provider = config.email.provider;

  if (provider === "Resend") {
    await resend.emails.send({
      from: config.email.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
  } else {
    // SMTP 预留接口
    throw new Error(`Email provider "${provider}" not supported yet`);
  }
}

export function buildVerificationEmail(code: string): string {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>Verify Your Email</h2>
      <p>Your verification code is:</p>
      <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 20px; background: #f4f4f4; border-radius: 8px;">
        ${code}
      </div>
      <p style="color: #666; font-size: 14px;">This code expires in 10 minutes.</p>
    </div>
  `;
}
