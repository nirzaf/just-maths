import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'ai-studio-applet',
    compatibilityDate: '2026-12-06',
    observability: { enabled: true },
    entrypoint: '@tanstack/react-start/server-entry',
    env: {
      OPENAI_API_KEY: bindings.secret(),
      OPENAI_AUDIO_MODEL: bindings.text('gpt-4o-mini-tts'),
      TTS_PREWARM_KEY: bindings.secret(),
      TTS_AUDIO_CACHE: bindings.kv({}),
    },
  },
});
