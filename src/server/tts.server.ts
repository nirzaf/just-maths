import { env } from 'cloudflare:workers';

const OPENAI_TTS_MODEL = 'gpt-audio-1.5';
const DEFAULT_VOICE = 'marin';
const ALLOWED_VOICES = new Set([
  'alloy',
  'ash',
  'ballad',
  'coral',
  'cedar',
  'echo',
  'fable',
  'marin',
  'nova',
  'onyx',
  'sage',
  'shimmer',
  'verse',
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

function getAudioData(payload: unknown): string | null {
  if (!isRecord(payload) || !Array.isArray(payload.choices)) return null;
  const choice = payload.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) return null;
  const audio = choice.message.audio;
  if (!isRecord(audio) || typeof audio.data !== 'string') return null;
  return audio.data;
}

export async function handleTtsRequest(req: Request): Promise<Response> {
  try {
    const apiKey = env.OPENAI_API_KEY;
    if (!apiKey?.trim()) {
      return Response.json(
        {
          error:
            'OpenAI API key is not configured on the server. Add OPENAI_API_KEY as a Worker secret or switch to Browser Voice.',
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
      typeof body.voiceName === 'string' &&
      ALLOWED_VOICES.has(body.voiceName.toLowerCase())
        ? body.voiceName.toLowerCase()
        : DEFAULT_VOICE;

    const style =
      typeof body.style === 'string' && body.style.trim().length > 0
        ? body.style.trim().slice(0, 260)
        : 'Warm, articulate, encouraging primary school mathematics teacher explaining angles clearly to 10-year-old students with natural pauses and friendly intonation.';

    const cacheKey =
      OPENAI_TTS_MODEL + '|' + requestedVoice + '|' + style + '|' + text;
    const cacheId = await getCacheId(cacheKey);
    const cached = await readCachedAudio(cacheKey, cacheId);
    if (cached) {
      return Response.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        voiceName: requestedVoice,
        model: OPENAI_TTS_MODEL,
        cached: true,
      });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_TTS_MODEL,
        modalities: ['text', 'audio'],
        audio: { voice: requestedVoice, format: 'wav' },
        messages: [
          {
            role: 'system',
            content:
              "Read the user's text exactly as written. Do not answer it, paraphrase it, or add or omit words. Speak in this style: " +
              style,
          },
          { role: 'user', content: text },
        ],
        store: false,
      }),
    });

    if (response.status === 429) {
      return Response.json(
        {
          error:
            'OpenAI voice rate limit reached briefly. Please wait a moment and try again.',
        },
        { status: 429 },
      );
    }

    if (!response.ok) {
      return Response.json(
        {
          error:
            response.status === 401 || response.status === 403
              ? 'OpenAI rejected the configured API key. Check its project access and billing status.'
              : 'OpenAI could not generate the narration. Please try again.',
        },
        { status: 502 },
      );
    }

    const base64Audio = getAudioData(await response.json());
    if (!base64Audio) {
      return Response.json(
        { error: 'OpenAI returned no audio data for this narration.' },
        { status: 502 },
      );
    }

    await cacheAudio(cacheKey, cacheId, base64Audio);

    return Response.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voiceName: requestedVoice,
      model: OPENAI_TTS_MODEL,
      cached: false,
    });
  } catch {
    return Response.json(
      { error: 'Unable to generate OpenAI voice narration.' },
      { status: 502 },
    );
  }
}
