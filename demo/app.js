import {
  start,
  answer,
  finish,
  day,
  tally,
  streak,
  due,
  sessionStats,
} from "../src/index.js";
import { questions } from "./questions.js";
const $ = (id) => document.getElementById(id);
const key = "medqhub-core:demo:v1";
let app;
try {
  app = JSON.parse(localStorage.getItem(key));
} catch {}
if (!app?.state?.session?.items?.length)
  app = { state: start(questions), pos: 0, dark: false, results: false };
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(app));
    $("saved").textContent = "Saved in this browser";
  } catch {
    $("saved").textContent = "Storage unavailable · this tab only";
  }
}
function button(text, fn) {
  const el = document.createElement("button");
  el.textContent = text;
  el.onclick = fn;
  return el;
}
function navigate(pos) {
  app.pos = pos;
  app.results = false;
  render();
  $("question").focus();
}
function reset(mode) {
  const s = app.state.session;
  if (
    !s.done &&
    Object.keys(s.choices).length &&
    !confirm(
      "Finish this session and start another? Existing answers will count.",
    )
  )
    return;
  if (!s.done) finish(app.state);
  app.state = start(questions, { mode, previous: app.state });
  navigate(0);
}
function summary() {
  app.results = true;
  render();
  $("question").focus();
}
function render() {
  const { state, pos, dark, results } = app,
    s = state.session,
    q = s.items[pos],
    chosen = s.choices[q.id],
    total = s.ids.length;
  const completed = Object.keys(s.choices).length;
  const reveal = s.done || s.revealed[q.id];
  document.documentElement.classList.toggle("dark", dark);
  $("theme").setAttribute("aria-pressed", String(dark));
  for (const mode of ["practice", "exam"])
    $(mode).setAttribute("aria-pressed", String(mode === s.mode));
  $("answered").textContent = completed + " of " + total + " answered";
  $("bar").style.width = (completed / total) * 100 + "%";
  $("guide").textContent = s.done
    ? "Select any number to review your answer."
    : s.mode === "exam"
      ? "Change your answers until you submit. Blank graded items count as missed."
      : "Get feedback after each choice. Skipped and ungraded items stay out of your score.";
  $("navigator").replaceChildren(
    ...s.ids.map((id, i) => {
      const b = button(String(i + 1), () => navigate(i));
      b.setAttribute(
        "aria-label",
        "Question " +
          (i + 1) +
          (s.choices[id] === undefined ? " unanswered" : " answered"),
      );
      b.classList.toggle("seen", s.choices[id] !== undefined);
      if (i === pos && !results) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  const counts = tally(state);
  $("today").textContent = counts[day()] || 0;
  $("streak").textContent = streak(counts).current;
  $("due").textContent = due(questions, state).length;
  $("feedback").hidden = true;
  $("options").replaceChildren();
  $("back").disabled = pos === 0 && !results;
  $("back").onclick = () => navigate(results ? total - 1 : pos - 1);
  if (results) {
    const stats = sessionStats(s);
    $("number").textContent = "Session complete";
    $("type").textContent = "Results";
    $("question").textContent =
      stats.score === null
        ? "No graded answers"
        : stats.correct +
          " / " +
          stats.denom +
          " correct · " +
          stats.score +
          "%";
    for (const [label, n] of [
      ["Correct", stats.correct],
      ["Incorrect", stats.wrong],
      ["Skipped", stats.skipped],
      ["Ungraded answers", stats.unscored],
    ]) {
      const row = document.createElement("p");
      row.textContent = label + " · " + n;
      $("options").append(row);
    }
    $("next").textContent = "Review answers →";
    $("next").onclick = () => navigate(0);
  } else {
    $("number").textContent = "Question " + (pos + 1) + " of " + total;
    $("type").textContent =
      q.confidence === "green" ? "Ungraded" : "Single choice";
    $("question").textContent = q.text;
    q.options.forEach((text, i) => {
      const b = button(text, () => {
        answer(state, q.id, i);
        render();
        $("next").focus();
      });
      const code = document.createElement("span");
      code.textContent = "ABCD"[i];
      b.prepend(code);
      b.setAttribute("aria-pressed", String(chosen === i));
      b.disabled = !!reveal;
      if (reveal && q.confidence === "yellow") {
        if (q.key === i) b.classList.add("right");
        else if (chosen === i) b.classList.add("wrong");
      }
      $("options").append(b);
    });
    if (reveal) {
      $("feedback").hidden = false;
      const label =
        q.confidence === "green"
          ? "Ungraded"
          : chosen === undefined
            ? "Skipped"
            : q.key === chosen
              ? "Correct"
              : "Incorrect";
      $("feedback").textContent = label + " · " + q.explanation;
    }
    $("next").textContent =
      pos < total - 1
        ? "Next question →"
        : s.done
          ? "View results"
          : s.mode === "exam"
            ? "Submit exam"
            : "Finish practice";
    $("next").onclick = () => {
      if (pos < total - 1) return navigate(pos + 1);
      if (!s.done) {
        if (
          completed < total &&
          !confirm("Submit with " + (total - completed) + " unanswered?")
        )
          return;
        finish(state);
      }
      summary();
    };
  }
  save();
}
$("theme").onclick = () => {
  app.dark = !app.dark;
  render();
};
$("restart").onclick = () => reset(app.state.session.mode);
for (const mode of ["exam", "practice"])
  $(mode).onclick = () => {
    if (mode !== app.state.session.mode) reset(mode);
  };
render();
