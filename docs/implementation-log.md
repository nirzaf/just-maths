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
- Made the TTS schema model-configurable and added transcript/duration metadata
  so later playback can check fidelity and align resolved segments.
- Assessment blueprints remain for TASK-083, when their generator-backed slots
  can be validated against the authored content.
- Checks: `bun test lib/curriculum/types.test.ts` (4 passed),
  `bun run typecheck` (passed), and `bun run format:check` (passed).

## Audio model compatibility review — 6 December 2026

- Checked official OpenAI model, text-to-speech, Audio in Chat Completions,
  Realtime conversations and deprecation documentation before implementing
  the narration provider.
- OpenAI documents `gpt-audio-1.5` for Chat Completions audio output, and lists
  `marin` as an available voice. Its newer Realtime documentation recommends
  `marin` or `cedar` and demonstrates exact-text read-aloud instructions with
  `gpt-realtime-2.1-mini`. OpenAI's Speech API guide says its dedicated TTS
  models are deprecated and directs new speech integrations to Realtime.
- The narration task will therefore use `gpt-realtime-2.1-mini` as the
  configurable default through Realtime, while retaining the requested
  `OPENAI_AUDIO_MODEL` binding. It will validate the returned transcript
  against the authored cue before caching or playback; implementation and
  audio verification are still pending TASK-027 and TASK-085.
- References:
  [OpenAI Realtime conversations](https://developers.openai.com/api/docs/guides/realtime-conversations),
  [OpenAI text to speech](https://developers.openai.com/api/docs/guides/text-to-speech),
  [OpenAI Audio in Chat Completions](https://developers.openai.com/api/docs/guides/audio-chat-completions),
  [OpenAI API deprecations](https://developers.openai.com/api/docs/deprecations).
