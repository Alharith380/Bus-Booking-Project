import { test } from 'node:test';
import assert from 'node:assert/strict';

import { generateSeats, totalSeatsFor } from '../common/seat-layout/generator';

test('generateSeats: 2+2 pattern produces 4 seats per row', () => {
  const seats = generateSeats('2+2', 3, 0);
  assert.equal(seats.length, 12);
  assert.equal(totalSeatsFor('2+2', 3, 0), 12);
});

test('generateSeats: lastRowExtraSeats adds extra seats only on last row', () => {
  const seats = generateSeats('2+2', 2, 1);
  const lastRow = seats.filter((seat) => seat.rowNumber === 2);
  const firstRow = seats.filter((seat) => seat.rowNumber === 1);
  assert.equal(firstRow.length, 4);
  assert.equal(lastRow.length, 5);
  assert.equal(seats.length, 9);
});

test('generateSeats: seat numbers are row + column letter', () => {
  const seats = generateSeats('1+1', 2, 0);
  assert.deepEqual(
    seats.map((seat) => seat.seatNumber),
    ['1A', '1B', '2A', '2B'],
  );
});

test('generateSeats: rejects invalid inputs', () => {
  assert.throws(() => generateSeats('2+2', 0, 0));
  assert.throws(() => generateSeats('2+2', 2, -1));
  assert.throws(() => generateSeats('2+2', 2, 5));
  assert.throws(() => generateSeats('nope' as any, 2, 0));
});

test('generateSeats: all generated seats are active by default', () => {
  const seats = generateSeats('2+1', 4, 0);
  assert.ok(seats.every((seat) => seat.isActive));
});