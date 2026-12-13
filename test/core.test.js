import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  answer,
  finish,
  sessionStats,
  validate,
  record,
  tally,
  day,
  streak,
  due,
  clean,
  scopeOf,
  stats,
  combine,
} from "../src/index.js";
import { questions as bank } from "../demo/questions.js";
const now = Date.parse("2026-07-01T12:00:00Z"),
  DAY = 86400000;
const pack = (qs) =>
  validate({ schemaVersion: 1, bankId: "sample", questions: qs }, "sample");
test("validate the six original samples", () => {
  const v = pack(bank);
  assert.deepEqual(v.errors, []);
  assert.equal(v.rows.length, 6);
});
test("duplicate IDs and invalid choices are rejected", () => {
  assert.ok(pack([bank[0], bank[0]]).errors.length);
  assert.throws(() => start([bank[0], bank[0]]));
  const run = start(bank);
  for (const n of [-1, 4, 1.5, "2"]) assert.throws(() => answer(run, 1, n));
  assert.deepEqual(run.questions, {});
});
test("conflicting answers are flagged for human review", () => {
  const x = pack([bank[0], { ...bank[0], id: 101, key: 1 }]);
  assert.match(x.warnings.join(" "), /conflicting answer/);
  assert.equal(x.rows.length, 2);
});
test("question scope overrides lecture then original scope", () => {
  const q = { id: 1, topic: "A", irisScope: "pre" };
  assert.equal(scopeOf(q, "post", { lectureScopes: { A: "post" } }), "post");
  assert.equal(
    scopeOf(q, "post", {
      lectureScopes: { A: "post" },
      questionScopes: { 1: "pre" },
    }),
    "pre",
  );
});
test("practice records immediately, locks the choice, and ignores blanks", () => {
  const a = start(bank);
  assert.equal(answer(a, 1, 2, now), true);
  assert.throws(() => answer(a, 1, 0, now));
  assert.equal(finish(a).score, 100);
  assert.equal(a.questions[1].attempts, 1);
  assert.throws(() => finish(a));
});
test("exam defers grading, accepts revisions and counts graded blanks", () => {
  const a = start(bank, { mode: "exam" });
  assert.equal(answer(a, 1, 0, now), undefined);
  answer(a, 1, 2, now);
  assert.deepEqual(a.questions, {});
  const summary = finish(a, now);
  assert.equal(summary.score, 20);
  assert.equal(summary.skipped, 5);
  assert.equal(a.questions[1].attempts, 1);
  assert.throws(() => answer(a, 2, 0));
});
test("ungraded items count toward activity, never accuracy", () => {
  const a = start([bank[4]]);
  assert.equal(answer(a, 5, 3, now), null);
  assert.equal(finish(a).score, null);
  assert.equal(tally(a, day(now))[day(now)], 1);
  assert.deepEqual(stats([a]), { solved: 1, graded: 0, correct: 0 });
});
test("JSON resume retains original edition even when options are reordered", () => {
  const q = structuredClone(bank[0]);
  const a = start([q], { revision: 38, mode: "exam" });
  answer(a, 1, 2, now);
  q.options.reverse();
  q.key = 1;
  const saved = JSON.parse(JSON.stringify(a));
  assert.throws(() => start([q], { previous: saved }));
  assert.equal(finish(saved, now).score, 100);
  const b = start([q], { revision: 39, previous: saved });
  assert.equal(b.questions[1].lastChoiceRevision, 38);
  assert.equal(answer(b, 1, 1, now), true);
  assert.equal(b.questions[1].lastChoiceRevision, 39);
  assert.equal(saved.questions[1].attempts, 1);
  assert.equal(b.questions[1].attempts, 2);
});
test("review intervals expand, then reset after a mistake", () => {
  let previous;
  for (const delay of [1, 3, 7, 14, 30, 30]) {
    const a = start(bank, { previous });
    answer(a, 1, 2, now);
    finish(a);
    assert.equal(a.questions[1].due, now + DAY * delay);
    previous = a;
  }
  const a = start(bank, { previous });
  answer(a, 1, 0, now);
  assert.deepEqual(
    due(bank, a, now).map((q) => q.id),
    [1],
  );
  assert.equal(a.questions[1].level, 0);
});
test("Cairo calendar observes both summer and winter midnight", () => {
  for (const date of ["2026-07-01T21:00:00Z", "2026-12-01T22:00:00Z"]) {
    const t = Date.parse(date);
    assert.equal(day(t) - day(t - 1), 1);
  }
});
test("backfilled days, streaks and same-day retries use distinct IDs", () => {
  const a = {};
  for (const offset of [0, 0, -1, -2]) record(a, 1, now + offset * DAY);
  record(a, 2, now);
  const t = tally(a, day(now));
  assert.equal(t[day(now)], 2);
  assert.deepEqual(streak(t, day(now)), { current: 3, best: 3 });
  assert.equal(streak(t, day(now) + 2).current, 0);
});
test("activity history is bounded to 366 days", () => {
  const a = {};
  record(a, 1, now - 366 * DAY);
  record(a, 1, now);
  assert.deepEqual(tally(a, day(now)), { [day(now)]: 1 });
  assert.deepEqual(clean({ 1: [day() + 1, "1"] }), {});
  assert.deepEqual(combine([]), {});
});
