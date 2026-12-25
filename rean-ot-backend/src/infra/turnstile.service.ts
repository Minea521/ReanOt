import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Cloudflare Turnstile ("not a robot" check). The frontend widget produces a one-time token;
 * the backend confirms it with Cloudflare before doing anything costly (sending email, creating accounts).
 * Disabled (with a startup warning) until TURNSTILE_SECRET_KEY is set.
 */
@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);
  private readonly secret?: string;

  constructor(config: ConfigService) {
    this.secret = config.get<string>('TURNSTILE_SECRET_KEY')?.trim() || undefined;
    if (!this.secret) {
      this.logger.warn('Turnstile disabled: set TURNSTILE_SECRET_KEY to require the "not a robot" check.');
    }
  }

  /** Throws 403 unless the token is valid. No-op while Turnstile is disabled. */
  async assertHuman(token: string | undefined, remoteIp?: string) {
    if (!this.secret) return;
    if (!token) throw new ForbiddenException('Please complete the "I am not a robot" check.');

    let ok = false;
    try {
      const body = new URLSearchParams({ secret: this.secret, response: token });
      if (remoteIp) body.set('remoteip', remoteIp);
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(10_000),
      });
      const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
      ok = data.success === true;
      if (!ok) this.logger.warn(`Turnstile rejected a token: ${(data['error-codes'] ?? []).join(', ') || 'no reason'}`);
    } catch (err) {
      // Fail closed: if Cloudflare can't be reached we don't know it's a human.
      this.logger.error(`Turnstile verification failed: ${err instanceof Error ? err.message : err}`);
    }
    if (!ok) throw new ForbiddenException('The "I am not a robot" check failed or expired. Please try again.');
  }
}
