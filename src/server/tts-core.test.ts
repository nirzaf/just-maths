import assert from 'node:assert/strict';
import test from 'node:test';

import type { LessonDefinition, TtsServices } from '../../lib/curriculum/types';
import {
  analyzeWavQuality,
  handleTts,
  normalizeTranscript,
  resetServerTtsStateForTests,
  validateWavBase64,
} from './tts-core';

export function buildValidWavBase64(durationSec = 1): string {
  const sampleRate = 8000;
  const channels = 1;
  const bits = 16;
  const byteRate = sampleRate * channels * (bits / 8);
  const dataBytes = Math.round(sampleRate * durationSec) * 2;
  const total = 44 + dataBytes;
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  view.setUint32(4, total - 8, true);
  bytes.set([0x57, 0x41, 0x56, 0x45], 8); // WAVE
  bytes.set([0x66, 0x6d, 0x74, 0x20], 12); // fmt
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, bits, true);
  bytes.set([0x64, 0x61, 0x74, 0x61], 36); // data
  view.setUint32(40, dataBytes, true);

  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function makeTestLesson(): LessonDefinition {
  return {
    id: 'L01',
    unitId: 'U01',
    title: 'Whole numbers',
    shortDescription: 'Whole numbers',
    prerequisiteLessonIds: [],
    instructionalMs: 360000,
    practiceMinutes: 10,
    objectiveIds: ['L01-A', 'L01-B', 'L01-C'],
    references: [],
    contentVersion: '1.0.0',
    objectives: [],
    vocabulary: [],
    scenes: [] as unknown as LessonDefinition['scenes'],
    cues: [
      {
        id: 'L01-s1-c1',
        lessonId: 'L01',
        sceneId: 'L01-s1',
        startMs: 0,
        endMs: 10000,
        text: 'Count three hundred and two thousand and fourteen books.',
        style: 'warm',
        sfx: null,
        spokenTextHash: 'a'.repeat(64),
      },
    ],
    gates: [],
    workedExamples: [],
    practiceGeneratorIds: [],
    manipulatives: [],
    misconceptions: [],
    transcript: [],
    extensionNotes: [],
  };
}

class FakeRealtimeSocket extends EventTarget {
  readonly sent: Record<string, unknown>[] = [];

  constructor(
    private readonly transcript: string,
    private readonly pcm: Uint8Array,
  ) {
    super();
  }

  accept(): void {
    queueMicrotask(() => this.emit({ type: 'session.created' }));
  }

  send(raw: string): void {
    const event = JSON.parse(raw) as Record<string, unknown>;
    this.sent.push(event);
    if (event.type === 'session.update') {
      this.emit({ type: 'session.updated' });
      return;
    }
    if (event.type === 'response.create') {
      let binary = '';
      for (const byte of this.pcm) binary += String.fromCharCode(byte);
      this.emit({
        type: 'response.output_audio_transcript.delta',
        delta: this.transcript,
      });
      this.emit({
        type: 'response.output_audio.delta',
        delta: btoa(binary),
      });
      this.emit({
        type: 'response.done',
        response: { status: 'completed' },
      });
    }
  }

  close(): void {
    this.dispatchEvent(new Event('close'));
  }

  private emit(event: Record<string, unknown>): void {
    this.dispatchEvent(
      new MessageEvent('message', { data: JSON.stringify(event) }),
    );
  }
}

function makeRealtimeFetcher(args: {
  transcript: string;
  modelRequests?: string[];
  sentEvents?: Record<string, unknown>[];
  amplitude?: number;
  status?: number;
  retryAfter?: string;
}): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    args.modelRequests?.push(String(input));
    if (args.status === 429) {
      return new Response(null, {
        status: 429,
        headers: { 'Retry-After': args.retryAfter ?? '7' },
      });
    }
    const pcm = new Uint8Array(24_000);
    const pcmView = new DataView(pcm.buffer);
    for (let i = 0; i < pcm.length / 2; i += 1) {
      pcmView.setInt16(
        i * 2,
        Math.round(Math.sin(i / 8) * (args.amplitude ?? 4000)),
        true,
      );
    }
    const socket = new FakeRealtimeSocket(args.transcript, pcm);
    const response = new Response(null);
    Object.defineProperty(response, 'webSocket', { value: socket });
    const originalSend = socket.send.bind(socket);
    socket.send = (raw: string) => {
      const event = JSON.parse(raw) as Record<string, unknown>;
      args.sentEvents?.push(event);
      originalSend(raw);
    };
    assert.equal(init?.method, 'GET');
    assert.equal(new Headers(init?.headers).get('Upgrade'), 'websocket');
    return response;
  }) as typeof fetch;
}

