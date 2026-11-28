import { test } from 'node:test';
import assert from 'node:assert/strict';

import { signTicket, verifyTicket } from '../common/utils/ticket';

test('signTicket/verifyTicket: round trip', () => {
  const token = signTicket({ bookingId: 'abc', tripId: 'def', reference: 'BK-123' });
  const payload = verifyTicket(token);
  assert.equal(payload.bookingId, 'abc');
  assert.equal(payload.tripId, 'def');
  assert.equal(payload.reference, 'BK-123');
  assert.ok(typeof payload.iat === 'number');
});

test('verifyTicket: rejects tampered payload', () => {
  const token = signTicket({ bookingId: 'abc', tripId: 'def', reference: 'BK-123' });
  const [body] = token.split('.');
  const tampered = `${body}.AAAA`;
  assert.throws(() => verifyTicket(tampered));
});

test('verifyTicket: rejects malformed token', () => {
  assert.throws(() => verifyTicket('not-a-token'));
});