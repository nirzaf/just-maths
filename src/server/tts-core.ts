import { isLessonId } from '../../lib/curriculum/manifest';
import type {
  LessonDefinition,
  LessonId,
  TimelineCue,
  TtsFailure,
  TtsRequest,
  TtsServices,
  TtsSuccess,
  VoiceName,
} from '../../lib/curriculum/types';

const REALTIME_VOICES = new Set<VoiceName>([
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'sage',
  'shimmer',
  'verse',
  'marin',
  'cedar',
]);
const MAX_BODY_BYTES = 2048;
const MAX_WAV_BYTES = 6 * 1024 * 1024;
const PROVIDER_TIMEOUT_MS = 60_000;
const MAX_CONCURRENT_PROVIDER_CALLS = 3;
const KV_TTL_SECONDS = 30 * 24 * 60 * 60;
const MAX_MEM_ENTRIES = 16;
const MAX_MEM_BYTES = 32 * 1024 * 1024;
const DEFAULT_AUDIO_MODEL = 'gpt-realtime-2.1-mini' as const;
const AUDIO_FORMAT = 'audio/pcm';
const REALTIME_SAMPLE_RATE = 24_000;
const AUDIO_LOCALE = 'en-GB';

const STYLE_BY_TONE: Readonly<Record<TimelineCue['style'], string>> = {
  warm: 'Warm, encouraging primary school mathematics teacher explaining clearly to Grade 5 students.',
  precise:
    'Calm, precise primary mathematics teacher articulating steps and numbers clearly.',
  reflective:
    'Thoughtful, supportive mathematics teacher summarising key ideas and highlighting common mistakes.',
};

interface CachedAudio {
  audioBase64: string;
  transcript: string;
  durationMs: number;
  model: string;
  voiceName: VoiceName;
  contentHash: string;
  byteLength: number;
}

const memCache = new Map<string, CachedAudio>();
let memTotalBytes = 0;
const inflightRequests = new Map<string, Promise<Response>>();
let activeProviderCalls = 0;
const providerWaiters: (() => void)[] = [];

export function resetServerTtsStateForTests(): void {
  memCache.clear();
  memTotalBytes = 0;
  inflightRequests.clear();
  activeProviderCalls = 0;
  providerWaiters.length = 0;
}

function rememberInMemory(key: string, audio: CachedAudio): void {
  const byteLength = audio.audioBase64.length;
  if (byteLength > MAX_MEM_BYTES) return;
  const existing = memCache.get(key);
  if (existing) {
    memTotalBytes -= existing.byteLength;
    memCache.delete(key);
  }
  memCache.set(key, { ...audio, byteLength });
  memTotalBytes += byteLength;

  for (const [k, entry] of memCache) {
    if (memCache.size <= MAX_MEM_ENTRIES && memTotalBytes <= MAX_MEM_BYTES) {
      break;
    }
    if (k === key) continue;
    memTotalBytes -= entry.byteLength;
    memCache.delete(k);
  }
}

function getFromMemory(key: string): CachedAudio | null {
  const entry = memCache.get(key);
  if (!entry) return null;
  memCache.delete(key);
  memCache.set(key, entry);
  return entry;
}

function successResponse(audio: CachedAudio, cached: boolean): Response {
  const body: TtsSuccess = {
    audioBase64: audio.audioBase64,
    mimeType: 'audio/wav',
    voiceName: audio.voiceName,
    model: audio.model,
    contentHash: audio.contentHash,
    transcript: audio.transcript,
    durationMs: audio.durationMs,
    cached,
  };
  return Response.json(body);
}

function parseCachedAudio(
  value: string,
  cue: TimelineCue,
  voice: VoiceName,
  model: string,
  contentHash: string,
): CachedAudio | null {
  try {
    const raw = JSON.parse(value) as Partial<CachedAudio>;
    if (
      typeof raw.audioBase64 !== 'string' ||
      typeof raw.transcript !== 'string' ||
      typeof raw.durationMs !== 'number' ||
      raw.voiceName !== voice ||
      raw.model !== model ||
      raw.contentHash !== contentHash ||
      normalizeTranscript(raw.transcript) !== normalizeTranscript(cue.text)
    ) {
      return null;
    }
    const wav = validateWavBase64(raw.audioBase64);
    if (!wav.valid || wav.durationSeconds === undefined) return null;
    const durationMs = Math.round(wav.durationSeconds * 1000);
    if (Math.abs(durationMs - raw.durationMs) > 1) return null;
    return {
      audioBase64: raw.audioBase64,
      transcript: raw.transcript,
      durationMs,
      voiceName: voice,
      model,
      contentHash,
      byteLength: raw.audioBase64.length,
    };
  } catch {
    return null;
  }
}

