# Contributing

Start with `npm test` and `npm start`. Node 20 or newer is sufficient. The project has no runtime dependencies.

For a bug report, include the mode, a minimal fictional question, expected behavior and actual behavior. Use small original examples. Keep student records, exam scans, private keys and platform exports out of issues and pull requests.

For a behavior change, add a regression test in `test/`. Check both practice and exam scoring. For changes to persistence, show that a saved session still grades against its original edition. For calendar changes, include test cases on both sides of Cairo midnight. For interface changes, check keyboard navigation, narrow screens and both color schemes.

Useful contributions include an accessible question navigator, more calendar boundary tests and localized demo labels. Discuss breaking changes in an issue before implementing them.
