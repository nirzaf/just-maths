import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'ai-studio-applet',
    domains: ['practice.studytomy.com'],
    workersDev: true,
    previewUrls: true,
    compatibilityDate: '2026-12-06',
    observability: { enabled: true },
    entrypoint: '@tanstack/react-start/server-entry',
    env: {
      OPENAI_API_KEY: bindings.secret(),
      OPENAI_AUDIO_MODEL: bindings.text('gpt-audio-1.5'),
      KOKORO_TTS_URL: bindings.text(''),
      KOKORO_VOICE: bindings.text('bf_emma'),
      TTS_PREWARM_KEY: bindings.secret(),
      TTS_AUDIO_CACHE: bindings.kv({}),
    },
  },
});
