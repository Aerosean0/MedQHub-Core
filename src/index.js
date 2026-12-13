import { recordAnswer, sessionStats } from "./scoring.js";
export * from "./activity.js";
export { validate, scopeOf, norm, recent } from "./validation.js";
export { sessionStats } from "./scoring.js";

/** The caller owns persistence. IDs stay stable as a question's options change. */
export function start(
  items,
  { mode = "practice", revision = 1, previous } = {},
) {
  if (
    !["practice", "exam"].includes(mode) ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  )
    throw new Error("Invalid session settings");
  if (!Array.isArray(items) || !items.length || items.length > 100)
    throw new RangeError("Select 1–100 questions");
  if (previous?.session && !previous.session.done)
    throw new Error("Finish the open session before starting another one");
  const ids = new Set();
  const snapshots = items.map((q) => {
    if (!Number.isSafeInteger(q.id) || q.id < 1 || ids.has(q.id))
      throw new Error("Each question needs a unique positive integer ID");
    ids.add(q.id);
    if (
      typeof q.text !== "string" ||
      !q.text.trim() ||
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      q.options.length > 6 ||
      q.options.some((x) => typeof x !== "string" || !x.trim()) ||
      new Set(q.options).size !== q.options.length
    )
      throw new Error("Invalid text or options");
    if (
      !["yellow", "green"].includes(q.confidence) ||
      !Number.isInteger(q.key) ||
      q.key < 0 ||
      q.key >= q.options.length
    )
      throw new Error("Invalid confidence or answer key");
    return {
      id: q.id,
      text: q.text,
      options: [...q.options],
      key: q.key,
      confidence: q.confidence,
      explanation: String(q.explanation ?? ""),
    };
  });
  return {
    questions: structuredClone(previous?.questions ?? {}),
    activity: structuredClone(previous?.activity ?? {}),
    session: {
      mode,
      revision,
      items: snapshots,
      ids: [...ids],
      choices: {},
      revealed: {},
      done: false,
    },
  };
}
function active(state, now) {
  if (state.session.done) throw new Error("Session already submitted");
  if (!Number.isSafeInteger(now) || !Number.isFinite(new Date(now).valueOf()))
    throw new TypeError("Invalid timestamp");
  return state.session;
}
export function answer(state, id, choice, now = Date.now()) {
  const s = active(state, now);
  const q = s.items.find((x) => x.id === id);
  if (
    !q ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    choice >= q.options.length
  )
    throw new RangeError("Unknown question or invalid choice");
  if (s.revealed[id]) throw new Error("Practice answer already recorded");
  s.choices[id] = choice;
  if (s.mode === "exam") return;
  recordAnswer(state, q, choice, now);
  s.revealed[id] = true;
  return state.questions[id].lastCorrect;
}
export function finish(state, now = Date.now()) {
  const s = active(state, now);
  if (s.mode === "exam")
    for (const q of s.items) {
      if (s.choices[q.id] !== undefined)
        recordAnswer(state, q, s.choices[q.id], now);
    }
  s.done = true;
  return sessionStats(s);
}
export function due(items, progress, now = Date.now()) {
  return items.filter(
    (q) => q.confidence === "yellow" && progress.questions[q.id]?.due <= now,
  );
}
