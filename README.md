# MedQHub Core

A dependency-free JavaScript engine for practice quizzes and self-assessment exams. Save a session as JSON, change the question bank, then resume the original attempt without grading it against a new answer key.

[Run the demo](#run-the-demo) · [API guide](docs/api.md) · [Project history](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [دليل عربي](docs/README.ar.md)

![Practice mode after answering a sample arithmetic question](docs/practice.png)

## Run the demo

Use Node.js 20 or newer. From the repository root, run

~~~sh
npm test
npm start
~~~

Open [localhost on port 4173](http://127.0.0.1:4173). There are no packages to install, accounts to create, or cloud services to configure.

Try answering an item in **Practice**, then reload the page. Switch to **Exam** and change a choice before submitting. The fifth item demonstrates an ungraded question. The demo saves its state in this browser and makes no external requests.

<details>
<summary>Exam mode on a phone, dark theme</summary>

<img src="docs/exam-mobile.png" alt="Exam practice on a 390-pixel viewport with an answer selected and feedback hidden" width="325">

</details>

## Use it in your own project

Run this as an ES module at the repository root.

~~~js
import { start, answer, finish } from "./src/index.js";
import { questions } from "./demo/questions.js";

const run = start(questions, { mode: "exam", revision: 1 });
answer(run, 1, 2); // zero-based choice
const saved = JSON.stringify(run);

// The saved session carries its own copy of the options and answer key.
const resumed = JSON.parse(saved);
console.log(finish(resumed).score); // 20, from one correct answer out of five graded items
~~~

| Behavior | Practice | Exam |
| --- | --- | --- |
| When answers count | On selection | On submission |
| Change a choice | Locked after feedback | Until submission |
| Skipped graded items | Excluded from accuracy | Count as missed |
| Ungraded items | Activity only | Activity only |

The engine also validates imports, flags conflicting answers, schedules review at 1, 3, 7, 14 and 30 days, and counts unique questions per Cairo calendar day. Activity history uses a 366-day bitset per question. [See the design and limits](docs/api.md).

## Where Core comes from

Ahmed Essam extracted the validation, activity and scoring logic from [MedQHub](https://medq-hub.web.app/), a medical study platform. A question revision in the platform changed answer positions. That experience shaped Core's rule that an open session must retain its original options and key.

As of December 2026, the maintainer reports **approximately 250 registered students** and **more than 90,000 answer attempts** on the parent platform. Its V39 release contains **3,784 items across five subjects**. These figures describe the parent platform. Core is a new open-source project with a separate release history.

<details>
<summary>Parent platform · V39 dashboard</summary>

![MedQHub V39 dashboard captured locally with a synthetic test account](docs/medqhub-v39.png)

Captured from the parent application with a synthetic account on local emulators. The dashboard and cloud services belong to the separate hosted product.

</details>

## Scope and license

Core is designed for learning and self-assessment. The browser can inspect its own answer keys. Use a trusted grading service for high-stakes assessments. All six examples are original arithmetic exercises. Medical banks, student records, authentication, administrator tools and notification infrastructure stay outside this distribution.

The source, demo exercises and documentation are available under the [MIT License](LICENSE). The MedQHub name and logo and the parent-product screenshot in `docs/medqhub-v39.png` are excluded from the license. The screenshot is included for identification and context.
