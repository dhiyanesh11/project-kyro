import nodemailer from 'nodemailer';
import type { FastifyBaseLogger } from 'fastify';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * essential: someone is waiting for a code to get into an account they already have.
 * signup:    a code for a new account; stops first, so existing crew are never locked out.
 * notice:    nice to have; skipped when the day's allowance runs low.
 */
export type MailPriority = 'essential' | 'signup' | 'notice';

export interface Mailer {
  send(msg: MailMessage, priority?: MailPriority): Promise<void>;
  /** False when a message of this kind could not be sent today. */
  canSend?(priority: MailPriority): boolean;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user?: string | undefined;
  pass?: string | undefined;
  from: string;
  /** Messages this account may send per day (0 = no cap). */
  dailyLimit?: number;
}

export class SmtpMailer implements Mailer {
  private readonly transport;
  constructor(private readonly cfg: SmtpConfig) {
    this.transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      requireTLS: cfg.port === 587,
      auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
      pool: true,
      maxConnections: 2,
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 15_000,
    });
  }
  async send(msg: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.cfg.from, ...msg });
  }
}

/** Development only: prints the message (including the code) to the API log. */
export class ConsoleMailer implements Mailer {
  constructor(private readonly log: FastifyBaseLogger) {}
  async send(msg: MailMessage): Promise<void> {
    this.log.info({ to: msg.to, subject: msg.subject }, `\n────── DEV MAIL ──────\n${msg.text}\n──────────────────────`);
  }
}

/** Test double that records messages. */
export class MemoryMailer implements Mailer {
  readonly sent: MailMessage[] = [];
  async send(msg: MailMessage): Promise<void> {
    this.sent.push(msg);
  }
  lastCode(): string | undefined {
    return this.sent.at(-1)?.text.match(/\b(\d{6})\b/)?.[1];
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Plain, light layout: survives dark mode, Outlook and image blocking. */
function layout(title: string, body: string): string {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#e9edf2;font-family:Verdana,Geneva,sans-serif;color:#142033">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff">
<tr><td style="height:6px;background:#f2b632;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:26px 28px 30px">
<div style="font-weight:700;font-size:15px">ARK-100K</div>
<h1 style="font-size:21px;line-height:1.3;margin:18px 0 14px">${esc(title)}</h1>${body}
<p style="font-size:12px;line-height:1.6;color:#56637a;margin:26px 0 0">If this wasn’t you, ignore this email. We never ask for this code by phone or message.</p>
</td></tr></table></td></tr></table></body></html>`;
}

export const Templates = {
  otp(code: string, reason: string, minutes: number, context?: string): Omit<MailMessage, 'to'> {
    const lines = [`${reason}`, '', `Your code: ${code}`, `It expires in ${minutes} minutes.`, context ?? ''];
    return {
      subject: `${code} is your ARK-100K code`,
      text: lines.filter(Boolean).join('\n'),
      html: layout(
        'Your boarding code',
        `<p style="margin:0 0 16px">${esc(reason)}</p>
<div style="font-size:34px;font-weight:700;letter-spacing:8px;background:#f3f5f8;padding:16px;text-align:center">${code}</div>
<p style="font-size:13px;color:#56637a">Expires in ${minutes} minutes.${context ? `<br>${esc(context)}` : ''}</p>`,
      ),
    };
  },
  notice(title: string, message: string): Omit<MailMessage, 'to'> {
    return { subject: `ARK-100K: ${title}`, text: message, html: layout(title, `<p>${esc(message)}</p>`) };
  },
};
