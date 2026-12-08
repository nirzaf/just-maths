# Studytomy Grade 5 Edexcel Mathematics

Interactive Grade 5 mathematics curriculum platform covering 8 strands, 16 units, 48 animated HyperFrames SVG lessons, 147 deterministic objective generators, 21 structured assessments, 21 portable SVG manipulatives, and isolated WebM video export.

## Coverage Honesty

- `officialCoverage` is set to `'unverified'` and `coverageProof` to `null` until an authorised Pearson Edexcel Year 5 inventory is attached and mapped.
- Default learner locale is `en-GB` with `QAR` (Qatari riyal) currency.

## Requirements

- Bun (`>= 1.4`) and Node.js (`>= 22.18.0`, required by `@cloudflare/vite-plugin` and `cf` CLI)

## Development

```sh
bun install
bun run curriculum:generate
bun run dev
```

Prepared narration defaults to OpenAI `gpt-audio-1.5` through Chat Completions, using the `marin` voice and British English teacher delivery. Currency shorthand such as `QAR 31.50` is expanded deterministically into spoken numbers and units; every WAV is independently transcribed with `gpt-transcribe` and checked against its authored cue before it can enter the cache. Mismatched narration is rejected. If a Kokoro-compatible endpoint is configured with `KOKORO_TTS_URL`, the server tries `bf_emma` and independently verifies that fallback too. OpenAI credentials and any Kokoro key stay server-side. See the [OpenAI audio Chat Completions guide](https://developers.openai.com/api/docs/guides/audio-chat-completions) and [Chat Completions create reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create).

Cues use SHA-256 keys in Cloudflare KV (`TTS_AUDIO_CACHE`). Keep `OPENAI_API_KEY`, `TTS_PREWARM_KEY`, and optional `KOKORO_API_KEY` as Cloudflare Worker secrets. Public requests never trigger paid generation on a cache miss. Narration stays paused with subtitles visible when no verified audio is available; browser speech is used only when the learner explicitly selects Browser Voice.

To prepare and independently verify the complete curriculum, start the app and run:

```sh
TTS_ENDPOINT_URL="https://<worker-host>/api/tts" \
OPENAI_AUDIO_MODEL="gpt-audio-1.5" \
TTS_PREWARM_KEY="<operator-secret>" \
bun run tts:prewarm --execute --max-cues 887 --concurrency 3
```

## Build and Verify

```sh
bun run curriculum:generate
bun run curriculum:check
bun test
bun run typecheck
bun run lint
bun run format:check
bun run build
bun run test:e2e
```

## Cloudflare CI/CD

The `cloudflare-deploy.yml` GitHub Actions workflow runs on pull requests to
`main` and on pushes to `main`. It runs the project checks and browser suite,
builds and dry-runs Cloudflare output, then deploys that same build on `main`.
Pull requests do not receive Cloudflare credentials.

The workflow reads these GitHub Actions repository secrets:

- `CLOUDFLARE_API_TOKEN` — a least-privilege token with the Cloudflare Worker
  deployment permissions required by this account and its custom domain.
- `CLOUDFLARE_ACCOUNT_ID` — the account containing the `ai-studio-applet`
  Worker.

The workflow uses the project's `cf` CLI and committed `cloudflare.config.ts`.
Keep the credential values in GitHub Secrets; never put them in the repository.

## Main Routes

- `/` — 8-strand / 16-unit dashboard, search, and mastery overview
- `/unit/$unitId` — Unit overview and 3-lesson progression (`U01`–`U16`)
- `/lesson/$lessonId` — Interactive 9-scene Lesson Studio (`L01`–`L48`, preserving `L35` Angles), gates, fullscreen modal, and isolated WebM export
- `/practice/$lessonId` — Deterministic Practice Lab (`guided`, `independent`, `mastery`) with interactive SVG manipulatives
- `/assessment/$unitId` — Unit assessments (`U01`–`U16`), `diagnostic`, `term-1`, `term-2`, `term-3`, and `year`
- `/progress` — 147-objective mastery dashboard, JSON export/import, and local reset
- `/lessons/$slug` — 301-equivalent replace redirects for legacy topic URLs