function failureResponse(
  status: number,
  code: TtsFailure['error']['code'],
  message: string,
  retryAfterSeconds: number | null = null,
  headers: Record<string, string> = {},
): Response {
  const body: TtsFailure = {
    error: { code, message, retryAfterSeconds },
  };
  return Response.json(body, { status, headers });
}

async function sha256HexAsync(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

async function readBoundedBody(request: Request): Promise<string | null> {
  const contentLen = request.headers.get('content-length');
  if (contentLen && Number(contentLen) > MAX_BODY_BYTES) {
    return null;
  }
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(merged);
}

function validateTtsRequestBody(raw: unknown): TtsRequest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (
    keys.length !== 4 ||
    !keys.every((k) =>
      ['lessonId', 'contentVersion', 'cueId', 'voice'].includes(k),
    )
  ) {
    return null;
  }
  if (
    !isLessonId(obj.lessonId) ||
    typeof obj.contentVersion !== 'string' ||
    !obj.contentVersion.trim() ||
    typeof obj.cueId !== 'string' ||
    !obj.cueId.trim() ||
    typeof obj.voice !== 'string' ||
    !REALTIME_VOICES.has(obj.voice as VoiceName)
  ) {
    return null;
  }
  return {
    lessonId: obj.lessonId as LessonId,
    contentVersion: obj.contentVersion.trim(),
    cueId: obj.cueId.trim(),
    voice: obj.voice as VoiceName,
  };
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeTranscript(text: string): string {
  return canonicalizeMathSpeech(text);
}

const SMALL_NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS_WORDS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

function integerToBritishWords(value: number): string {
  if (value < 20) return SMALL_NUMBER_WORDS[value];
  if (value < 100) {
    const tens = TENS_WORDS[Math.floor(value / 10)];
    const remainder = value % 10;
    return remainder ? `${tens} ${SMALL_NUMBER_WORDS[remainder]}` : tens;
  }
  if (value < 1_000) {
    const hundreds = `${SMALL_NUMBER_WORDS[Math.floor(value / 100)]} hundred`;
    const remainder = value % 100;
    return remainder
      ? `${hundreds} and ${integerToBritishWords(remainder)}`
      : hundreds;
  }
  if (value < 1_000_000) {
    const thousands = Math.floor(value / 1_000);
    const remainder = value % 1_000;
    const head = `${integerToBritishWords(thousands)} thousand`;
    if (!remainder) return head;
    const joiner = remainder < 100 ? ' and ' : ' ';
    return `${head}${joiner}${integerToBritishWords(remainder)}`;
  }
  return String(value);
}

function normalizeNumericTokens(text: string): string {
  return text.replace(/\b\d[\d,]*(?:\.\d+)?\b/g, (token) => {
    const ungrouped = token.replaceAll(',', '');
    if (ungrouped.includes('.')) {
      const [whole, decimal] = ungrouped.split('.');
      const wholeValue = Number(whole);
      if (!Number.isSafeInteger(wholeValue) || wholeValue >= 1_000_000) {
        return ungrouped;
      }
      return `${integerToBritishWords(wholeValue)} point ${[...decimal]
        .map((digit) => SMALL_NUMBER_WORDS[Number(digit)])
        .join(' ')}`;
    }
    const value = Number(ungrouped);
    return Number.isSafeInteger(value) && value < 1_000_000
      ? integerToBritishWords(value)
      : ungrouped;
  });
}

function canonicalizeMathSpeech(text: string): string {
  return normalizeNumericTokens(
    text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\btravelers\b/g, 'travellers')
      .replace(/(\d[\d,]*)\s*[/⁄]\s*(\d[\d,]*)/g, '$1 over $2')
      .replace(/\bcm\s*(?:²|2)\b/g, ' square centimetres ')
      .replace(/\bm\s*(?:²|2)\b/g, ' square metres ')
      .replace(/\bcm\s*(?:³|3)\b/g, ' cubic centimetres ')
      .replace(/\bm\s*(?:³|3)\b/g, ' cubic metres ')
      .replace(/°\s*c\b/g, ' degrees celsius ')
      .replace(/°/g, ' degrees ')
      .replace(/\bkm\b/g, ' kilometres ')
      .replace(/\bcm\b/g, ' centimetres ')
      .replace(/\bmm\b/g, ' millimetres ')
      .replace(/\bm\b/g, ' metres ')
      .replace(/\bkg\b/g, ' kilograms ')
      .replace(/\bml\b/g, ' millilitres ')
      .replace(/\bg\b/g, ' grams ')
      .replace(/\bl\b/g, ' litres ')
      .replace(/\bmin\b/g, ' minutes ')
      .replace(/\bhrs?\b/g, ' hours ')
      .replace(/\bsecs?\b/g, ' seconds ')
      .replace(/\bkilometers?\b/g, ' kilometres ')
      .replace(/\bcentimeters?\b/g, ' centimetres ')
      .replace(/\bmillimeters?\b/g, ' millimetres ')
      .replace(/\bmeters?\b/g, ' metres ')
      .replace(/\bkilograms?\b/g, ' kilograms ')
      .replace(/\bmilliliters?\b/g, ' millilitres ')
      .replace(/\bliters?\b/g, ' litres ')
      .replace(/%/g, ' per cent ')
      .replace(/≥|>=/g, ' is greater than or equal to ')
      .replace(/≤|<=/g, ' is less than or equal to ')
      .replace(/≠/g, ' is not equal to ')
      .replace(/≈/g, ' is approximately equal to ')
      .replace(/×|\*/g, ' times ')
      .replace(/÷/g, ' divided by ')
      .replace(/=/g, ' equals ')
      .replace(/→|->|=>/g, ' to ')
      .replace(/[<>]/g, (symbol) =>
        symbol === '<' ? ' is less than ' : ' is greater than ',
      )
      .replace(/[−–—]/g, ' minus ')
      .replace(/\bminus\s+(?=\d)/g, 'minus ')
      .replace(/[^\p{L}\p{N}\s,.]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface RealtimeSocket {
  accept: WebSocket['accept'];
  send: WebSocket['send'];
  close: WebSocket['close'];
  addEventListener: WebSocket['addEventListener'];
  removeEventListener: WebSocket['removeEventListener'];
}

interface WebSocketUpgradeResponse {
  webSocket?: RealtimeSocket | null;
}

interface RealtimeEvent {
  type?: unknown;
  delta?: unknown;
  transcript?: unknown;
  response?: { status?: unknown };
  error?: { code?: unknown; message?: unknown };
}

class RealtimeRateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super('Realtime API rate limit reached');
  }
}

class AudioTranscriptMismatchError extends Error {
  constructor(readonly transcript: string) {
    super('Independent transcription did not match the authored cue.');
  }
}

function pcm16ToWavBase64(chunks: readonly Uint8Array[]): string {
  const pcmLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  if (pcmLength === 0 || pcmLength + 44 > MAX_WAV_BYTES) {
    throw new Error('Realtime audio exceeded the supported WAV size.');
  }
  const wav = new Uint8Array(44 + pcmLength);
  const view = new DataView(wav.buffer);
  const writeAscii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      wav[offset + i] = value.charCodeAt(i);
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, REALTIME_SAMPLE_RATE, true);
  view.setUint32(28, REALTIME_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, pcmLength, true);

  let offset = 44;
  for (const chunk of chunks) {
    wav.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let binary = '';
  const sliceSize = 0x8000;
  for (let i = 0; i < wav.length; i += sliceSize) {
    binary += String.fromCharCode(...wav.subarray(i, i + sliceSize));
  }
  return btoa(binary);
}

async function requestRealtimeAudio(
  services: TtsServices,
  args: {
    apiKey: string;
    model: string;
    voice: VoiceName;
    text: string;
    instructions: string;
    signal: AbortSignal;
  },
): Promise<{ audioBase64: string; transcript: string }> {
  const upstream = await services.fetcher(
    `https://api.openai.com/v1/realtime?model=${encodeURIComponent(args.model)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${args.apiKey}`,
        Upgrade: 'websocket',
      },
      signal: args.signal,
    },
  );

  if (upstream.status === 429) {
    throw new RealtimeRateLimitError(
      parseRetryAfterSeconds(
        upstream.headers.get('Retry-After'),
        services.now(),
      ),
    );
  }

  const socket = (upstream as unknown as WebSocketUpgradeResponse).webSocket;
  if (!socket) {
    throw new Error(`Realtime WebSocket upgrade failed (${upstream.status}).`);
  }

  return new Promise((resolve, reject) => {
    const audioChunks: Uint8Array[] = [];
    let transcript = '';
    let sessionConfigured = false;
    let settled = false;

    const cleanup = () => {
      args.signal.removeEventListener('abort', onAbort);
      socket.removeEventListener('message', onMessage);
      socket.removeEventListener('close', onClose);
      socket.removeEventListener('error', onSocketError);
      try {
        socket.close(1000, 'Narration complete');
      } catch {
        // The provider may already have closed its response socket.
      }
    };

    const finish = (
      error?: Error,
      result?: { audioBase64: string; transcript: string },
    ) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else if (result) resolve(result);
      else reject(new Error('Realtime response completed without audio.'));
    };

    const onAbort = () =>
      finish(new Error('Realtime request timed out or was cancelled.'));
    const onClose = () =>
      finish(new Error('Realtime socket closed before narration completed.'));
    const onSocketError = () => finish(new Error('Realtime socket failed.'));

    const onMessage = (message: MessageEvent) => {
      if (typeof message.data !== 'string') {
        finish(new Error('Realtime provider returned a non-text event.'));
        return;
      }

      let event: RealtimeEvent;
      try {
        event = JSON.parse(message.data) as RealtimeEvent;
      } catch {
        finish(new Error('Realtime provider returned malformed event data.'));
        return;
      }

      if (event.type === 'session.created') {
        socket.send(
          JSON.stringify({
            type: 'session.update',
            session: {
              type: 'realtime',
              model: args.model,
              output_modalities: ['audio'],
              audio: {
                output: {
                  format: {
                    type: AUDIO_FORMAT,
                    rate: REALTIME_SAMPLE_RATE,
                  },
                  voice: args.voice,
                },
              },
              instructions: args.instructions,
            },
          }),
        );
        return;
      }

      if (event.type === 'session.updated' && !sessionConfigured) {
        sessionConfigured = true;
        socket.send(
          JSON.stringify({
            type: 'conversation.item.create',
            item: {
              type: 'message',
              role: 'user',
              content: [{ type: 'input_text', text: args.text }],
            },
          }),
        );
        socket.send(
          JSON.stringify({
            type: 'response.create',
            response: { output_modalities: ['audio'] },
          }),
        );
        return;
      }

      if (event.type === 'response.output_audio.delta') {
        if (typeof event.delta !== 'string') {
          finish(new Error('Realtime audio event did not contain a chunk.'));
          return;
        }
        const binary = atob(event.delta);
        const chunk = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          chunk[i] = binary.charCodeAt(i);
        }
        audioChunks.push(chunk);
        return;
      }

      if (event.type === 'response.output_audio_transcript.delta') {
        if (typeof event.delta === 'string') transcript += event.delta;
        return;
      }

      if (event.type === 'response.output_audio_transcript.done') {
        if (typeof event.transcript === 'string') transcript = event.transcript;
        return;
      }

      if (event.type === 'error') {
        const code = String(event.error?.code ?? '');
        if (code.includes('rate_limit')) {
          finish(new RealtimeRateLimitError(5));
        } else {
          finish(
            new Error(
              `Realtime provider rejected the narration request (${code || 'unknown'}).`,
            ),
          );
        }
        return;
      }

      if (event.type === 'response.done') {
        if (event.response?.status !== 'completed') {
          finish(new Error('Realtime response did not complete successfully.'));
          return;
        }
        try {
          finish(undefined, {
            audioBase64: pcm16ToWavBase64(audioChunks),
            transcript,
          });
        } catch (error) {
          finish(
            error instanceof Error
              ? error
              : new Error('Invalid Realtime audio.'),
          );
        }
      }
    };

    socket.addEventListener('message', onMessage);
    socket.addEventListener('close', onClose);
    socket.addEventListener('error', onSocketError);
    args.signal.addEventListener('abort', onAbort, { once: true });

    try {
      socket.accept?.();
    } catch {
      finish(new Error('Realtime WebSocket could not be accepted.'));
    }
  });
}

