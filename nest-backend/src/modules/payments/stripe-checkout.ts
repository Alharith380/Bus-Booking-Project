import type Stripe from 'stripe';

export function usdCentsForSyp(amountSyp: number, sypPerUsd: number): number {
  return Math.round((amountSyp / sypPerUsd) * 100);
}

export function isPaidCheckoutForBooking(
  session: Pick<
    Stripe.Checkout.Session,
    'id' | 'mode' | 'status' | 'payment_status' | 'currency' | 'amount_total' | 'metadata'
  >,
  expected: {
    sessionId: string;
    bookingId: string;
    bookingReference: string;
    amountSyp: number;
  },
): boolean {
  const metadata = session.metadata;
  const metadataAmountSyp = Number(metadata?.amountSyp);
  const metadataAmountUsdCents = Number(metadata?.amountUsdCents);
  const metadataRate = Number(metadata?.sypPerUsd);

  return (
    session.id === expected.sessionId &&
    session.mode === 'payment' &&
    session.status === 'complete' &&
    session.payment_status === 'paid' &&
    session.currency === 'usd' &&
    metadata?.bookingId === expected.bookingId &&
    metadata.bookingReference === expected.bookingReference &&
    metadataAmountSyp === expected.amountSyp &&
    Number.isSafeInteger(metadataAmountSyp) &&
    metadataAmountSyp > 0 &&
    Number.isSafeInteger(metadataAmountUsdCents) &&
    metadataAmountUsdCents >= 50 &&
    Number.isFinite(metadataRate) &&
    metadataRate > 0 &&
    session.amount_total === metadataAmountUsdCents &&
    usdCentsForSyp(metadataAmountSyp, metadataRate) === metadataAmountUsdCents
  );
}
