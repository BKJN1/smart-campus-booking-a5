// Practice 13 EVIDENCE-ONLY script (not product code; not covered by `npm run typecheck`, which includes only src/).
// Run from the repo root: npx vite-node docs/p13/tools/p13-matrix.ts   (needs git tag p13-baseline)
// Limitation: the sweep's scope filter re-states the rule order inline, so it must be updated if the rules change.
// Part 1: expected-vs-observed table for the cases required by the practice.
// Part 2: differential sweep - decisions of the current code vs the baseline tag must be identical;
//         only the reason text of over-120-minute requests may differ.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { checkAvailability, type Booking } from '../../../src/lib/booking';

const intro = (): Booking[] => [{ id: 'b1', start: 600, end: 660, label: 'Intro CS' }];
type Row = [string, number, number, boolean, boolean, string | null]; // name, start, end, blocked, expectedAvailable, reason substring
const rows: Row[] = [
  ['duration 0', 660, 660, false, false, 'Start time must be earlier than end time.'],
  ['duration 120 (boundary)', 660, 780, false, true, null],
  ['duration 121 (issue #1)', 660, 781, false, false, 'Booking duration is 121 minutes; the maximum is 120 minutes. Shorten it by 1 minute (a 120-minute booking from this start ends at 13:00).'],
  ['duration 140 (plural)', 660, 800, false, false, 'Shorten it by 20 minutes'],
  ['overlap, partial', 630, 690, false, false, 'Overlaps existing booking "Intro CS" (10:00–11:00).'],
  ['overlap, candidate inside booking', 615, 645, false, false, 'Overlaps existing booking'],
  ['blocked room, no conflict', 660, 720, true, false, 'This room is currently blocked and cannot be booked.'],
  ['adjacent after (starts at 11:00)', 660, 720, false, true, null],
  ['adjacent before (ends at 10:00)', 570, 600, false, true, null],
  ['121 min AND blocked (precedence, unchanged)', 660, 781, true, false, 'Booking duration is 121 minutes'],
  ['570-691: duration hint only (570-690 would overlap)', 570, 691, false, false, 'a 120-minute booking from this start ends at 11:30'],
];

let failed = 0;
console.log('| # | case | start-end | expected | observed | reason (observed) | result |');
rows.forEach(([name, s, e, blocked, expAvail, expReason], i) => {
  const r = checkAvailability(s, e, 555, blocked, intro());
  const reasonOk = expReason === null || r.reason.includes(expReason);
  const ok = r.available === expAvail && reasonOk;
  if (!ok) failed++;
  console.log(`| ${i + 1} | ${name} | ${s}-${e} | ${expAvail ? 'available' : 'unavailable'} | ${r.available ? 'available' : 'unavailable'} | ${r.reason} | ${ok ? 'PASS' : 'FAIL'} |`);
});

// existing bookings unchanged after a 121-minute request (and a 120-minute one)
const bookings = intro();
const before = JSON.stringify(bookings);
checkAvailability(660, 781, 555, false, bookings);
checkAvailability(660, 780, 555, false, bookings);
const unchanged = JSON.stringify(bookings) === before;
if (!unchanged) failed++;
console.log(`| 12 | bookings unchanged after 121- and 120-minute checks | - | unchanged | ${unchanged ? 'unchanged' : 'CHANGED'} | ${before} | ${unchanged ? 'PASS' : 'FAIL'} |`);

// ---- Part 2: differential sweep against the baseline tag ----
const dir = 'node_modules/.p13';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/old-booking.ts`, execSync('git show p13-baseline:src/lib/booking.ts', { encoding: 'utf8' }));
const old = (await import(pathToFileURL(`${process.cwd()}/${dir}/old-booking.ts`).href)) as typeof import('../../../src/lib/booking');

let total = 0, decisionDiffs = 0, reasonDiffs = 0, reasonDiffsOutsideScope = 0;
for (const now of [0, 555, 700]) {
  for (const blocked of [false, true]) {
    const pairs: Array<[number, number]> = [];
    for (let s = -10; s <= 1450; s += 5) {
      for (let e = -10; e <= 1450; e += 5) pairs.push([s, e]);
      for (const d of [119, 120, 121, 122, 123, 141]) pairs.push([s, s + d]); // durations the 5-minute grid never hits
    }
    for (const [s, e] of pairs) {
      total++;
      const a = old.checkAvailability(s, e, now, blocked, intro());
      const b = checkAvailability(s, e, now, blocked, intro());
      if (a.available !== b.available) decisionDiffs++;
      if (a.reason !== b.reason) {
        reasonDiffs++;
        // allowed only for requests that reach the duration rule and exceed 120 minutes
        const inScope = !a.available && a.reason === 'Booking duration cannot exceed 120 minutes.' && e - s > 120 && s > now && s >= 0 && e <= 1440;
        if (!inScope) reasonDiffsOutsideScope++;
      }
    }
  }
}
console.log(`\nDIFFERENTIAL SWEEP vs p13-baseline: ${total} (start,end,now,blocked) combinations`);
console.log(`decision differences (available flag): ${decisionDiffs}  <- must be 0`);
console.log(`reason-text differences: ${reasonDiffs}; outside the >120-minute duration rule: ${reasonDiffsOutsideScope}  <- must be 0`);
if (decisionDiffs !== 0 || reasonDiffsOutsideScope !== 0) failed++;
console.log(`\nOVERALL: ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'}`);
process.exit(failed === 0 ? 0 : 1);
