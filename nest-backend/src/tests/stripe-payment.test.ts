import assert from 'node:assert/strict';
import { test } from 'node:test';
import type Stripe from 'stripe';

import { isPaidCheckoutForBooking, usdCentsForSyp } from '../modules/payments/stripe-checkout';

const expected = {
  sessionId: 'cs_test_checkout',
  bookingId: 'booking-123',
  bookingReference: 'BK-123456',
  amountSyp: 45_000,
};

const paidSession: Pick<
  Stripe.Checkout.Session,
  'id' | 'mode' | 'status' | 'payment_status' | 'currency' | 'amount_total' | 'metadata'
> = {
  id: expected.sessionId,
  mode: 'payment',
  status: 'complete',
  payment_status: 'paid',
  currency: 'usd',
  amount_total: 315,
  metadata: {
    bookingId: expected.bookingId,
    bookingReference: expected.bookingReference,
    amountSyp: '45000',
    amountUsdCents: '315',
    sypPerUsd: '14300',
  },
};

test('converts Syrian pounds to USD cents using the configured exchange rate', () => {
  assert.equal(usdCentsForSyp(45_000, 14_300), 315);
  assert.equal(usdCentsForSyp(1_000, 14_300), 7);
});

test('accepts only a completed, paid Stripe session matching the booking and amount', () => {
  assert.equal(isPaidCheckoutForBooking(paidSession, expected), true);

  assert.equal(
    isPaidCheckoutForBooking({ ...paidSession, payment_status: 'unpaid' }, expected),
    false,
  );
  assert.equal(
    isPaidCheckoutForBooking({ ...paidSession, amount_total: 314 }, expected),
    false,
  );
  assert.equal(
    isPaidCheckoutForBooking(paidSession, { ...expected, bookingId: 'another-booking' }),
    false,
  );
  assert.equal(
    isPaidCheckoutForBooking(paidSession, { ...expected, sessionId: 'cs_test_another' }),
    false,
  );
});
