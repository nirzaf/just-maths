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

- Per section 6.3 and source `T2`, the server TTS integration retains
  `gpt-audio-1.5`, WAV output, Chat Completions, and `store: false` in
  `src/server/tts.server.ts` / `src/server/tts-core.ts`, validating returned
  transcripts when present against the authored cue before caching.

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

- The user's later instruction requests model configurability and allows the
  latest stable model suitable for scripted speech, superseding section 6.3's
  fixed model choice. Official OpenAI docs list `marin` as a Realtime voice,
  recommend it for quality, and show `gpt-realtime-2.1-mini` reading supplied
  text aloud without commentary. The older dedicated Speech API models are
  marked deprecated.
- TASK-027 will use `OPENAI_AUDIO_MODEL` with `gpt-realtime-2.1-mini` as the
  initial default via Realtime. The original `gpt-audio-1.5` Chat Completions
  integration remains a documented compatible option only if verified in the
  configured endpoint. Spoken transcript, UK English pronunciation, and audio
  duration must be checked before caching; audio quality and export coverage
  are pending TASK-085.
