import { test } from 'node:test';
import assert from 'node:assert/strict';

import { computeRefund } from '../modules/bookings/refund-policy';

test('computeRefund: 100% when more than 24h before departure', () => {
  const departure = new Date('2026-02-01T10:00:00Z');
  const now = new Date('2026-01-30T09:00:00Z');
  const result = computeRefund(departure, 1000, now);
  assert.equal(result.allowed, true);
  assert.equal(result.refundPercent, 100);
  assert.equal(result.refundAmount, 1000);
});

test('computeRefund: 50% when 6-24h before departure', () => {
  const departure = new Date('2026-02-01T10:00:00Z');
  const now = new Date('2026-02-01T02:00:00Z');
  const result = computeRefund(departure, 1000, now);
  assert.equal(result.allowed, true);
  assert.equal(result.refundPercent, 50);
  assert.equal(result.refundAmount, 500);
});

test('computeRefund: 0% when less than 6h before departure', () => {
  const departure = new Date('2026-02-01T10:00:00Z');
  const now = new Date('2026-02-01T08:00:00Z');
  const result = computeRefund(departure, 1000, now);
  assert.equal(result.allowed, true);
  assert.equal(result.refundPercent, 0);
  assert.equal(result.refundAmount, 0);
});

test('computeRefund: not allowed after departure', () => {
  const departure = new Date('2026-02-01T10:00:00Z');
  const now = new Date('2026-02-01T11:00:00Z');
  const result = computeRefund(departure, 1000, now);
  assert.equal(result.allowed, false);
  assert.equal(result.refundPercent, 0);
  assert.equal(result.refundAmount, 0);
});

test('computeRefund: rounds refund amount', () => {
  const departure = new Date('2026-02-01T10:00:00Z');
  const now = new Date('2026-01-30T09:00:00Z');
  const result = computeRefund(departure, 1001, now);
  assert.equal(result.refundAmount, 1001);
});