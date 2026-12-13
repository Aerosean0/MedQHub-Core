# How the engine works

## Question contract

Use stable positive integer IDs within the set of banks that share progress. Provide text, two to six distinct answer strings, a zero-based key and a confidence value. The parent application's historical color labels are preserved. A yellow item is graded. A green item remains under review and is excluded from the score. Use [the six demo items](../demo/questions.js) as a fixture.

### Validate a pack

~~~js
import { validate } from "./src/index.js";
import { questions } from "./demo/questions.js";

const pack = { schemaVersion: 1, bankId: "numbers", questions };
const { errors, warnings, rows } = validate(pack, "numbers");
if (errors.length) throw new Error(errors.join("\n"));
console.log(warnings, rows.length);
~~~

The bank ID is a lowercase slug. Imports include lectureId, topic, subtopic, scope (pre or post), source, explanation and the fields needed to start a session. Pass existing validated rows as a third argument to check for duplicates. Imports allow 1–100 questions and up to 550,000 bytes of normalized rows. Treat errors as blocking. Review warnings manually. The engine does not remove repeated questions or choose a preferred key.

## Session lifecycle

1. Call `start(items, { mode, revision, previous })`. Mode defaults to practice and revision to 1. Start a new revision when changing content. Pass a completed state as previous to carry over activity and attempt counts. Attempting to replace an unfinished session throws.
2. Call `answer(state, id, choice, now)`. Time is optional Unix milliseconds. The function mutates state. Practice returns true, false or null for an ungraded response. Exam returns undefined until submission.
3. Persist the entire state with JSON.stringify. Resume from JSON.parse of your own trusted save. The session includes snapshots of the original stems, options and keys. A full snapshot is simple to audit but increases storage. In an application with multiple users, scope saves to the current account and bank.
4. Call `finish(state, now)` exactly once. The result contains correct, wrong, skipped, unscored, answered, graded, denom and score. The score is a rounded percentage or null when the denominator is zero. Use `sessionStats(state.session)` to read a completed session again.

The progress record contains the latest answer and its revision. Keep your own archive of completed sessions if you need the full history. Changes to a question's meaning warrant a new ID. Core does not migrate existing hosted MedQHub accounts.

## Review and activity

`due(items, state, now)` returns graded items whose review time has arrived. A wrong answer makes a question immediately due. Correct answers graduate through fixed 24-hour intervals. The activity calendar uses local days in Africa/Cairo and handles summer time separately from review intervals.

`tally(state)` returns a map from integer day numbers to counts of distinct question IDs. Use `iso(dayNumber)` to display a date and `streak(tally(state))` for current and best runs. The current streak includes yesterday if the learner has yet to answer today. `stats([state])` counts distinct practiced items and their latest graded outcomes.

## Local demo

The bundled server binds to 127.0.0.1 and serves only demo and source files. Set PORT to use a different local port. The browser uses the localStorage key `medqhub-core:demo:v1`. State includes answers and keys in plain text. Use fictional questions and a separate browser profile for demonstrations on shared devices.