async function transcribeNarrationAudio(
  services: TtsServices,
  apiKey: string,
  audioBase64: string,
  signal: AbortSignal,
): Promise<string> {
  const binary = atob(audioBase64);
  const wavBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    wavBytes[i] = binary.charCodeAt(i);
  }
  const form = new FormData();
  form.append('model', 'gpt-transcribe');
  form.append(
    'file',
    new Blob([wavBytes.buffer], { type: 'audio/wav' }),
    'lesson-narration.wav',
  );
  const upstream = await services.fetcher(
    'https://api.openai.com/v1/audio/transcriptions',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal,
    },
  );
  if (upstream.status === 429) {
    throw new RealtimeRateLimitError(
      parseRetryAfterSeconds(
        upstream.headers.get('Retry-After'),
        services.now(),
      ),
    );
  }
  if (!upstream.ok) {
    throw new Error(`Speech transcription failed (${upstream.status}).`);
  }
  const payload = (await upstream.json()) as { text?: unknown };
  if (typeof payload.text !== 'string' || !payload.text.trim()) {
    throw new Error('Speech transcription response did not include text.');
  }
  return payload.text;
}

async function verifyNarrationTranscript(
  services: TtsServices,
  args: {
    apiKey: string;
    audioBase64: string;
    authoredText: string;
    signal: AbortSignal;
  },
): Promise<void> {
  const transcript = await transcribeNarrationAudio(
    services,
    args.apiKey,
    args.audioBase64,
    args.signal,
  );
  if (
    normalizeTranscript(transcript) !== normalizeTranscript(args.authoredText)
  ) {
    throw new AudioTranscriptMismatchError(transcript);
  }
}

