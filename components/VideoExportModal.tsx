'use client';

import React, { useState, useRef } from 'react';
import {
  Download,
  Film,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  Volume2,
} from 'lucide-react';
import {
  formatTimecode,
  NARRATION_CUES,
  type LessonScene,
} from '@/lib/lesson-timeline';
import type {
  AudioStudioSettings,
  LessonAudioEngine,
} from '@/lib/audio-engine';

interface VideoExportModalProps {
  open: boolean;
  onClose: () => void;
  activeScene: LessonScene;
  svgRef: React.RefObject<SVGSVGElement | null>;
  audioSettings: AudioStudioSettings;
  audioEngineRef: React.RefObject<LessonAudioEngine | null>;
  onSeekToTime: (t: number) => void;
  onPausePlayback: () => void;
}

/**
 * Deterministic client-side HyperFrames WebM video exporter with synchronized OpenAI TTS narration.
 * Synthesizes & decodes OpenAI TTS WAV clips for the export range, routes them through a Web Audio
 * MediaStreamDestination, and records real-time 1280×720 HD video + Opus audio into a single `.webm` file.
 */
export function VideoExportModal({
  open,
  onClose,
  activeScene,
  svgRef,
  audioSettings,
  audioEngineRef,
  onSeekToTime,
  onPausePlayback,
}: VideoExportModalProps) {
  const [scope, setScope] = useState<'scene' | 'preview'>('scene');
  const [fps, setFps] = useState<number>(15);
  const [includeNarration, setIncludeNarration] = useState<boolean>(true);
  const [exporting, setExporting] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<string>(
    'Rendering HyperFrames...',
  );
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cancelRef = useRef(false);

  if (!open) return null;

  const startSec = scope === 'scene' ? activeScene.startSec : 0;
  const endSec = scope === 'scene' ? activeScene.endSec : 18;
  const durationSec = Math.max(1, endSec - startSec);
  const rangeCues = NARRATION_CUES.filter(
    (c) => c.endSec > startSec && c.startSec < endSec,
  );

  const pickMimeType = (withAudio: boolean): string => {
    const candidates = withAudio
      ? [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ]
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return (
      candidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm'
    );
  };

  const handleStartExport = async () => {
    setErrorMsg(null);
    setStatusMessage(null);

    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      setErrorMsg(
        'Video recording (MediaRecorder) is not supported in this browser.',
      );
      return;
    }

    onPausePlayback();
    setExporting(true);
    setProgressPct(0);
    setPhaseLabel('Preparing export...');
    cancelRef.current = false;

    let exportAudioCtx: AudioContext | null = null;
    const scheduledSources: AudioBufferSourceNode[] = [];

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize 2D export canvas.');
      }

      const speed = audioSettings.voiceSpeed || 1;
      const realDurationSec = durationSec / speed;

      // Step 1: Synthesize & decode OpenAI TTS audio clips for the selected range
      const decodedClips: {
        buffer: AudioBuffer;
        delaySec: number;
        offsetSec: number;
      }[] = [];

      let audioTrackAttached = false;
      let audioDest: MediaStreamAudioDestinationNode | null = null;

      if (includeNarration && rangeCues.length > 0) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;

        if (AudioCtx) {
          exportAudioCtx = new AudioCtx();
          if (exportAudioCtx.state === 'suspended') {
            await exportAudioCtx.resume();
          }
          audioDest = exportAudioCtx.createMediaStreamDestination();

          for (let i = 0; i < rangeCues.length; i++) {
            if (cancelRef.current) break;
            const cue = rangeCues[i];
            setPhaseLabel(
              `Synthesizing OpenAI TTS narration (${i + 1}/${rangeCues.length})...`,
            );
            setProgressPct(Math.round(((i + 0.5) / rangeCues.length) * 28));

            const engine = audioEngineRef.current;
            let wavBuffer: ArrayBuffer | null = null;
            let fetchErr: string | null = null;

            if (engine) {
              const res = await engine.fetchOpenAIWavBuffer(
                cue.id,
                cue.text,
                cue.sceneId,
                audioSettings,
                cue.voiceStyle,
              );
              wavBuffer = res.wavBuffer;
              fetchErr = res.error;
            }

            if (cancelRef.current) break;

            if (!wavBuffer) {
              throw new Error(
                fetchErr ||
                  'Unable to synthesize OpenAI TTS audio for video export.',
              );
            }

            const audioBuffer = await exportAudioCtx.decodeAudioData(
              wavBuffer.slice(0),
            );
            const delaySec = Math.max(0, (cue.startSec - startSec) / speed);
            const offsetSec = Math.max(0, (startSec - cue.startSec) / speed);

            decodedClips.push({
              buffer: audioBuffer,
              delaySec,
              offsetSec,
            });
          }

          if (decodedClips.length > 0 && audioDest) {
            audioTrackAttached = true;
          }
        }
      }

      if (cancelRef.current) return;

      // Step 2: Combine HD Canvas video stream + OpenAI TTS Web Audio stream
      const canvasStream = canvas.captureStream(fps);
      const combinedTracks: MediaStreamTrack[] = [
        ...canvasStream.getVideoTracks(),
      ];
      if (audioTrackAttached && audioDest) {
        combinedTracks.push(...audioDest.stream.getAudioTracks());
      }

      const combinedStream = new MediaStream(combinedTracks);
      const mimeType = pickMimeType(audioTrackAttached);
      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
        ...(audioTrackAttached ? { audioBitsPerSecond: 128_000 } : {}),
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const stopped = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      // Helper to paint current SVG stage onto the 1280×720 export canvas
      const paintSvgToCanvas = async (targetTime: number) => {
        onSeekToTime(targetTime);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const svgEl = svgRef.current;
        if (!svgEl) return;
        const serialized = new XMLSerializer().serializeToString(svgEl);
        const svgBlob = new Blob([serialized], {
          type: 'image/svg+xml;charset=utf-8',
        });
        const url = URL.createObjectURL(svgBlob);
        try {
          const img = new Image();
          img.width = 1280;
          img.height = 720;
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Frame render failed'));
            img.src = url;
          });
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(0, 0, 1280, 720);
          ctx.drawImage(img, 0, 0, 1280, 720);
        } finally {
          URL.revokeObjectURL(url);
        }
      };

      // Paint opening frame before starting recorder & audio clock
      setPhaseLabel(
        audioTrackAttached
          ? 'Recording HD video + OpenAI TTS narration...'
          : 'Rendering HyperFrames video...',
      );
      await paintSvgToCanvas(startSec);

      recorder.start(250);
      const startWallMs = performance.now();

      // Schedule every OpenAI TTS clip cleanly onto the recorded audio track
      if (audioTrackAttached && exportAudioCtx && audioDest) {
        const baseAudioTime = exportAudioCtx.currentTime + 0.05;
        for (const clip of decodedClips) {
          const src = exportAudioCtx.createBufferSource();
          src.buffer = clip.buffer;
          src.playbackRate.value = speed;
          src.connect(audioDest);
          const safeOffset = Math.min(
            clip.offsetSec,
            Math.max(0, clip.buffer.duration - 0.05),
          );
          src.start(baseAudioTime + clip.delaySec, safeOffset);
          scheduledSources.push(src);
        }
      }

      const frameIntervalMs = 1000 / fps;
      let frameIndex = 0;

      while (!cancelRef.current) {
        const elapsedRealSec = (performance.now() - startWallMs) / 1000;
        const lessonTime = Math.min(endSec, startSec + elapsedRealSec * speed);

        await paintSvgToCanvas(lessonTime);

        const ratio = Math.min(1, elapsedRealSec / realDurationSec);
        const basePct = audioTrackAttached ? 30 : 0;
        setProgressPct(Math.round(basePct + ratio * (100 - basePct)));

        if (elapsedRealSec >= realDurationSec) {
          break;
        }

        frameIndex += 1;
        const nextFrameTargetMs = startWallMs + frameIndex * frameIntervalMs;
        const sleepMs = Math.max(8, nextFrameTargetMs - performance.now());
        await new Promise((r) => setTimeout(r, sleepMs));
      }

      for (const src of scheduledSources) {
        try {
          src.stop();
        } catch {
          // already finished
        }
      }

      recorder.stop();
      await stopped;

      if (!cancelRef.current && chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType });
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download =
          scope === 'scene'
            ? `studytomy-angles-scene-${activeScene.number}${
                audioTrackAttached ? '-narrated' : ''
              }.webm`
            : `studytomy-angles-intro${
                audioTrackAttached ? '-narrated' : ''
              }.webm`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
        setStatusMessage(
          audioTrackAttached
            ? `WebM video with OpenAI TTS (${audioSettings.openaiVoice}) narration exported successfully.`
            : 'WebM video exported and downloaded successfully.',
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to export WebM video.',
      );
    } finally {
      if (exportAudioCtx) {
        exportAudioCtx.close().catch(() => {});
      }
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="export-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Export HyperFrames Video (WebM)
              </h2>
              <p className="text-xs text-slate-500">
                1280×720 HD · Synchronized OpenAI TTS narration track
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              cancelRef.current = true;
              onClose();
            }}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-600">
            Select export range
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={exporting}
              onClick={() => setScope('scene')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                scope === 'scene'
                  ? 'bg-sky-50 border-sky-500 text-sky-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="text-sm font-semibold">
                Scene {activeScene.number}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 font-mono">
                {activeScene.shortTitle} (
                {formatTimecode(activeScene.endSec - activeScene.startSec)})
              </div>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => setScope('preview')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                scope === 'preview'
                  ? 'bg-sky-50 border-sky-500 text-sky-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="text-sm font-semibold">Quick Intro Clip</div>
              <div className="text-xs text-slate-500 mt-0.5 font-mono">
                0:00 – 0:18 (18s)
              </div>
            </button>
          </div>

          <label className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <div className="flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-slate-800">
                  Include OpenAI TTS Narration Audio
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Voice: {audioSettings.openaiVoice} · GPT Audio 1.5 ·{' '}
                  {rangeCues.length} narration{' '}
                  {rangeCues.length === 1 ? 'cue' : 'cues'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={exporting}
              checked={includeNarration}
              onChange={(e) => setIncludeNarration(e.target.checked)}
              className="w-4 h-4 mt-1 accent-sky-600 cursor-pointer"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <label
              htmlFor="export-fps"
              className="text-sm font-medium text-slate-700"
            >
              Frame rate
            </label>
            <select
              id="export-fps"
              disabled={exporting}
              value={fps}
              onChange={(e) => setFps(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-mono text-slate-800"
            >
              <option value={15}>15 fps (Fast export)</option>
              <option value={24}>24 fps (Smooth cinema)</option>
              <option value={30}>30 fps (High fluid)</option>
            </select>
          </div>
        </div>

        {exporting && (
          <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                {phaseLabel}
              </span>
              <span className="font-mono tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              cancelRef.current = true;
              onClose();
            }}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {exporting ? 'Cancel' : 'Close'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleStartExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Render & Download WebM'}
          </button>
        </div>
      </div>
    </div>
  );
}
