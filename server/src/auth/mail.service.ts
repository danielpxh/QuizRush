import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import type { AppConfig } from '../config/configuration.js';

@Injectable()
export class MailService {
  private readonly resend: Resend;
  private readonly from: string;
  private readonly appUrl: string;
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    this.resend = new Resend(config.get('resend', { infer: true }).apiKey);
    this.from = config.get('resend', { infer: true }).from;
    this.appUrl = config.get('appUrl', { infer: true });
  }

  async sendPasswordReset(email: string, rawToken: string): Promise<void> {
    const url = `${this.appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const html = `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
        <h1 style="font-size: 1.6rem; font-weight: 700; margin: 0 0 8px;">Reset your QuizRush password</h1>
        <p style="color: #666; margin: 0 0 24px;">
          We received a request to reset the password for your account.
          Click the button below — this link expires in <strong>1 hour</strong>.
        </p>
        <a href="${url}"
           style="display: inline-block; background: #6366f1; color: #fff; text-decoration: none;
                  padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 1rem;">
          Reset password
        </a>
        <p style="color: #999; font-size: 0.85rem; margin-top: 24px;">
          If you didn't request this, you can safely ignore this email.
          Your password won't change until you click the link above.
        </p>
      </div>
    `;

    try {
      await this.resend.emails.send({
        from: this.from,
        to: email,
        subject: 'Reset your QuizRush password',
        html,
      });
    } catch (err) {
      this.logger.error(`Failed to send password-reset email to ${email}`, err);
      // Don't rethrow — we tell the caller "if that email exists, we sent it"
      // regardless, to avoid user enumeration.
    }
  }
}