async function verifyCachedNarrationOrRespond(
  services: TtsServices,
  args: { apiKey: string; audio: CachedAudio; cue: TimelineCue },
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    await verifyNarrationTranscript(services, {
      apiKey: args.apiKey,
      audioBase64: args.audio.audioBase64,
      authoredText: args.cue.text,
      signal: controller.signal,
    });
    return null;
  } catch (error) {
    if (error instanceof RealtimeRateLimitError) {
      return failureResponse(
        429,
        'RATE_LIMITED',
        'Upstream speech transcription rate limit reached.',
        error.retryAfterSeconds,
        { 'Retry-After': String(error.retryAfterSeconds) },
      );
    }
    return failureResponse(
      502,
      'UPSTREAM_FAILURE',
      error instanceof AudioTranscriptMismatchError
        ? `${error.message} Observed: ${error.transcript.slice(0, 180)}`
        : 'Independent narration verification failed.',
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parses a base64 WAV buffer and validates RIFF/WAVE fmt and data chunks,
 * byteRate consistency, and 0 < duration <= 60s, size <= 6 MiB.
 */
export function validateWavBase64(base64: string): {
  valid: boolean;
  durationSeconds?: number;
  reason?: string;
} {
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return { valid: false, reason: 'Invalid base64 audio' };
  }
  const len = binary.length;
  if (len < 44 || len > MAX_WAV_BYTES) {
    return { valid: false, reason: 'WAV byte length out of bounds' };
  }
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const str4 = (off: number) =>
    String.fromCharCode(
      bytes[off],
      bytes[off + 1],
      bytes[off + 2],
      bytes[off + 3],
    );

  if (str4(0) !== 'RIFF' || str4(8) !== 'WAVE') {
    return { valid: false, reason: 'Missing RIFF/WAVE header' };
  }
  const riffSize = view.getUint32(4, true);
  // OpenAI returns streaming WAVs with the RIFF and data lengths set to the
  // unsigned 32-bit sentinel. In that case, the complete response body is the
  // authoritative boundary; ordinary declared sizes remain strictly checked.
  if (riffSize !== 0xffffffff && riffSize + 8 > len) {
    return { valid: false, reason: 'RIFF chunk size overflows buffer' };
  }

  let offset = 12;
  let fmtFound = false;
  let dataFound = false;
  let byteRate = 0;
  let dataBytes = 0;

  while (offset + 8 <= len) {
    const chunkId = str4(offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const payloadStart = offset + 8;
    if (chunkSize === 0xffffffff) {
      if (chunkId !== 'data' || !fmtFound) {
        return {
          valid: false,
          reason: `Invalid unknown-size ${chunkId} chunk`,
        };
      }
      dataBytes = len - payloadStart;
      dataFound = dataBytes > 0;
      offset = len;
      break;
    }
    if (payloadStart + chunkSize > len) {
      return { valid: false, reason: `Chunk ${chunkId} overflows buffer` };
    }
    if (chunkId === 'fmt ') {
      if (chunkSize < 16) {
        return { valid: false, reason: 'fmt chunk too small' };
      }
      const channels = view.getUint16(payloadStart + 2, true);
      const sampleRate = view.getUint32(payloadStart + 4, true);
      byteRate = view.getUint32(payloadStart + 8, true);
      const bitsPerSample = view.getUint16(payloadStart + 14, true);
      if (
        channels === 0 ||
        sampleRate === 0 ||
        bitsPerSample === 0 ||
        byteRate !== sampleRate * channels * (bitsPerSample / 8)
      ) {
        return { valid: false, reason: 'WAV fmt byteRate mismatch' };
      }
      fmtFound = true;
    } else if (chunkId === 'data') {
      dataBytes = chunkSize;
      dataFound = true;
    }
    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  if (!fmtFound || !dataFound || byteRate <= 0 || dataBytes <= 0) {
    return { valid: false, reason: 'Missing fmt or data chunk' };
  }
  const durationSeconds = dataBytes / byteRate;
  if (
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    durationSeconds > 60
  ) {
    return { valid: false, reason: 'WAV duration outside (0, 60s]' };
  }
  return { valid: true, durationSeconds };
}

export function analyzeWavQuality(base64: string): {
  valid: boolean;
  rmsLevel?: number;
  peakLevel?: number;
  clippedSampleRatio?: number;
  reason?: string;
} {
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return { valid: false, reason: 'Invalid base64 audio' };
  }
  if (binary.length < 44 || binary.length > MAX_WAV_BYTES) {
    return { valid: false, reason: 'WAV byte length out of bounds' };
  }

  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const readAscii = (offset: number) =>
    String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
  if (readAscii(0) !== 'RIFF' || readAscii(8) !== 'WAVE') {
    return { valid: false, reason: 'Missing RIFF/WAVE header' };
  }

  let formatCode = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataBytes = 0;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkId = readAscii(offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const payloadStart = offset + 8;
    if (chunkSize === 0xffffffff) {
      if (chunkId !== 'data' || formatCode === 0) {
        return {
          valid: false,
          reason: `Invalid unknown-size ${chunkId} chunk`,
        };
      }
      dataOffset = payloadStart;
      dataBytes = bytes.length - payloadStart;
      break;
    }
    if (payloadStart + chunkSize > bytes.length) {
      return { valid: false, reason: `Chunk ${chunkId} overflows buffer` };
    }
    if (chunkId === 'fmt ' && chunkSize >= 16) {
      formatCode = view.getUint16(payloadStart, true);
      channels = view.getUint16(payloadStart + 2, true);
      sampleRate = view.getUint32(payloadStart + 4, true);
      bitsPerSample = view.getUint16(payloadStart + 14, true);
    } else if (chunkId === 'data') {
      dataOffset = payloadStart;
      dataBytes = chunkSize;
    }
    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  if (
    formatCode !== 1 ||
    channels !== 1 ||
    sampleRate !== REALTIME_SAMPLE_RATE ||
    bitsPerSample !== 16 ||
    dataOffset < 0 ||
    dataBytes < 2 ||
    dataBytes % 2 !== 0
  ) {
    return {
      valid: false,
      reason: 'Expected mono 24 kHz PCM16 Realtime audio.',
    };
  }

  const sampleCount = dataBytes / 2;
  let sumSquares = 0;
  let peak = 0;
  let clippedSamples = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const sample = view.getInt16(dataOffset + i * 2, true);
    const absolute = Math.abs(sample);
    sumSquares += sample * sample;
    peak = Math.max(peak, absolute);
    if (absolute >= 32760) clippedSamples += 1;
  }

  const rmsLevel = Math.sqrt(sumSquares / sampleCount) / 32768;
  const peakLevel = peak / 32768;
  const clippedSampleRatio = clippedSamples / sampleCount;
  if (rmsLevel < 0.003 || peakLevel < 0.015) {
    return {
      valid: false,
      rmsLevel,
      peakLevel,
      clippedSampleRatio,
      reason: 'Narration audio is nearly silent.',
    };
  }
  if (clippedSampleRatio > 0.005 || peakLevel >= 1) {
    return {
      valid: false,
      rmsLevel,
      peakLevel,
      clippedSampleRatio,
      reason: 'Narration audio is clipped.',
    };
  }
  return { valid: true, rmsLevel, peakLevel, clippedSampleRatio };
}

function parseRetryAfterSeconds(header: string | null, nowMs: number): number {
  if (!header) return 5;
  const trimmed = header.trim();
  if (/^\d+$/.test(trimmed)) {
    return Math.max(1, Math.min(60, Number(trimmed)));
  }
  const ms = Date.parse(trimmed);
  if (Number.isFinite(ms)) {
    return Math.max(1, Math.min(60, Math.round((ms - nowMs) / 1000)));
  }
  return 5;
}

async function runWithProviderSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeProviderCalls >= MAX_CONCURRENT_PROVIDER_CALLS) {
    await new Promise<void>((resolve) => providerWaiters.push(resolve));
  } else {
    activeProviderCalls += 1;
  }
  try {
    return await fn();
  } finally {
    const next = providerWaiters.shift();
    if (next) next();
    else activeProviderCalls -= 1;
  }
}

