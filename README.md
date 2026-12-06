# Studytomy Portal

Interactive Grade 5 mathematics lessons built with React, TanStack Start, TanStack Router, Vite, and Tailwind CSS. The current lesson teaches angle types, measuring, and drawing with an animated video and a practice lab.

## Development

Requirements: Bun and Node.js 22.18 or newer.

```sh
bun install
bun run dev
```

The homepage reads `scene`, `view`, and `autostart` from the URL query string. OpenAI narration is served by `POST /api/tts`; it needs the server-side `OPENAI_API_KEY`.

## Build and verify

```sh
bun run typecheck
bun run lint
bun run format:check
bun test
bun run build
```

## Cloudflare deployment

This project deploys as a Cloudflare Worker with Static Assets through the Cloudflare Vite plugin and `cf` CLI. Run `bun run deploy` to build and deploy it. `bun run dev` runs the Vite development server with the Workers runtime integration.

The deployment provisions a KV namespace for `TTS_AUDIO_CACHE`. Set `OPENAI_API_KEY` as a Worker secret in Cloudflare for OpenAI narration; without it, `POST /api/tts` returns 503. Put the same variable in a local `.dev.vars` file when testing narration locally.

## Application structure

- `src/routes/index.tsx` renders the lesson and validates its URL query parameters.
- `src/routes/api/tts.ts` exposes the narration endpoint.
- `src/server/tts.server.ts` validates narration input and keeps OpenAI credentials, audio caching, and provider calls on the server.
- `src/routes/__root.tsx` provides the HTML shell, document metadata, and not-found page.
- `components/` and `lib/` contain the shared interactive lesson UI and domain logic.
