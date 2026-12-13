# Release history

## Core 0.1.0 · 2026-12-13

First independent release of the reusable JavaScript engine. Includes question validation, JSON session snapshots, immediate and deferred scoring, review scheduling, a compact activity calendar and a six-question demo.

## Origins in the parent application

These milestones come from the earlier MedQHub release notes. They predate the public Core repository.

| Parent milestone | Work that informed Core |
| --- | --- |
| V5 | Question pack validation, stable IDs and content scopes |
| V14–V17 | Study activity, daily goals, Cairo calendar, streaks and resume logic |
| V18 | Questions shared by two course scopes without duplicate IDs |
| V32–V36 | Additional academic years and a fifth subject reinforced the need for stable question identities |
| V37–V38 | Cross-subject progress and daily activity summaries |
| V39 | Revisions to 584 practice items and 59 additions required preserving old answer positions in existing attempts |

Core adapts the original V5 validator, the V17 study module and V39 scoring rules. The public API stores a self-contained snapshot for each session. The parent platform uses its own versioned bank and cloud storage format.
