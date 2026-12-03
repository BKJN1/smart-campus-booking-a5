// IMPROVED SUITE: expected values derived from AC1-AC6 and the reviewed case table, not from the code.
import { describe, test, expect } from 'vitest';
import { checkAvailability, type Booking } from './booking';

// Fresh fixture for every call. Default: now = 540 (09:00), room not blocked, one booking 600-660 "Intro CS".
type Input = { start: number; end: number; now: number; blocked: boolean; bookings: Booking[] };
const make = (over: Partial<Input> & Pick<Input, 'start' | 'end'>): Input => ({
  now: 540,
  blocked: false,
  bookings: [{ id: 'b1', start: 600, end: 660, label: 'Intro CS' }],
  ...over,
});
const run = (i: Input) => checkAvailability(i.start, i.end, i.now, i.blocked, i.bookings);

// [id, requirement, description, input, expected available, reason pattern for rejections]
type Case = [string, string, string, Input, boolean, RegExp | null];
const cases: Case[] = [
  ['T01', 'AC4', 'touching after: starts exactly when booking ends', make({ start: 660, end: 720 }), true, null],
  ['T02', 'AC1', 'starts at now: must start strictly after now', make({ start: 540, end: 570 }), false, /after the current time/],
  ['T03', 'AC1', 'zero duration is not a booking', make({ start: 720, end: 720 }), false, /earlier than end/],
  ['T04', 'AC1', 'reversed interval is invalid', make({ start: 750, end: 720 }), false, /earlier than end/],
  ['T05', 'AC1', 'ends after the end of the day (1440)', make({ start: 1380, end: 1441 }), false, /within 0–1440/],
  ['T06', 'AC2', 'exactly 120 minutes is allowed', make({ start: 720, end: 840 }), true, null],
  ['T07', 'AC2', '121 minutes exceeds the maximum', make({ start: 720, end: 841 }), false, /120 minutes/],
  ['T08', 'AC4', 'touching before: ends exactly when booking starts', make({ start: 570, end: 600 }), true, null],
  ['T09', 'AC4', 'partial overlap', make({ start: 630, end: 690 }), false, /Overlaps existing booking/],
  ['T10', 'AC4', 'candidate contains the existing booking', make({ start: 570, end: 690 }), false, /Overlaps existing booking/],
  ['T11', 'AC4', 'candidate inside the existing booking', make({ start: 615, end: 645 }), false, /Overlaps existing booking/],
  ['T12', 'AC4', 'identical interval', make({ start: 600, end: 660 }), false, /Overlaps existing booking/],
  ['T13', 'AC3', 'blocked room is rejected even without a conflict', make({ start: 660, end: 720, blocked: true }), false, /blocked/],
  ['T14', 'AC4', 'no existing bookings: nothing to overlap', make({ start: 630, end: 690, bookings: [] }), true, null],
  ['T15', 'AC1', 'own case: one minute after now is the smallest valid start', make({ start: 541, end: 571 }), true, null],
  ['T16', 'AC1/AC2', 'own case: ends exactly at 1440 and lasts exactly 120 minutes', make({ start: 1320, end: 1440 }), true, null],
  ['T18', 'AC1', 'own case: missing (NaN) current time must never give Available (Practice #06 cleanup 2)', make({ start: 660, end: 720, now: NaN }), false, /valid start, end, and current times/],
];

describe('checkAvailability decisions', () => {
  test.each(cases)('%s (%s) %s', (_id, _ac, _desc, input, expected, reason) => {
    const result = run(input);
    expect(result.available).toBe(expected);
    if (reason) expect(result.reason).toMatch(reason); // rejected for the right reason
  });
});

describe('AC5 data preservation', () => {
  test('T17 (AC5) existing bookings stay unchanged after repeated checks', () => {
    const input = make({ start: 660, end: 720 });
    const before = JSON.stringify(input.bookings);
    const frozen = Object.freeze(input.bookings.map((b) => Object.freeze({ ...b }))) as Booking[];
    expect(run({ ...input, bookings: frozen }).available).toBe(true);
    expect(run({ ...input, bookings: frozen }).available).toBe(true);
    expect(run({ ...input, start: 630, end: 690, bookings: frozen }).available).toBe(false);
    expect(JSON.stringify(input.bookings)).toBe(before);
    expect(input.bookings).toEqual([{ id: 'b1', start: 600, end: 660, label: 'Intro CS' }]);
  });
});

