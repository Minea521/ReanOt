import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AlertService } from '../infra/alert.service';

export type BakongTransaction = {
  hash: string;
  fromAccountId: string;
  toAccountId: string;
  currency: string;
  amount: number;
};

export type CheckResult =
  | { kind: 'paid'; tx: BakongTransaction }
  | { kind: 'not_found' }
  | { kind: 'failed' }
  /** Daily request budget used up; nothing was sent. */
  | { kind: 'quota' }
  /** Token missing, expired or rejected. */
  | { kind: 'auth_error' }
  | { kind: 'error'; message: string };

/**
 * The only place that talks to the Bakong Open API.
 * Every call goes through the daily request budget (BAKONG_DAILY_LIMIT, default 100).
 *
 * Fake mode (PAYMENT_FAKE_MODE=true, refused when NODE_ENV=production) makes no network
 * calls: an order counts as paid only after the dev "simulate paid" endpoint marks it.
 */
@Injectable()
export class BakongClient {
  private readonly logger = new Logger(BakongClient.name);
  private readonly baseUrl: string;
  private readonly token?: string;
  readonly accountId?: string;
  /** For banks with a shared Bakong ID (e.g. khqr@aclb): your account number and bank name. */
  readonly accountInfo?: string;
  readonly acquiringBank?: string;
  readonly fake: boolean;
  private readonly dailyLimit: number;
  private readonly alertAt: number;
  /** Fake mode only: md5 -> transaction to report as paid. */
  private readonly fakePaid = new Map<string, BakongTransaction>();

  constructor(
    config: ConfigService,
    @InjectDataSource() private readonly db: DataSource,
    private readonly alerts: AlertService,
  ) {
    this.baseUrl = (config.get<string>('BAKONG_API_BASE_URL') || 'https://api-bakong.nbc.gov.kh').replace(/\/+$/, '');
    this.token = config.get<string>('BAKONG_API_TOKEN')?.trim() || undefined;
    this.dailyLimit = Number(config.get('BAKONG_DAILY_LIMIT') ?? 100);
    this.alertAt = Number(config.get('BAKONG_ALERT_AT') ?? 80);

    const wantsFake = config.get<string>('PAYMENT_FAKE_MODE') === 'true';
    const isProd = config.get<string>('NODE_ENV') === 'production';
    if (wantsFake && isProd) {
      this.logger.error('PAYMENT_FAKE_MODE is ignored because NODE_ENV=production');
    }
    this.fake = wantsFake && !isProd;
    this.accountId =
      config.get<string>('BAKONG_ACCOUNT_ID')?.trim() || (this.fake ? 'fake_account@devb' : undefined);
    this.accountInfo = config.get<string>('BAKONG_ACCOUNT_INFO')?.trim() || undefined;
    this.acquiringBank = config.get<string>('BAKONG_ACQUIRING_BANK')?.trim() || undefined;

    if (this.fake) {
      this.logger.warn('PAYMENT FAKE MODE IS ON: no real Bakong calls; payments are simulated.');
    } else if (!this.token || !this.accountId) {
      this.logger.warn('Bakong payments disabled: set BAKONG_API_TOKEN and BAKONG_ACCOUNT_ID in .env');
    }
  }

  /** Whether orders can be created (real credentials present, or fake mode). */
  get configured() {
    return this.fake || Boolean(this.token && this.accountId);
  }

  async checkByMd5(md5: string): Promise<CheckResult> {
    if (!this.configured) return { kind: 'auth_error' };
    if (!(await this.reserveCall())) return { kind: 'quota' };

    if (this.fake) {
      const tx = this.fakePaid.get(md5);
      return tx ? { kind: 'paid', tx } : { kind: 'not_found' };
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/v1/check_transaction_by_md5`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ md5 }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (e) {
      return { kind: 'error', message: e instanceof Error ? e.message : 'network error' };
    }

    if (res.status === 401 || res.status === 403) {
      void this.alerts.send('error', `Bakong rejected the API token (HTTP ${res.status}). Renew it and update BAKONG_API_TOKEN.`);
      return { kind: 'auth_error' };
    }
    if (res.status === 429) {
      void this.alerts.send('warn', 'Bakong returned 429 Too Many Requests: daily limit reached on their side.');
      return { kind: 'quota' };
    }

    let body: any;
    try {
      body = await res.json();
    } catch {
      return { kind: 'error', message: `HTTP ${res.status}, non-JSON body` };
    }

    if (body?.responseCode === 0 && body.data) {
      const d = body.data;
      return {
        kind: 'paid',
        tx: {
          hash: String(d.hash ?? ''),
          fromAccountId: String(d.fromAccountId ?? ''),
          toAccountId: String(d.toAccountId ?? ''),
          currency: String(d.currency ?? ''),
          // The docs call it a string but the sample is a number; accept both.
          amount: Number(d.amount),
        },
      };
    }
    if (body?.errorCode === 1) return { kind: 'not_found' };
    if (body?.errorCode === 3) return { kind: 'failed' };
    if (body?.errorCode === 6) {
      void this.alerts.send('error', 'Bakong says the API token is unauthorized. Renew it and update BAKONG_API_TOKEN.');
      return { kind: 'auth_error' };
    }
    return { kind: 'error', message: `responseCode=${body?.responseCode} errorCode=${body?.errorCode} ${body?.responseMessage ?? ''}` };
  }

  /** Fake mode only: make the next check for this md5 report a matching payment. */
  simulatePaid(md5: string, amount: number, currency: string) {
    if (!this.fake) throw new Error('simulatePaid is only available in fake mode');
    this.fakePaid.set(md5, {
      hash: `fake${md5}`,
      fromAccountId: 'fake_payer@devb',
      toAccountId: this.accountId!,
      currency,
      amount,
    });
  }

  /** Calls used so far today (for the operator / tests). */
  async usageToday() {
    const rows = await this.db.query('SELECT count FROM bakong_api_usage WHERE day = $1', [this.dayKey()]);
    return { day: this.dayKey(), used: rows[0]?.count ?? 0, limit: this.dailyLimit };
  }

  /** Atomically counts one call against today's budget; false (and nothing counted) if it's used up. */
  private async reserveCall(): Promise<boolean> {
    const day = this.dayKey();
    const rows: { count: number }[] = await this.db.query(
      `INSERT INTO bakong_api_usage (day, count) VALUES ($1, 1)
       ON CONFLICT (day) DO UPDATE SET count = bakong_api_usage.count + 1
       WHERE bakong_api_usage.count < $2
       RETURNING count`,
      [day, this.dailyLimit],
    );
    const count = rows[0]?.count;
    if (count === undefined) return false; // already at the limit, row not updated
    if (count === this.alertAt) {
      void this.alerts.send('warn', `Bakong API usage reached ${count}/${this.dailyLimit} today (${day}).`);
    } else if (count === this.dailyLimit) {
      void this.alerts.send('error', `Bakong API daily limit reached (${count}/${this.dailyLimit}, ${day}). Pending payments will be checked after the reset.`);
    }
    return true;
  }

  /** Budget day in Cambodia time (Bakong's reset time isn't documented; this is our best guess). */
  private dayKey() {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());
    return this.fake ? `fake-${day}` : day;
  }
}
