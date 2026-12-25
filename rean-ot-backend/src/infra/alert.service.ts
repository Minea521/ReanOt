import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type AlertLevel = 'info' | 'warn' | 'error';

export type AlertDetails = {
  /** Emoji shown before the headline in Telegram; defaults to one per level. */
  icon?: string;
  /** Label/value rows under the headline. `code` renders the value in monospace (ids, references). */
  fields?: { label: string; value: string; code?: boolean }[];
};

const DEFAULT_ICONS: Record<AlertLevel, string> = { info: 'ℹ️', warn: '⚠️', error: '🚨' };

/** Escapes text for Telegram's HTML parse mode (user input such as names and course titles). */
function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Operator alerts. Always written to the backend log; also sent to Telegram once
 * TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set in .env (dormant until then).
 * Never throws: a failed alert must not break the request that raised it.
 */
@Injectable()
export class AlertService {
  private readonly logger = new Logger('Alert');
  private readonly botToken?: string;
  private readonly chatId?: string;

  constructor(config: ConfigService) {
    this.botToken = config.get<string>('TELEGRAM_BOT_TOKEN')?.trim() || undefined;
    this.chatId = config.get<string>('TELEGRAM_CHAT_ID')?.trim() || undefined;
    if (!this.botToken || !this.chatId) {
      this.logger.log('Telegram alerts disabled (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not set); logging only.');
    }
  }

  /**
   * Logs the alert and, when configured, posts it to Telegram.
   * `message` is the headline; optional `details` add an icon and label/value rows.
   */
  async send(level: AlertLevel, message: string, details: AlertDetails = {}) {
    const fields = details.fields ?? [];
    const line = `[${level.toUpperCase()}] ${message}${fields.length ? ' | ' + fields.map((f) => `${f.label}: ${f.value}`).join('; ') : ''}`;
    if (level === 'error') this.logger.error(line);
    else if (level === 'warn') this.logger.warn(line);
    else this.logger.log(line);

    if (!this.botToken || !this.chatId) return;
    // One retry: network hiccups (slow DNS, timeouts) are the usual cause of failures here.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(`https://api.telegram.org/bot${this.botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: this.chatId,
            text: this.formatTelegram(level, message, details),
            parse_mode: 'HTML',
            link_preview_options: { is_disabled: true },
          }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) {
          // Don't log the URL: it contains the bot token. Telegram's own description is safe to log
          // (e.g. "Bad Request: chat not found"). HTTP errors (bad token/chat id) aren't retried.
          const body = (await res.json().catch(() => null)) as { description?: string } | null;
          this.logger.warn(`Telegram alert failed with HTTP ${res.status}: ${body?.description ?? 'no description'}`);
        }
        return;
      } catch (e) {
        // Only the error name/code: the message could include the request URL, which contains the bot token.
        const err = e as { name?: string; cause?: { code?: string; name?: string } };
        const reason = [err?.name, err?.cause?.code ?? err?.cause?.name].filter(Boolean).join(' / ') || 'unknown error';
        if (attempt === 2) {
          this.logger.warn(`Telegram alert could not be sent (${reason})`);
          return;
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  /** Telegram HTML message: icon + bold headline, one row per field, then a timestamp footer. */
  private formatTelegram(level: AlertLevel, message: string, details: AlertDetails) {
    const icon = details.icon ?? DEFAULT_ICONS[level];
    const rows = (details.fields ?? []).map(
      (f) => `<b>${escapeHtml(f.label)}:</b> ${f.code ? `<code>${escapeHtml(f.value)}</code>` : escapeHtml(f.value)}`,
    );
    const when = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
    return [`${icon} <b>${escapeHtml(message)}</b>`, ...(rows.length ? ['', ...rows] : []), '', `<i>Rean-ot · ${when}</i>`].join('\n');
  }
}
