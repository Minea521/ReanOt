// Minimal types for the parts of the official NBC KHQR SDK (bakong-khqr, plain JS) we use.
declare module 'bakong-khqr' {
  export const khqrData: {
    currency: { usd: number };
  };

  export class IndividualInfo {
    constructor(
      bakongAccountID: string,
      merchantName: string,
      merchantCity: string,
      optional?: {
        currency?: number;
        amount?: number;
        billNumber?: string;
        expirationTimestamp?: number;
        accountInformation?: string;
        acquiringBank?: string;
        [key: string]: unknown;
      },
    );
  }

  export type KHQRResult = {
    status: { code: number; errorCode: number | null; message: string | null };
    data: { qr: string; md5: string } | null;
  };

  export class BakongKHQR {
    generateIndividual(info: IndividualInfo): KHQRResult;
    static verify(qr: string): { isValid: boolean };
  }
}
