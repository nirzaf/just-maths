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

Prepared narration defaults to OpenAI's Speech API model `gpt-4o-mini-tts` with the `marin` voice and British English teacher delivery. The server expands mathematical symbols and compact unit notation before synthesis, then checks every generated WAV with `gpt-transcribe` against the authored cue before caching it. Set `OPENAI_AUDIO_MODEL` to a supported OpenAI Speech API model, or to a compatible Realtime model if that model passes the same strict transcript check. The current Speech API model is scheduled to shut down on 6 January 2027; cached curriculum audio is retained in Cloudflare KV for 365 days while a replacement is validated. See the [OpenAI TTS guide](https://developers.openai.com/api/docs/guides/text-to-speech).

Cues use SHA-256 keys in Cloudflare KV (`TTS_AUDIO_CACHE`). Keep `OPENAI_API_KEY` and `TTS_PREWARM_KEY` as Cloudflare Worker secrets. Public requests never call OpenAI on a cache miss and return structured HTTP 503 `NOT_PREPARED`, allowing the player to fall back to browser speech.

To prepare and independently verify the complete curriculum, start the app and run:

```sh
TTS_ENDPOINT_URL="https://<worker-host>/api/tts" \
OPENAI_AUDIO_MODEL="gpt-4o-mini-tts" \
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

## Main Routes

- `/` — 8-strand / 16-unit dashboard, search, and mastery overview
- `/unit/$unitId` — Unit overview and 3-lesson progression (`U01`–`U16`)
- `/lesson/$lessonId` — Interactive 9-scene Lesson Studio (`L01`–`L48`, preserving `L35` Angles), gates, fullscreen modal, and isolated WebM export
- `/practice/$lessonId` — Deterministic Practice Lab (`guided`, `independent`, `mastery`) with interactive SVG manipulatives
- `/assessment/$unitId` — Unit assessments (`U01`–`U16`), `diagnostic`, `term-1`, `term-2`, `term-3`, and `year`
- `/progress` — 147-objective mastery dashboard, JSON export/import, and local reset
- `/lessons/$slug` — 301-equivalent replace redirects for legacy topic URLs
