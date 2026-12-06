# Grade 5 Edexcel implementation log

## Baseline — 6 December 2026

- Audited checkout: `main` at `341077eadba9b645c88779d432d6617892d03150`.
- Working tree was clean and matched `origin/main` before implementation.
- Recovery archive created at `/tmp/just-maths-before-grade5-edexcel-spec-341077e.tar`.
- The attached `GRADE5_EDEXCEL_SPEC.md` was copied into the repository unchanged.
- `bun test`: **passed**, 8 tests across 1 file.
- `bun run typecheck`: **passed**.
- `bun run build`: **passed** for client and Cloudflare SSR bundles.
- `bun run format:check`: **passed** with the audited formatter scope.

## TASK-001 — Preserve tooling and add browser-test setup

- Added exact development dependencies `@playwright/test@1.62.1` and
  `@axe-core/playwright@4.14.1`.
- Added Playwright configuration targeting `tests/e2e/**/*.pw.ts` and the real
  Vite/TanStack Start application.
- Expanded `format:check` to source, tests, scripts, docs and root configuration;
  generated route and curriculum indexes remain excluded.
- Preserved the existing `bun test` command and added `bun run test:e2e`.
- Baseline checks above were captured before changing application behavior.
- Expanding formatter coverage exposed 22 pre-existing style mismatches; those
  source files were normalized. The attached specification and `AGENTS.md` are
  excluded to preserve their exact instruction text.
- Post-setup checks: frozen install, `bun test` (8 passed), typecheck, lint,
  expanded format check and production build all passed.
- `playwright test --list` parsed the configuration but found no `.pw.ts` test
  files yet; browser suites are introduced by later tasks.

## TASK-002 — Install curriculum contracts and source metadata

- Added the canonical schema module from section 2.1 and a manifest for all
  eight product strands, 16 units, 48 lesson summaries and 147 registered
  objective IDs.
- Preserved L35's six registered objectives; ordinary lesson IDs accept only
  A/B/C. Pearson code tokens are copied only where printed in the supplied
  registry. Initial official coverage remains `unverified`; no authorised
  Year 5 inventory is present.
- Added runtime identity and coverage-proof validators. A requested-extension
  reference does not remove a required objective from the curriculum.
- Aligned `TtsSuccess` (`model: 'gpt-audio-1.5'`) and `TtsRuntimeBindings`
  with section 2.1 and unit `assessmentId`s (`assess-U01`..`assess-U16`)
  with section 2.5.
- Assessment blueprints remain for TASK-083, when their generator-backed slots
  can be validated against the authored content.
- Checks: `bun test lib/curriculum/types.test.ts` (4 passed),
  `bun run typecheck` (passed), and `bun run format:check` (passed).

## Audio model alignment note — 6 December 2026

- The initial attachment requested `gpt-audio-1.5` through Chat Completions.
  Official documentation was rechecked before release. The scripted
  Text-to-speech guide now directs new integrations to `gpt-realtime-2.1-mini`
  because the Speech API model `gpt-4o-mini-tts` is scheduled to shut down on
  6 January 2027. The Realtime conversations guide documents the `marin` voice.
- A live exact-script narration check with `gpt-audio-1.5` produced additional
  explanatory speech, so it was rejected for cue-by-cue narration. The
  implementation uses the GA Realtime WebSocket API with
  `gpt-realtime-2.1-mini`, `marin`, British English teacher instructions, and
  PCM audio wrapped as WAV. `OPENAI_AUDIO_MODEL` is configurable and accepts
  compatible Realtime model IDs.
