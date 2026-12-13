// MedQHub V39 scoring and interval rules, with state and time injected.
import { record } from "./activity.js";
function percent(a, b) {
  return b ? Math.round((a / b) * 100) : 0;
}
export function recordAnswer(state, q, choice, now) {
  const r = (state.questions[q.id] ??= {});
  r.attempts = (r.attempts || 0) + 1;
  r.lastChoice = choice;
  r.lastChoiceRevision = state.session.revision;
  r.lastAt = now;
  record(state, q.id, r.lastAt);
  r.lastCorrect = q.confidence === "yellow" ? choice === q.key : null;
  if (q.confidence === "yellow") {
    if (!r.lastCorrect) {
      r.level = 0;
      r.due = now;
    } else {
      const days = [1, 3, 7, 14, 30];
      r.level = r.guess ? 0 : Math.min(4, r.level || 0);
      r.due = now + days[r.level] * 86400000;
      if (!r.guess) r.level = Math.min(4, r.level + 1);
    }
  }
}
export function sessionStats(s) {
  const question = (id) => s.items.find((q) => q.id === id);
  let correct = 0,
    wrong = 0,
    unscored = 0,
    answered = 0,
    skipped = 0;
  const graded = s.ids.filter(
    (id) => question(id).confidence === "yellow",
  ).length;
  for (const id of s.ids) {
    const q = question(id),
      choice = s.choices[id],
      completed =
        choice !== undefined && (s.mode === "exam" ? s.done : !!s.revealed[id]);
    if (!completed) {
      skipped++;
      continue;
    }
    answered++;
    if (q.confidence !== "yellow") unscored++;
    else if (choice === q.key) correct++;
    else wrong++;
  }
  const denom = s.mode === "exam" ? graded : correct + wrong;
  return {
    correct,
    wrong,
    unscored,
    answered,
    skipped,
    graded,
    denom,
    score: denom ? percent(correct, denom) : null,
  };
}
