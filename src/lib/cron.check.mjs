// Self-check for cron.ts. Run: node src/lib/cron.check.mjs
import assert from "node:assert/strict";
import { nextRuns, toAws, toGitHubActions, toSpring } from "./cron.ts";

const iso = (dates) => dates.map((d) => d.toISOString().slice(0, 16));
// Wed, Jan 14, 2026, 10:07 UTC
const FROM = new Date(Date.UTC(2026, 0, 14, 10, 7, 30));

assert.deepEqual(iso(nextRuns("*/5 * * * *", 3, FROM, true)), [
  "2026-01-14T10:10",
  "2026-01-14T10:15",
  "2026-01-14T10:20",
]);
// Weekdays at 9: Thursday, Friday, then skips the weekend to Monday
assert.deepEqual(iso(nextRuns("0 9 * * 1-5", 3, FROM, true)), [
  "2026-01-15T09:00",
  "2026-01-16T09:00",
  "2026-01-19T09:00",
]);
// Names and 7 as Sunday
assert.deepEqual(iso(nextRuns("30 6 * * SUN", 1, FROM, true)), ["2026-01-18T06:30"]);
assert.deepEqual(iso(nextRuns("30 6 * * 7", 1, FROM, true)), ["2026-01-18T06:30"]);
assert.deepEqual(iso(nextRuns("0 0 1 JAN-MAR *", 2, FROM, true)), [
  "2026-02-01T00:00",
  "2026-03-01T00:00",
]);
// Last day of month, across February
assert.deepEqual(iso(nextRuns("0 0 L * *", 2, FROM, true)), [
  "2026-01-31T00:00",
  "2026-02-28T00:00",
]);
// Both day fields set: runs on the 15th OR on Mondays
assert.deepEqual(iso(nextRuns("0 12 15 * 1", 3, FROM, true)), [
  "2026-01-15T12:00",
  "2026-01-19T12:00",
  "2026-01-26T12:00",
]);
// Range with a step, and "start/step"
assert.deepEqual(iso(nextRuns("10-30/10 11 * * *", 3, FROM, true)), [
  "2026-01-14T11:10",
  "2026-01-14T11:20",
  "2026-01-14T11:30",
]);
assert.deepEqual(iso(nextRuns("45/5 10 * * *", 3, FROM, true)), [
  "2026-01-14T10:45",
  "2026-01-14T10:50",
  "2026-01-14T10:55",
]);
// Leap day: next Feb 29 is in 2028
assert.deepEqual(iso(nextRuns("0 0 29 2 *", 1, FROM, true)), ["2028-02-29T00:00"]);
// Never matches: stops instead of looping forever
assert.deepEqual(nextRuns("0 0 30 2 *", 1, FROM, true), []);

// EventBridge
assert.equal(toAws("*/5 * * * *").code, "cron(*/5 * * * ? *)");
assert.equal(toAws("0 0 L * *").code, "cron(0 0 L * ? *)");
assert.equal(toAws("0 9 * * 1-5").code, "cron(0 9 ? * 2-6 *)");
assert.equal(toAws("0 9 * * 0,6").code, "cron(0 9 ? * 1,7 *)");
assert.equal(toAws("0 9 * * 7").code, "cron(0 9 ? * 1 *)");
assert.equal(toAws("0 9 * * MON-FRI").code, "cron(0 9 ? * MON-FRI *)");
assert.equal(toAws("0 9 * * MON-FRI").note, undefined);
assert.ok(toAws("0 9 15 * 1").error);
assert.ok(toAws("0 9 * * */2").error);

assert.equal(toSpring("*/5 * * * *"), '@Scheduled(cron = "0 */5 * * * *")');

assert.equal(toGitHubActions("0 10 * * 0"), 'on:\n  schedule:\n    - cron: "0 10 * * 0"');
process.env.TZ = "Asia/Kolkata";
assert.deepEqual(iso(nextRuns("0 10 * * 0", 1, FROM, false)), ["2026-01-18T04:30"]);
assert.equal(
  toGitHubActions("0 10 * * 0", "Asia/Kolkata"),
  'on:\n  schedule:\n    - cron: "0 10 * * 0"\n      timezone: "Asia/Kolkata"',
);

console.log("cron.ts: all checks passed");
