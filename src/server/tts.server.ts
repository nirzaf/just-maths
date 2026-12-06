import { GoogleGenAI } from '@google/genai';
import { env } from 'cloudflare:workers';

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
]);

// Keep hot entries in memory and persist generated narration in Workers KV.
const MAX_CACHE_ENTRIES = 120;
const serverAudioCache = new Map<string, string>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function getCacheId(key: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function rememberAudio(key: string, audio: string) {
  if (serverAudioCache.has(key)) {
    serverAudioCache.delete(key);
  } else if (serverAudioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = serverAudioCache.keys().next().value;
    if (oldestKey) serverAudioCache.delete(oldestKey);
  }
  serverAudioCache.set(key, audio);
}

async function readCachedAudio(
  key: string,
  cacheId: string,
): Promise<string | null> {
  const mem = serverAudioCache.get(key);
  if (mem) {
    rememberAudio(key, mem);
    return mem;
  }

  try {
    const audio = await env.TTS_AUDIO_CACHE.get(cacheId);
    if (audio) {
      rememberAudio(key, audio);
      return audio;
    }
  } catch {
    // Ignore cache read failures and continue with narration generation.
  }

  return null;
}

async function cacheAudio(key: string, cacheId: string, base64: string) {
  rememberAudio(key, base64);
  try {
    await env.TTS_AUDIO_CACHE.put(cacheId, base64);
  } catch {
    // Keep the generated audio even if cache persistence is unavailable.
  }
}

async function synthesizeWithModel(
  ttsAi: GoogleGenAI,
  model: string,
  text: string,
  voiceName: string,
  style: string,
): Promise<string | null> {
  const response = await ttsAi.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  return (
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null
  );
}

function formatTtsError(err: unknown): { message: string; status: number } {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('quota')
  ) {
    return {
      message:
        'Gemini TTS rate limit reached briefly. Please wait a moment or try Gemini Flash Lite TTS.',
      status: 429,
    };
  }
  return {
    message: raw || 'Unable to generate Gemini TTS narration.',
    status: 500,
  };
}

export async function handleTtsRequest(req: Request): Promise<Response> {
  try {
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        {
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets or switch to Browser Voice.',
        },
        { status: 503 },
      );
    }

    const payload: unknown = await req.json();
    const body = isRecord(payload) ? payload : {};

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 1200) {
      return Response.json(
        { error: 'Invalid narration text provided.' },
        { status: 400 },
      );
    }

    const requestedVoice =
      typeof body.voiceName === 'string' && ALLOWED_VOICES.has(body.voiceName)
        ? body.voiceName
        : 'Kore';

    // Default to gemini-3.8-flash-lite-tts (high-efficiency, low-latency general TTS default)
    const requestedModel =
      typeof body.model === 'string' && ALLOWED_MODELS.has(body.model)
        ? body.model
        : 'gemini-3.8-flash-lite-tts';

    const style =
      typeof body.style === 'string' && body.style.trim().length > 0
        ? body.style.trim().slice(0, 260)
        : 'Warm, articulate, encouraging primary school mathematics teacher explaining angles clearly to 10-year-old students with natural pauses and friendly intonation.';

    const cacheKey = `${requestedModel}|${requestedVoice}|${style}|${text}`;
    const cacheId = await getCacheId(cacheKey);
    const cached = await readCachedAudio(cacheKey, cacheId);
    if (cached) {
      return Response.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        voiceName: requestedVoice,
        model: requestedModel,
        cached: true,
      });
    }

    const ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let activeModel = requestedModel;
    let base64Audio: string | null = null;

    try {
      base64Audio = await synthesizeWithModel(
        ttsAi,
        requestedModel,
        text,
        requestedVoice,
        style,
      );
    } catch (primaryErr: unknown) {
      // If user selected flash-tts and hit quota/transient failure, transparently fall back to flash-lite-tts
      if (requestedModel === 'gemini-3.8-flash-tts') {
        try {
          activeModel = 'gemini-3.8-flash-lite-tts';
          const fallbackCacheKey = `${activeModel}|${requestedVoice}|${style}|${text}`;
          const fallbackCacheId = await getCacheId(fallbackCacheKey);
          const cachedFallback = await readCachedAudio(
            fallbackCacheKey,
            fallbackCacheId,
          );
          if (cachedFallback) {
            return Response.json({
              audioBase64: cachedFallback,
              mimeType: 'audio/wav',
              voiceName: requestedVoice,
              model: activeModel,
              cached: true,
            });
          }
          base64Audio = await synthesizeWithModel(
            ttsAi,
            activeModel,
            text,
            requestedVoice,
            style,
          );
          if (base64Audio) {
            await cacheAudio(fallbackCacheKey, fallbackCacheId, base64Audio);
          }
        } catch {
          throw primaryErr;
        }
      } else {
        throw primaryErr;
      }
    }

    if (!base64Audio) {
      return Response.json(
        { error: 'No audio data returned by Gemini TTS.' },
        { status: 502 },
      );
    }

    await cacheAudio(cacheKey, cacheId, base64Audio);

    return Response.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voiceName: requestedVoice,
      model: activeModel,
      cached: false,
    });
  } catch (err: unknown) {
    const formatted = formatTtsError(err);
    return Response.json(
      { error: formatted.message },
      { status: formatted.status },
    );
  }
}