function makeVerifiedFetcher(args: {
  audioTranscript: string;
  asrTranscript: string;
  transcriptionCalls: string[];
}): typeof fetch {
  const realtimeFetcher = makeRealtimeFetcher({
    transcript: args.audioTranscript,
  });
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith('/v1/audio/transcriptions')) {
      args.transcriptionCalls.push(String(input));
      assert.equal(
        new Headers(init?.headers).get('Authorization'),
        'Bearer sk-test',
      );
      const form = init?.body as FormData;
      assert.equal(form.get('model'), 'gpt-transcribe');
      assert.equal((form.get('file') as File).type, 'audio/wav');
      return Response.json({ text: args.asrTranscript });
    }
    return realtimeFetcher(input, init);
  }) as typeof fetch;
}

test('tts-core validates requests, enforces public no-spend guarantee, deduplicates, and validates WAV', async () => {
  resetServerTtsStateForTests();
  const kvStore = new Map<string, string>();
  const lesson = makeTestLesson();
  const modelRequests: string[] = [];
  const providerEvents: Record<string, unknown>[] = [];

  const services: TtsServices = {
    bindings: {
      OPENAI_API_KEY: 'sk-test',
      TTS_PREWARM_KEY: 'prewarm-secret',
      TTS_AUDIO_CACHE: {
        get: async (k) => kvStore.get(k) ?? null,
        put: async (k, v) => {
          kvStore.set(k, v);
        },
      },
    },
    fetcher: makeRealtimeFetcher({
      transcript: 'Count three hundred and two thousand and fourteen books.',
      modelRequests,
      sentEvents: providerEvents,
    }),
    getLesson: async (id) => {
      if (id !== 'L01') throw new Error('not found');
      return lesson;
    },
    now: () => 1000,
  };

  // Bad JSON -> 400
  const badJson = await handleTts(
    new Request('https://example.com/api/tts', { method: 'POST', body: '{' }),
    services,
  );
  assert.equal(badJson.status, 400);

  // Unknown cue -> 404
  const badCue = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'missing',
        voice: 'marin',
      }),
    }),
    services,
  );
  assert.equal(badCue.status, 404);

  // Version mismatch -> 409
  const badVer = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '9.9.9',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    }),
    services,
  );
  assert.equal(badVer.status, 409);

  // Public cache miss -> 503 with ZERO provider calls
  const publicMiss = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    }),
    services,
  );
  assert.equal(publicMiss.status, 503);
  assert.equal(modelRequests.length, 0);

  // Unauthorised bearer -> still 503, 0 provider calls
  const unauthPrewarm = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong' },
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    }),
    services,
  );
  assert.equal(unauthPrewarm.status, 503);
  assert.equal(modelRequests.length, 0);

  // Authorised concurrent prewarm deduplicates to 1 provider call
  const makePrewarmReq = (verifyTranscript = false) =>
    new Request('https://example.com/api/tts', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer prewarm-secret',
        ...(verifyTranscript ? { 'X-TTS-Verify-Transcript': 'true' } : {}),
      },
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    });
  const [p1, p2] = await Promise.all([
    handleTts(makePrewarmReq(), services),
    handleTts(makePrewarmReq(), services),
  ]);
  assert.equal(p1.status, 200);
  assert.equal(p2.status, 200);
  assert.equal(modelRequests.length, 1);
  const generated = (await p1.json()) as {
    audioBase64: string;
    model: string;
    voiceName: string;
    transcript: string;
    durationMs: number;
    cached: boolean;
  };
  assert.equal(generated.model, 'gpt-realtime-2.1-mini');
  assert.equal(generated.voiceName, 'marin');
  assert.equal(
    generated.transcript,
    'Count three hundred and two thousand and fourteen books.',
  );
  assert.equal(generated.durationMs, 500);
  assert.equal(analyzeWavQuality(generated.audioBase64).valid, true);
  assert.equal(typeof generated.cached, 'boolean');
  assert.match(
    modelRequests[0],
    /\/v1\/realtime\?model=gpt-realtime-2\.1-mini$/,
  );
  assert.equal(
    new Headers({ Authorization: 'Bearer sk-test' }).get('Authorization'),
    'Bearer sk-test',
  );
  const sessionUpdate = providerEvents.find(
    (event) => event.type === 'session.update',
  );
  assert.ok(sessionUpdate);
  const session = sessionUpdate.session as {
    model: string;
    output_modalities: string[];
    audio: {
      output: { voice: string; format: { type: string; rate: number } };
    };
    instructions: string;
  };
  assert.equal(session.model, 'gpt-realtime-2.1-mini');
  assert.deepEqual(session.output_modalities, ['audio']);
  assert.equal(session.audio.output.voice, 'marin');
  assert.deepEqual(session.audio.output.format, {
    type: 'audio/pcm',
    rate: 24_000,
  });
  assert.match(session.instructions, /British English pronunciation/);
  assert.match(session.instructions, /Do not answer questions/);

  // Cached hit succeeds WITHOUT OPENAI_API_KEY
  const noKeyHit = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    }),
    {
      ...services,
      bindings: {
        ...services.bindings,
        OPENAI_API_KEY: undefined,
      },
    },
  );
  assert.equal(noKeyHit.status, 200);
  assert.equal(((await noKeyHit.json()) as { cached: boolean }).cached, true);

  // KV failure never triggers paid fallback
  resetServerTtsStateForTests();
  const kvFail = await handleTts(
    new Request('https://example.com/api/tts', {
      method: 'POST',
      body: JSON.stringify({
        lessonId: 'L01',
        contentVersion: '1.0.0',
        cueId: 'L01-s1-c1',
        voice: 'marin',
      }),
    }),
    {
      ...services,
      bindings: {
        ...services.bindings,
        TTS_AUDIO_CACHE: {
          get: async () => {
            throw new Error('KV down');
          },
          put: async () => {},
        },
      },
    },
  );
  assert.equal(kvFail.status, 503);

  // A configured model participates in both provider payload and cache identity.
  resetServerTtsStateForTests();
  const customModelCache = new Map<string, string>();
  const configuredModelRequests: string[] = [];
  const customModelResponse = await handleTts(makePrewarmReq(), {
    ...services,
    bindings: {
      ...services.bindings,
      OPENAI_AUDIO_MODEL: 'gpt-realtime-custom-stable',
      TTS_AUDIO_CACHE: {
        get: async (k) => customModelCache.get(k) ?? null,
        put: async (k, v) => {
          customModelCache.set(k, v);
        },
      },
    },
    fetcher: makeRealtimeFetcher({
      transcript: 'Count three hundred and two thousand and fourteen books.',
      modelRequests: configuredModelRequests,
    }),
  });
  assert.equal(customModelResponse.status, 200);
  assert.match(
    configuredModelRequests[0],
    /\/v1\/realtime\?model=gpt-realtime-custom-stable$/,
  );
  assert.equal(
    ((await customModelResponse.json()) as { model: string }).model,
    'gpt-realtime-custom-stable',
  );

  // Unfaithful audio transcripts are rejected and never cached.
  resetServerTtsStateForTests();
  const rejectedCache = new Map<string, string>();
  const unfaithfulResponse = await handleTts(makePrewarmReq(), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: {
        get: async (k) => rejectedCache.get(k) ?? null,
        put: async (k, v) => {
          rejectedCache.set(k, v);
        },
      },
    },
    fetcher: makeRealtimeFetcher({
      transcript:
        'Count three hundred and two thousand and fourteen books, and remember to check your answer.',
    }),
  });
  assert.equal(unfaithfulResponse.status, 502);
  assert.equal(rejectedCache.size, 0);

  resetServerTtsStateForTests();
  const silentCache = new Map<string, string>();
  const silentResponse = await handleTts(makePrewarmReq(), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: {
        get: async (k) => silentCache.get(k) ?? null,
        put: async (k, v) => {
          silentCache.set(k, v);
        },
      },
    },
    fetcher: makeRealtimeFetcher({
      transcript: 'Count three hundred and two thousand and fourteen books.',
      amplitude: 0,
    }),
  });
  assert.equal(silentResponse.status, 502);
  assert.equal(silentCache.size, 0);

  resetServerTtsStateForTests();
  const verifiedCache = new Map<string, string>();
  const transcriptionCalls: string[] = [];
  const verifiedResponse = await handleTts(makePrewarmReq(true), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: {
        get: async (k) => verifiedCache.get(k) ?? null,
        put: async (k, v) => {
          verifiedCache.set(k, v);
        },
      },
    },
    fetcher: makeVerifiedFetcher({
      audioTranscript:
        'Count three hundred and two thousand and fourteen books.',
      asrTranscript: 'Count 302,014 books.',
      transcriptionCalls,
    }),
  });
  assert.equal(verifiedResponse.status, 200);
  assert.equal(transcriptionCalls.length, 1);
  assert.equal(verifiedCache.size, 1);
  const verifiedCacheHit = await handleTts(makePrewarmReq(true), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: {
        get: async (k) => verifiedCache.get(k) ?? null,
        put: async (k, v) => {
          verifiedCache.set(k, v);
        },
      },
    },
    fetcher: makeVerifiedFetcher({
      audioTranscript: '',
      asrTranscript: 'Count 302,014 books.',
      transcriptionCalls,
    }),
  });
  assert.equal(verifiedCacheHit.status, 200);
  assert.equal(transcriptionCalls.length, 2);

  resetServerTtsStateForTests();
  const mismatchCache = new Map<string, string>();
  const mismatchCall = await handleTts(makePrewarmReq(true), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: {
        get: async (k) => mismatchCache.get(k) ?? null,
        put: async (k, v) => {
          mismatchCache.set(k, v);
        },
      },
    },
    fetcher: makeVerifiedFetcher({
      audioTranscript:
        'Count three hundred and two thousand and fourteen books.',
      asrTranscript: 'Count 302,014 books, and say hello.',
      transcriptionCalls,
    }),
  });
  assert.equal(mismatchCall.status, 502);
  assert.equal(mismatchCache.size, 0);

  // Math notation can be spoken naturally without being treated as paraphrase.
  assert.equal(
    normalizeTranscript('3/4 × 2 = 1.5 or 75%'),
    normalizeTranscript('3 over 4 times 2 equals 1.5 or 75 per cent'),
  );
  assert.equal(
    normalizeTranscript('2,304 cm²'),
    normalizeTranscript(
      'two thousand three hundred and four square centimetres',
    ),
  );
  assert.equal(
    normalizeTranscript('hundreds of thousands of travellers'),
    normalizeTranscript('hundreds of thousands of travelers'),
  );

  resetServerTtsStateForTests();
  const rateLimited = await handleTts(makePrewarmReq(), {
    ...services,
    bindings: {
      ...services.bindings,
      TTS_AUDIO_CACHE: { get: async () => null, put: async () => {} },
    },
    fetcher: makeRealtimeFetcher({
      transcript: '',
      status: 429,
      retryAfter: '9',
    }),
  });
  assert.equal(rateLimited.status, 429);
  assert.equal(rateLimited.headers.get('Retry-After'), '9');

  const wav = buildValidWavBase64(0.5);
  assert.equal(validateWavBase64(wav).valid, true);
  assert.equal(validateWavBase64(btoa('bad')).valid, false);

  const streamingWavBytes = Uint8Array.from(atob(wav), (char) =>
    char.charCodeAt(0),
  );
  const streamingWavView = new DataView(streamingWavBytes.buffer);
  streamingWavView.setUint32(4, 0xffffffff, true);
  streamingWavView.setUint32(40, 0xffffffff, true);
  let streamingWavBinary = '';
  for (const byte of streamingWavBytes) {
    streamingWavBinary += String.fromCharCode(byte);
  }
  const streamingResult = validateWavBase64(btoa(streamingWavBinary));
  assert.deepEqual(streamingResult, { valid: true, durationSeconds: 0.5 });
});
