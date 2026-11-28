import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generateOccurrences, matchesRecurrence } from '../modules/schedules/recurrence';

test('matchesRecurrence: DAILY always true', () => {
  assert.equal(matchesRecurrence(new Date('2026-01-05T00:00:00Z'), { type: 'DAILY' }), true);
});

test('matchesRecurrence: WEEKLY checks day of week', () => {
  const monday = new Date('2026-01-05T00:00:00Z'); // Monday
  assert.equal(matchesRecurrence(monday, { type: 'WEEKLY', daysOfWeek: [1] }), true);
  assert.equal(matchesRecurrence(monday, { type: 'WEEKLY', daysOfWeek: [2] }), false);
});

test('matchesRecurrence: MONTHLY checks day of month', () => {
  const fifteenth = new Date('2026-01-15T00:00:00Z');
  assert.equal(matchesRecurrence(fifteenth, { type: 'MONTHLY', daysOfMonth: [15] }), true);
  assert.equal(matchesRecurrence(fifteenth, { type: 'MONTHLY', daysOfMonth: [1] }), false);
});

test('generateOccurrences: DAILY within range', () => {
  const start = new Date('2026-01-01T00:00:00Z');
  const end = new Date('2026-01-03T00:00:00Z');
  const result = generateOccurrences({ type: 'DAILY' }, start, end);
  assert.equal(result.length, 3);
});

test('generateOccurrences: range intersection', () => {
  const start = new Date('2026-01-01T00:00:00Z');
  const end = new Date('2026-01-10T00:00:00Z');
  const from = new Date('2026-01-05T00:00:00Z');
  const to = new Date('2026-01-07T00:00:00Z');
  const result = generateOccurrences({ type: 'DAILY' }, start, end, from, to);
  assert.equal(result.length, 3);
  assert.equal(result[0].toISOString().slice(0, 10), '2026-01-05');
});

test('generateOccurrences: empty when no overlap', () => {
  const start = new Date('2026-01-01T00:00:00Z');
  const end = new Date('2026-01-03T00:00:00Z');
  const from = new Date('2026-02-01T00:00:00Z');
  const to = new Date('2026-02-03T00:00:00Z');
  const result = generateOccurrences({ type: 'DAILY' }, start, end, from, to);
  assert.equal(result.length, 0);
});