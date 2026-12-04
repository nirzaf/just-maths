import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
]);

// Server-side LRU + /tmp disk audio cache so replays, exports, and restarts never re-spend TTS quota
const MAX_CACHE_ENTRIES = 120;
const serverAudioCache = new Map<string, string>();
const DISK_CACHE_DIR = '/tmp/studytomy-tts-cache';

function getDiskCachePath(key: string): string {
  const hash = createHash('sha256').update(key).digest('hex').slice(0, 32);
  return join(DISK_CACHE_DIR, `${hash}.wav.b64`);
}

function readCachedAudio(key: string): string | null {
  const mem = serverAudioCache.get(key);
  if (mem) return mem;
  try {
    const filePath = getDiskCachePath(key);
    if (existsSync(filePath)) {
      const b64 = readFileSync(filePath, 'utf8');
      if (b64.length > 0) {
        serverAudioCache.set(key, b64);
        return b64;
      }
    }
  } catch {
    // ignore disk cache read errors
  }
  return null;
}

function cacheAudio(key: string, base64: string) {
  if (serverAudioCache.has(key)) {
    serverAudioCache.delete(key);
  } else if (serverAudioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = serverAudioCache.keys().next().value;
    if (oldestKey) serverAudioCache.delete(oldestKey);
  }
  serverAudioCache.set(key, base64);
  try {
    if (!existsSync(DISK_CACHE_DIR)) {
      mkdirSync(DISK_CACHE_DIR, { recursive: true });
    }
    writeFileSync(getDiskCachePath(key), base64, 'utf8');
  } catch {
    // ignore disk cache write errors
  }
}

// Module-scope v1beta client required for Gemini 3.8 TTS speechMetadata / speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function synthesizeWithModel(
  model: string,
  text: string,
  voiceName: string,
  style: string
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
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('quota')) {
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

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets or switch to Browser Voice.',
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      text?: unknown;
      voiceName?: unknown;
      model?: unknown;
      style?: unknown;
    };

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 1200) {
      return NextResponse.json(
        { error: 'Invalid narration text provided.' },
        { status: 400 }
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
    const cached = readCachedAudio(cacheKey);
    if (cached) {
      return NextResponse.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        voiceName: requestedVoice,
        model: requestedModel,
        cached: true,
      });
    }

    let activeModel = requestedModel;
    let base64Audio: string | null = null;

    try {
      base64Audio = await synthesizeWithModel(
        requestedModel,
        text,
        requestedVoice,
        style
      );
    } catch (primaryErr: unknown) {
      // If user selected flash-tts and hit quota/transient failure, transparently fall back to flash-lite-tts
      if (requestedModel === 'gemini-3.8-flash-tts') {
        try {
          activeModel = 'gemini-3.8-flash-lite-tts';
          const fallbackCacheKey = `${activeModel}|${requestedVoice}|${style}|${text}`;
          const cachedFallback = readCachedAudio(fallbackCacheKey);
          if (cachedFallback) {
            return NextResponse.json({
              audioBase64: cachedFallback,
              mimeType: 'audio/wav',
              voiceName: requestedVoice,
              model: activeModel,
              cached: true,
            });
          }
          base64Audio = await synthesizeWithModel(
            activeModel,
            text,
            requestedVoice,
            style
          );
          if (base64Audio) {
            cacheAudio(fallbackCacheKey, base64Audio);
          }
        } catch {
          throw primaryErr;
        }
      } else {
        throw primaryErr;
      }
    }

    if (!base64Audio) {
      return NextResponse.json(
        { error: 'No audio data returned by Gemini TTS.' },
        { status: 502 }
      );
    }

    cacheAudio(cacheKey, base64Audio);

    return NextResponse.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voiceName: requestedVoice,
      model: activeModel,
      cached: false,
    });
  } catch (err: unknown) {
    const formatted = formatTtsError(err);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
