import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class ResendInfraService {
  private readonly logger = new Logger(ResendInfraService.name);
  private readonly resend: Resend | null = null;
  private readonly fromEmail: string | null = null;
  private readonly isConfigured: boolean = false;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    const fromEmail = this.config.get<string>('RESEND_FROM_EMAIL');

    if (apiKey && fromEmail) {
      this.resend = new Resend(apiKey);
      this.fromEmail = fromEmail;
      this.isConfigured = true;
    } else {
      this.logger.warn('RESEND_API_KEY or RESEND_FROM_EMAIL not found in .env. Falling back to console logging for codes.');
    }
  }

  async sendVerificationCode(email: string, code: string) {
    if (!this.isConfigured || !this.resend || !this.fromEmail) {
      this.logger.log(`[DEV MODE] Verification code for ${email}: ${code}`);
      return;
    }

    try {
      const data = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Verify your email - Rean-ot',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #2563eb; text-align: center;">Welcome to Rean-ot!</h2>
            <p style="color: #374151; font-size: 16px;">Thanks for signing up. Please use the following code to verify your email address:</p>
            <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; padding: 24px; background: #f9fafb; text-align: center; border-radius: 8px; color: #111827; margin: 24px 0;">
              ${code}
            </div>
            <p style="color: #6b7280; font-size: 14px; text-align: center;">This code will expire in 10 minutes.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="color: #9ca3af; font-size: 12px; text-align: center;">If you didn't create an account, you can safely ignore this email.</p>
          </div>
        `,
      });

      if (data.error) {
        this.logger.error(`Resend API Error: ${data.error.message} (${data.error.name})`);
      } else {
        this.logger.log(`Verification email sent to ${email}. ID: ${data.data?.id}`);
      }
    } catch (error) {
      this.logger.error(`Unexpected failure sending verification email to ${email}: ${error}`);
    }
  }

  async sendResetCode(email: string, code: string) {
    if (!this.isConfigured || !this.resend || !this.fromEmail) {
      this.logger.log(`[DEV MODE] Password reset code for ${email}: ${code}`);
      return;
    }

    try {
      const data = await this.resend.emails.send({
        from: this.fromEmail,
        to: email,
        subject: 'Reset your password - Rean-ot',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #2563eb; text-align: center;">Password Reset Request</h2>
            <p style="color: #374151; font-size: 16px;">We received a request to reset your password. Use the code below to proceed:</p>
            <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; padding: 24px; background: #f9fafb; text-align: center; border-radius: 8px; color: #111827; margin: 24px 0;">
              ${code}
            </div>
            <p style="color: #6b7280; font-size: 14px; text-align: center;">This code will expire in 10 minutes.</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="color: #ef4444; font-size: 12px; text-align: center; font-weight: bold;">If you didn't request a password reset, please secure your account immediately.</p>
          </div>
        `,
      });

      if (data.error) {
        this.logger.error(`Resend API Error (Reset): ${data.error.message} (${data.error.name})`);
      } else {
        this.logger.log(`Reset email sent to ${email}. ID: ${data.data?.id}`);
      }
    } catch (error) {
      this.logger.error(`Unexpected failure sending reset email to ${email}: ${error}`);
    }
  }

  /** Receipt to the student after a confirmed course purchase. */
  async sendPurchaseReceipt(
    to: string,
    p: { buyerName: string; courseTitle: string; teacherName: string; amount: number; billNumber: string; paidAt: Date; courseUrl?: string },
  ) {
    const rows = [
      ['Course', p.courseTitle],
      ['Teacher', p.teacherName],
      ['Amount paid', `$${p.amount.toFixed(2)}`],
      ['Reference', p.billNumber],
      ['Date', formatPhnomPenh(p.paidAt)],
    ];
    await this.send(
      to,
      `Payment confirmed: ${p.courseTitle} - Rean-ot`,
      emailLayout(
        'Payment confirmed',
        `<p style="color:#374151;font-size:16px;">Hi ${esc(p.buyerName)}, thanks for your purchase! You now have full access to your course.</p>
         ${detailsTable(rows)}
         ${p.courseUrl ? button('Start learning', p.courseUrl) : ''}
         <p style="color:#6b7280;font-size:13px;">Keep this email as your receipt. If you have a problem with this purchase, contact us through the Help Center with the reference number above.</p>`,
      ),
      'purchase receipt',
    );
  }

  /** Tells the teacher one of their courses was sold. */
  async sendSaleNotification(
    to: string,
    p: { teacherName: string; buyerName: string; courseTitle: string; amount: number; teacherAmount: number; sharePct: number; billNumber: string; paidAt: Date; earningsUrl?: string },
  ) {
    const rows = [
      ['Course', p.courseTitle],
      ['Student', p.buyerName],
      ['Price', `$${p.amount.toFixed(2)}`],
      [`Your share (${p.sharePct}%)`, `$${p.teacherAmount.toFixed(2)}`],
      ['Reference', p.billNumber],
      ['Date', formatPhnomPenh(p.paidAt)],
    ];
    await this.send(
      to,
      `You made a sale: ${p.courseTitle} - Rean-ot`,
      emailLayout(
        'You made a sale! 🎉',
        `<p style="color:#374151;font-size:16px;">Hi ${esc(p.teacherName)}, a student just bought your course.</p>
         ${detailsTable(rows)}
         ${p.earningsUrl ? button('View earnings', p.earningsUrl) : ''}`,
      ),
      'sale notification',
    );
  }

  /** Sends one email; logs instead when Resend isn't configured. Never throws. */
  private async send(to: string, subject: string, html: string, label: string) {
    if (!this.isConfigured || !this.resend || !this.fromEmail) {
      this.logger.log(`[DEV MODE] Would send ${label} to ${to}: "${subject}"`);
      return;
    }
    try {
      const data = await this.resend.emails.send({ from: this.fromEmail, to, subject, html });
      if (data.error) {
        this.logger.error(`Resend API Error (${label}): ${data.error.message} (${data.error.name})`);
      } else {
        this.logger.log(`Sent ${label} to ${to}. ID: ${data.data?.id}`);
      }
    } catch (error) {
      this.logger.error(`Unexpected failure sending ${label} to ${to}: ${error}`);
    }
  }
}

/** Escapes user-provided text (names, course titles) for HTML emails. */
function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatPhnomPenh(d: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function emailLayout(title: string, body: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="color: #2563eb; text-align: center;">${esc(title)}</h2>
      ${body}
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="color: #9ca3af; font-size: 12px; text-align: center;">Rean-ot · Learn from Cambodia's teachers</p>
    </div>`;
}

function detailsTable(rows: string[][]) {
  return `<table style="width:100%;border-collapse:collapse;margin:20px 0;background:#f9fafb;border-radius:8px;">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 16px;color:#6b7280;font-size:14px;">${esc(k!)}</td><td style="padding:10px 16px;color:#111827;font-size:14px;font-weight:bold;text-align:right;">${esc(v!)}</td></tr>`,
    )
    .join('')}</table>`;
}

function button(label: string, url: string) {
  return `<div style="text-align:center;margin:24px 0;"><a href="${esc(url)}" style="background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;">${esc(label)}</a></div>`;
}