export async function handleTts(
  request: Request,
  services: TtsServices,
): Promise<Response> {
  const rawBody = await readBoundedBody(request);
  if (rawBody === null) {
    return failureResponse(
      400,
      'BAD_REQUEST',
      'Request body exceeds 2048-byte limit.',
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return failureResponse(400, 'BAD_REQUEST', 'Malformed JSON body.');
  }

  const req = validateTtsRequestBody(json);
  if (!req) {
    return failureResponse(400, 'BAD_REQUEST', 'Invalid TTS request payload.');
  }

  // Authenticate preparation independently from Origin
  const authHeader = request.headers.get('authorization') ?? '';
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const prewarmSecret = services.bindings.TTS_PREWARM_KEY?.trim() ?? '';
  const isPrewarm = Boolean(
    prewarmSecret &&
    bearerMatch &&
    constantTimeEqual(bearerMatch[1].trim(), prewarmSecret),
  );

  if (!isPrewarm) {
    const originHeader = request.headers.get('origin');
    if (originHeader) {
      try {
        const reqOrigin = new URL(request.url).origin;
        if (new URL(originHeader).origin !== reqOrigin) {
          return failureResponse(
            400,
            'BAD_REQUEST',
            'Cross-origin public TTS requests are not allowed.',
          );
        }
      } catch {
        return failureResponse(400, 'BAD_REQUEST', 'Invalid Origin header.');
      }
    }
  }

  let lesson: LessonDefinition;
  try {
    lesson = await services.getLesson(req.lessonId);
  } catch {
    return failureResponse(
      404,
      'NOT_FOUND',
      `Lesson ${req.lessonId} not found.`,
    );
  }

  if (lesson.contentVersion !== req.contentVersion) {
    return failureResponse(
      409,
      'VERSION_MISMATCH',
      `Lesson version mismatch: expected ${lesson.contentVersion}.`,
    );
  }

  const cue = lesson.cues.find((c) => c.id === req.cueId);
  if (!cue) {
    return failureResponse(
      404,
      'NOT_FOUND',
      `Cue ${req.cueId} not found in ${req.lessonId}.`,
    );
  }

  const model: string =
    services.bindings.OPENAI_AUDIO_MODEL?.trim() || DEFAULT_AUDIO_MODEL;
  if (!/^gpt-realtime(?:-[a-zA-Z0-9][a-zA-Z0-9._-]{0,63})?$/.test(model)) {
    return failureResponse(
      503,
      'UPSTREAM_FAILURE',
      'OPENAI_AUDIO_MODEL must name a compatible OpenAI Realtime audio model.',
    );
  }
  const styleInstruction = STYLE_BY_TONE[cue.style];
  const contentHash = await sha256HexAsync(
    JSON.stringify({
      provider: 'openai-realtime-v1',
      model,
      voice: req.voice,
      locale: AUDIO_LOCALE,
      format: AUDIO_FORMAT,
      lessonId: req.lessonId,
      contentVersion: req.contentVersion,
      cueId: req.cueId,
      text: cue.text,
      style: styleInstruction,
    }),
  );
  const cacheKey = `tts:v4:${contentHash}`;
  const apiKey = services.bindings.OPENAI_API_KEY?.trim() ?? '';
  const verifyAudioTranscript =
    isPrewarm &&
    request.headers.get('x-tts-verify-transcript')?.trim().toLowerCase() ===
      'true';
  if (verifyAudioTranscript && !apiKey) {
    return failureResponse(
      503,
      'NOT_PREPARED',
      'OPENAI_API_KEY is required for independent narration verification.',
    );
  }

  // 1. Memory LRU lookup
  const memHit = getFromMemory(cacheKey);
  if (memHit) {
    if (verifyAudioTranscript) {
      const verificationFailure = await verifyCachedNarrationOrRespond(
        services,
        { apiKey, audio: memHit, cue },
      );
      if (verificationFailure) return verificationFailure;
    }
    return successResponse(memHit, true);
  }

  // 2. KV lookup BEFORE requiring OPENAI_API_KEY
  let kvFailed = false;
  try {
    const kvValue = await services.bindings.TTS_AUDIO_CACHE.get(cacheKey);
    if (kvValue) {
      const kvHit = parseCachedAudio(
        kvValue,
        cue,
        req.voice,
        model,
        contentHash,
      );
      if (kvHit) {
        rememberInMemory(cacheKey, kvHit);
        if (verifyAudioTranscript) {
          const verificationFailure = await verifyCachedNarrationOrRespond(
            services,
            { apiKey, audio: kvHit, cue },
          );
          if (verificationFailure) return verificationFailure;
        }
        return successResponse(kvHit, true);
      }
    }
  } catch {
    kvFailed = true;
  }

  // Public requests (and KV failures on public requests) NEVER trigger paid generation
  if (!isPrewarm) {
    return failureResponse(
      503,
      'NOT_PREPARED',
      kvFailed
        ? 'Narration cache temporarily unavailable.'
        : 'Prepared narration audio is not cached for this cue yet.',
    );
  }

  if (!apiKey) {
    return failureResponse(
      503,
      'NOT_PREPARED',
      'OPENAI_API_KEY is not configured for narration preparation.',
    );
  }

  // Deduplicate concurrent generation in this isolate
  const pending = inflightRequests.get(cacheKey);
  if (pending) {
    return (await pending).clone();
  }

  const generationPromise = runWithProviderSlot(async (): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
    const instructions = [
      'You are a professional, warm and clear primary mathematics teacher for children aged 10 to 11.',
      'Speak with natural British English pronunciation at a measured teaching pace.',
      'Read the supplied lesson script exactly once, word for word and in the same order.',
      'Do not answer questions in the script. Do not paraphrase, add, remove, explain, greet, or comment.',
      'Pronounce mathematical expressions, fractions, decimals, percentages, equations, and measurement units clearly and accurately.',
      styleInstruction,
    ].join(' ');

    try {
      const audio = await requestRealtimeAudio(services, {
        apiKey,
        model,
        voice: req.voice,
        text: cue.text,
        instructions,
        signal: controller.signal,
      });

      const wavCheck = validateWavBase64(audio.audioBase64);
      if (!wavCheck.valid) {
        return failureResponse(
          502,
          'UPSTREAM_FAILURE',
          `Invalid WAV payload: ${wavCheck.reason}`,
        );
      }
      const qualityCheck = analyzeWavQuality(audio.audioBase64);
      if (!qualityCheck.valid) {
        return failureResponse(
          502,
          'UPSTREAM_FAILURE',
          `Narration audio failed quality checks: ${qualityCheck.reason}`,
        );
      }

      if (
        !audio.transcript.trim() ||
        normalizeTranscript(audio.transcript) !== normalizeTranscript(cue.text)
      ) {
        return failureResponse(
          502,
          'UPSTREAM_FAILURE',
          'Returned audio transcript did not match authored cue text.',
        );
      }

      if (verifyAudioTranscript) {
        await verifyNarrationTranscript(services, {
          apiKey,
          audioBase64: audio.audioBase64,
          authoredText: cue.text,
          signal: controller.signal,
        });
      }

      const generated: CachedAudio = {
        audioBase64: audio.audioBase64,
        transcript: audio.transcript,
        durationMs: Math.round((wavCheck.durationSeconds ?? 0) * 1000),
        voiceName: req.voice,
        model,
        contentHash,
        byteLength: audio.audioBase64.length,
      };
      rememberInMemory(cacheKey, generated);
      try {
        await services.bindings.TTS_AUDIO_CACHE.put(
          cacheKey,
          JSON.stringify(generated),
          {
            expirationTtl: KV_TTL_SECONDS,
          },
        );
      } catch {
        // Memory cache retains valid audio even if KV write fails during prewarm
      }

      return successResponse(generated, false);
    } catch (error) {
      if (isPrewarm) {
        const detail =
          error instanceof Error
            ? `${error.name}: ${error.message}`
            : 'Unknown';
        console.error(
          'Narration prewarm provider failure',
          detail.slice(0, 200),
        );
      }
      if (error instanceof RealtimeRateLimitError) {
        return failureResponse(
          429,
          'RATE_LIMITED',
          'Upstream TTS rate limit reached.',
          error.retryAfterSeconds,
          { 'Retry-After': String(error.retryAfterSeconds) },
        );
      }
      if (error instanceof AudioTranscriptMismatchError) {
        return failureResponse(
          502,
          'UPSTREAM_FAILURE',
          isPrewarm
            ? `${error.message} Observed: ${error.transcript.slice(0, 180)}`
            : 'Independent audio transcription did not match authored cue text.',
        );
      }
      const providerMessage =
        error instanceof Error ? ` ${error.message.slice(0, 160)}` : '';
      return failureResponse(
        502,
        'UPSTREAM_FAILURE',
        isPrewarm
          ? `TTS provider request failed or timed out.${providerMessage}`
          : verifyAudioTranscript
            ? 'Narration generation or independent transcription failed or timed out.'
            : 'TTS provider request failed or timed out.',
      );
    } finally {
      clearTimeout(timer);
      inflightRequests.delete(cacheKey);
    }
  });

  inflightRequests.set(cacheKey, generationPromise);
  return (await generationPromise).clone();
}
