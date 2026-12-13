// Adapted from MedQHub V5. Stable imported IDs can also be supplied by the caller.
const norm = (s) =>
  String(s || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/^[a-f][).]\s*/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const words = (s) => new Set(norm(s).split(" ").filter(Boolean));
const similarity = (a, b) => {
  const x = words(a),
    y = words(b);
  return (
    [...x].filter((w) => y.has(w)).length / (new Set([...x, ...y]).size || 1)
  );
};
const clean = (s) => (typeof s === "string" ? s.trim() : "");
const isText = (s, min, max) =>
  typeof s === "string" && s.trim().length >= min && s.length <= max;
const isId = (s) =>
  typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(s);
const bytes = (x) => new TextEncoder().encode(JSON.stringify(x)).length;
const recent = (q, now = Date.now()) =>
  Number.isFinite(q.irisPublishedAt) &&
  q.irisPublishedAt > 0 &&
  now >= q.irisPublishedAt &&
  now - q.irisPublishedAt < 14 * 86400000;
const scopeOf = (q, legacy, meta = {}) =>
  meta.questionScopes?.[String(q.id)] ||
  meta.lectureScopes?.[q.topic] ||
  q.irisScope ||
  (q.irisAdminAdded ? "unclassified" : legacy);
function validate(input, bankId, existing = []) {
  const errors = [],
    warnings = [],
    rows = [];
  const fail = (i, m) => errors.push(`Question ${i + 1}: ${m}`);
  if (
    !isId(bankId) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (k) => !["schemaVersion", "bankId", "questions"].includes(k),
    ) ||
    input.schemaVersion !== 1 ||
    input.bankId !== bankId ||
    !Array.isArray(input.questions) ||
    !input.questions.length ||
    input.questions.length > 100
  ) {
    return {
      errors: [
        "Use schemaVersion 1, the current bankId and 1–100 questions per pack.",
      ],
      warnings,
      rows,
    };
  }
  const seen = new Set(),
    ids = new Set(existing.map((q) => q.id)),
    stems = new Map(),
    lectures = new Map(),
    names = new Map();
  for (const q of existing) {
    const k = norm(q.text);
    if (!stems.has(k)) stems.set(k, []);
    stems.get(k).push(q);
    if (q.irisLectureId) {
      lectures.set(q.irisLectureId, q.topic);
      names.set(q.topic, q.irisLectureId);
    }
  }
  input.questions.forEach((q, i) => {
    if (!q || typeof q !== "object" || Array.isArray(q)) {
      fail(i, "Expected an object.");
      return;
    }
    const allowed = [
      "id",
      "lectureId",
      "topic",
      "subtopic",
      "scope",
      "text",
      "options",
      "key",
      "confidence",
      "explanation",
      "source",
      "examYear",
      "tags",
      "sourceReference",
      "exclude",
    ];
    if (Object.keys(q).some((k) => !allowed.includes(k)))
      fail(
        i,
        "Unknown fields (including images or practice-model metadata) are not supported in this release.",
      );
    if (q.exclude !== undefined && typeof q.exclude !== "boolean")
      fail(i, "exclude must be a boolean.");
    if (q.exclude === true) return;
    if (!Number.isSafeInteger(q.id) || q.id < 1)
      fail(i, "Provide a positive, stable integer ID.");
    if (q.id !== undefined && (ids.has(q.id) || seen.has(q.id)))
      fail(i, "Duplicate ID.");
    if (q.id !== undefined) seen.add(q.id);
    if (!isId(q.lectureId))
      fail(i, "Invalid lectureId: use a stable lowercase slug.");
    if (!isText(q.topic, 1, 80) || !isText(q.subtopic, 1, 80))
      fail(i, "Topic and subtopic must be 1–80 characters.");
    if (lectures.has(q.lectureId) && lectures.get(q.lectureId) !== q.topic)
      fail(
        i,
        "Lecture ID already has another title; renaming is not supported here.",
      );
    if (names.has(q.topic) && names.get(q.topic) !== q.lectureId)
      fail(i, "Lecture title already has another ID.");
    lectures.set(q.lectureId, q.topic);
    names.set(q.topic, q.lectureId);
    if (!["pre", "post"].includes(q.scope))
      fail(
        i,
        "Scope must be pre or post; review uncertain classifications before publishing.",
      );
    if (!isText(q.text, 12, 5000))
      fail(i, "Question text must be 12–5000 characters.");
    if (
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      q.options.length > 6 ||
      !q.options.every((o) => isText(o, 1, 1000))
    )
      fail(i, "Provide 2–6 nonempty string options.");
    else if (new Set(q.options.map(norm)).size !== q.options.length)
      fail(i, "Duplicate answer options.");
    if (
      !Number.isInteger(q.key) ||
      q.key < 0 ||
      q.key >= (q.options?.length || 0)
    )
      fail(i, "Correct answer key must be a valid zero-based option index.");
    if (!["yellow", "green"].includes(q.confidence))
      fail(
        i,
        "Confidence must be yellow (verified) or green (needs review, ungraded).",
      );
    if (!isText(q.explanation, 12, 3000) || !isText(q.source, 1, 160))
      fail(i, "Explanation and original source are required.");
    if (
      q.examYear !== undefined &&
      (!Number.isInteger(q.examYear) || q.examYear < 1900 || q.examYear > 2100)
    )
      fail(i, "Invalid exam year.");
    if (
      q.tags !== undefined &&
      (!Array.isArray(q.tags) ||
        q.tags.length > 20 ||
        !q.tags.every((t) => isText(t, 1, 80)))
    )
      fail(i, "Tags must be an array of up to 20 short strings.");
    if (q.sourceReference !== undefined && !isText(q.sourceReference, 1, 500))
      fail(i, "Invalid source reference.");
    const stem = norm(q.text);
    const matches = stems.get(stem) || [];
    if (matches.length) {
      const answer = norm(q.options?.[q.key]);
      const conflict = matches.some((x) => norm(x.options?.[x.key]) !== answer);
      warnings.push(
        `Question ${i + 1}: ${conflict ? "possible conflicting answer" : "matching wording"}; compare ${matches
          .map((x) => x.id || "another import row")
          .slice(0, 5)
          .join(", ")}. Retain only intentionally repeated exam questions.`,
      );
    } else if (stem.length > 25) {
      const near = existing.find((x) => similarity(x.text, q.text) >= 0.85);
      if (near)
        warnings.push(`Question ${i + 1}: similar wording to ID ${near.id}.`);
    }
    stems.set(stem, [...matches, q]);
    rows.push({
      ...q,
      text: clean(q.text),
      topic: clean(q.topic),
      subtopic: clean(q.subtopic),
      source: clean(q.source),
      explanation: clean(q.explanation),
      options: Array.isArray(q.options) ? q.options.map(clean) : q.options,
    });
  });
  if (!rows.length) errors.push("No included questions.");
  if (bytes(rows) > 550000)
    errors.push("Pack exceeds 550 KB; split it into smaller collections.");
  return { errors, warnings, rows };
}
export { validate, scopeOf, recent, norm };
