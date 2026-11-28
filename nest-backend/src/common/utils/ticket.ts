import crypto from 'crypto';

import { env } from '../../config/env';
import { AppError } from '../errors/app-error';

export type TicketPayload = {
  bookingId: string;
  tripId: string;
  reference: string;
  iat: number;
};

function signature(body: string): string {
  return crypto.createHmac('sha256', env.TICKET_SECRET).update(body).digest('base64url');
}

/** يوقّع حمولة التذكرة في الخادم فقط؛ الواجهة تعرضها كما هي */
export function signTicket(payload: Omit<TicketPayload, 'iat'>): string {
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  return `${body}.${signature(body)}`;
}

/** يتحقق من التوقيع ويعيد الحمولة، أو يرمي INVALID_TICKET */
export function verifyTicket(token: string): TicketPayload {
  const [body, provided] = String(token).split('.');
  if (!body || !provided) {
    throw new AppError('INVALID_TICKET', 'رمز التذكرة تالف');
  }

  const expected = signature(body);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new AppError('INVALID_TICKET', 'توقيع التذكرة غير صحيح');
  }

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TicketPayload;
    if (!payload.bookingId || !payload.tripId) {
      throw new Error('missing fields');
    }
    return payload;
  } catch {
    throw new AppError('INVALID_TICKET', 'محتوى التذكرة غير صالح');
  }
}