describe('AC5 regression for BUG-B (in-place sort)', () => {
  test('T19 (AC5) bookings given out of order are not reordered', () => {
    const bookings: Booking[] = [
      { id: 'b2', start: 780, end: 840, label: 'Maths' },
      { id: 'b1', start: 600, end: 660, label: 'Intro CS' },
    ];
    const before = JSON.parse(JSON.stringify(bookings));
    const result = checkAvailability(660, 720, 540, false, bookings);
    expect(result.available).toBe(true);
    expect(bookings).toEqual(before);
  });
});

describe('M1 regression: AC1 requires whole minutes (R-01/R-02)', () => {
  test('T20 (AC1) fractional start is rejected, not silently accepted', () => {
    const r = checkAvailability(660.5, 720, 540, false, []);
    expect(r.available).toBe(false);
    expect(r.reason).toMatch(/whole minutes/);
  });
  test('T21 (AC1) non-finite current time is rejected', () => {
    const r = checkAvailability(660, 720, Infinity, false, []);
    expect(r.available).toBe(false);
    expect(r.reason).toMatch(/whole minutes/);
  });
});

// Issue #2: regression tests for the duration feedback introduced in Issue #1.
// T07 above only matches /120 minutes/; these pin the full wording and the 0/120/121 boundaries.
describe('Issue #2: duration feedback (0 / 120 / 121 minutes)', () => {
  test('T22 (AC2) 121 minutes: rejected, reason names duration, limit, excess (singular) and the 120-minute end', () => {
    const r = run(make({ start: 660, end: 781 }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe(
      'Booking duration is 121 minutes; the maximum is 120 minutes. ' +
        'Shorten it by 1 minute (a 120-minute booking from this start ends at 13:00).',
    );
  });
  test('T23 (AC2) 140 minutes: plural excess, exact wording', () => {
    const r = run(make({ start: 660, end: 800 }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe(
      'Booking duration is 140 minutes; the maximum is 120 minutes. ' +
        'Shorten it by 20 minutes (a 120-minute booking from this start ends at 13:00).',
    );
  });
  test('T24 (AC2) 120 minutes is accepted with the normal success message', () => {
    const r = run(make({ start: 660, end: 780 }));
    expect(r.available).toBe(true);
    expect(r.reason).toBe('Room is available for the selected interval.');
  });
  test('T25 (AC1) 0 minutes keeps the existing start/end message', () => {
    const r = run(make({ start: 660, end: 660 }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe('Start time must be earlier than end time.');
  });
  test('T26 (AC2) the 120-minute end follows the start (not a fixed value)', () => {
    const r = run(make({ start: 700, end: 821, bookings: [] }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe(
      'Booking duration is 121 minutes; the maximum is 120 minutes. ' +
        'Shorten it by 1 minute (a 120-minute booking from this start ends at 13:40).',
    );
  });
  test('T27 (AC2/AC4) 121 minutes in a blocked room: duration message still comes first (precedence unchanged)', () => {
    const r = run(make({ start: 660, end: 781, blocked: true }));
    expect(r.available).toBe(false);
    expect(r.reason).toMatch(/^Booking duration is 121 minutes/);
  });
  test('T28 (AC2) the hint describes the duration rule only: 570-691 gets the duration message although 570-690 overlaps', () => {
    const long = run(make({ start: 570, end: 691 }));
    expect(long.available).toBe(false);
    expect(long.reason).toContain('a 120-minute booking from this start ends at 11:30');
    const shorter = run(make({ start: 570, end: 690 }));
    expect(shorter.available).toBe(false);
    expect(shorter.reason).toMatch(/Overlaps existing booking/);
  });
});

// Rule-order and boundary tests added in review follow-up. The blocked-room rule is checked before the
// overlap rule (AC3 and AC4 in this repo's AGENTS.md list), and a negative start must be rejected by
// the range check (AC1).
describe('Rule order and range boundaries', () => {
  test('T29 (rule order) blocked-room rule is checked before the overlap rule: a blocked room that also overlaps gets the blocked message', () => {
    const r = run(make({ start: 630, end: 690, blocked: true }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe('This room is currently blocked and cannot be booked.');
  });
  test('T30 (range) start of -1 is outside 0-1440 and is rejected with the range message', () => {
    const r = run(make({ start: -1, end: 30 }));
    expect(r.available).toBe(false);
    expect(r.reason).toBe('Times must be within 0–1440 (00:00–24:00).');
  });
});