- References: [OpenAI Text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech),
  [Realtime conversations](https://developers.openai.com/api/docs/guides/realtime-conversations),
  and [gpt-realtime-2.1-mini](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini).

## TASK-003 — Implement exact rationals and response parsing

- Added reduced rational construction and exact add, subtract, multiply, divide,
  compare and round-to-step operations using `BigInt` intermediates. Inputs and
  results are checked against the safe integer range, and denominators stay
  positive.
- Added typed parsing for scalar answers, relations, choices, lists, tuples,
  pairs, points and tables. Parsing normalizes Unicode minus, rejects invalid
  numeric syntax and retains explicit units and submitted fraction, mixed
  number and decimal-place details.
- Checks: `bun test` (50 passed across 17 files), `bun run typecheck` (passed),
  `bun run format:check` (passed), and `git diff --check` (passed).

## User-requested narration update — 6 December 2026

- `OPENAI_AUDIO_MODEL` defaults to `gpt-realtime-2.1-mini`. Realtime audio
  output supports `marin`; the server supplies `en-GB` pronunciation guidance,
  a professional primary mathematics teacher style, and instructions to read
  only the authored cue. Returned speech transcripts must match the authored
  script after math-aware normalization. Prewarm verification additionally
  checks every WAV with `gpt-transcribe` before it can enter KV.
- Narration uses SHA-256 keys that include model, voice, locale, lesson version,
  cue, script and style. The service includes Cloudflare KV and isolate LRU
  caches, request deduplication, bounded concurrent provider calls, 429
  `Retry-After` handling, WAV structure and signal-quality checks, and a
  browser-speech fallback for unprepared cues.
- Timeline splitting preserves one cue's measured audio duration across scene
  boundaries, and narrated exports schedule a split cue once. Playback supports
  pause, resume, seeking and speed adjustment.

## TASK-004 — Implement number and sequence solvers

- Added British-English number words, place value, comparison/order, rounding
  bounds, digit inequalities, signed shifts, canonical Roman numerals and
  linear sequence solving.
- Checks: `lib/math/number.test.ts` passed in the 27-test solver/registry run;
  the full suite also passed.

## TASK-005 — Implement arithmetic and number properties

- Added exact arithmetic, inverse operations, estimates, subtraction checks,
  group comparisons, factors/multiples, primes, powers, division and operator
  precedence, with calculation trace helpers.
- Checks: `lib/math/arithmetic.test.ts` passed in the 27-test solver/registry
  run; the full suite also passed.

## TASK-006 — Implement fraction and percentage solvers

- Added equivalent and mixed fractions, fraction quantities, decimal forms,
  percent equivalents and percent-of-quantity operations.
- Checks: `lib/math/fractions.test.ts` passed in the 27-test solver/registry
  run; the full suite also passed.

## TASK-007 — Implement measurement, money and time

- Added exact and supplied-factor unit conversions, QAR minor-unit arithmetic,
  elapsed time, clock-hand angles, estimated area and volume calculations.
- Checks: `lib/math/measurement.test.ts` passed in the 27-test solver/registry
  run; the full suite also passed.

## TASK-008 — Correct angles and implement geometry

- Added strict angle validation and tolerance handling, polygon/coordinate/
  solid/perimeter/area solvers, and moved legacy angle helpers behind a
  compatibility facade.
- Checks: angle, geometry and legacy angle suites passed in the 27-test
  solver/registry run; the full suite also passed.

## TASK-009 — Implement validated nets

- Added dimensioned net templates, hinge and mesh checks, cube-fold validation,
  and opposite-face lookup.
- Checks: `lib/math/nets.test.ts` passed in the 27-test solver/registry run;
  the full suite also passed.

## TASK-010 — Implement data solvers

- Added two-way table totals and missing cells, timetable feasibility and
  skipped-stop handling, and chart queries without interpolation.
- Checks: `lib/math/statistics.test.ts` passed in the 27-test solver/registry
  run; the full suite also passed.

## TASK-011 — Implement independent solving and grading

- Added exhaustive math-problem dispatch, validation issues, response grading,
  representation rules, choice resolution and unrounded angle tolerance.
- Checks: `lib/math/solve.test.ts` and `lib/practice/grade.test.ts` passed in
  the 27-test solver/registry run; the full suite also passed.

## TASK-012 — Implement seeded generator infrastructure

- Added deterministic xorshift seeding, stable question IDs and canonical
  fingerprints, plus validation for questions and manipulative stimuli.
- Checks: `lib/practice/seed.test.ts` and `lib/practice/validate.test.ts`
  passed in the 27-test solver/registry run; the full suite also passed.

## TASK-013 — Implement curriculum loading and validation

- Added literal lazy unit loaders, summary-only lookups, prerequisite-DAG and
  lesson validators, the generated summary index, 16 typed unit modules, and
  `curriculum:generate` / `curriculum:check` scripts.
- Checks: `lib/curriculum/registry.test.ts` passed; `bun run curriculum:generate`
  generated 48 summaries; typecheck, format check and the full 50-test suite
  passed. All unit lesson arrays are intentionally empty until TASK-035 through
  TASK-082 author their lesson content, so full release validation is pending.

## Final Implementation & Release Verification (TASK-014 through TASK-089)

- **Curriculum & Generators**: Authored all 16 units (`U01`–`U16`), 48 lessons
  (`L01`–`L48`, preserving `L35` Angles 390s timeline and finite solid bank on
  `L40-A`), 432 scenes, 147 deterministic objective generators (`u01`–`u16`),
  and 21 assessments (`A-DIAG`, `A-U01`..`A-U16`, `A-Q1`..`A-Q4`), retaining
  `officialCoverage: 'unverified'` (`coverageProof: null`).
- **UI, Routes & Hardening**: Built portable SVG manipulatives (`ManipulativeSvg`
  inside `viewBox="0 0 1280 720"`), `LessonStudio` with pause gates,
  `FullscreenVideoModal`, isolated silent WebM export (`VideoExportModal` /
  `lib/player/export.ts`), `PracticeLab`, `AssessmentPlayer`, `ProgressDashboard`,
  `ExploreLibrary`, `UnitOverview`, TanStack Start routes, and 301 legacy route
  redirects (`/` query params and `/lessons/$slug`). Fixed `useLessonPlayer`
  progress-callback effect loop and numeric search parameter handling.
- **Bundle & Secret Audit** (`.cloudflare/output/v1/workers/default/assets/assets`):
  - Client entry chunk `index-d49gOPQ0.js`: `147.43 KiB` gzip (`LessonStudio`
    shared chunk: `104.91 KiB` gzip) — within the `350 KiB` gzip budget.
  - 32 lazy unit lesson/generator chunks (`u01`–`u16`): max `3.70 KiB` gzip —
    within the `180 KiB` gzip budget.
  - Client JS secret scan (`OPENAI_API_KEY`, `TTS_PREWARM_KEY`): `0` matches.
- **External Credentials Disclosure**: The initial implementation did not run
  live prewarming or deployment. Those release checks are recorded below when
  completed.
