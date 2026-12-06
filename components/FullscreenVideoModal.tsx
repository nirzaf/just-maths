'use client';

import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Subtitles,
  Minimize2,
  Loader2,
} from 'lucide-react';
import {
  formatTimecode,
  getSceneAtTime,
  QUIZ_QUESTIONS,
  SCENES,
  TOTAL_DURATION_SEC,
} from '@/lib/lesson-timeline';
import type { AudioStudioSettings } from '@/lib/audio-engine';
import { HyperFramesStage } from '@/components/scenes/HyperFramesStage';

const VOICE_SPEEDS = [0.85, 0.95, 1.0, 1.15];

interface FullscreenVideoModalProps {
  open: boolean;
  onClose: () => void;
  currentTime: number;
  isPlaying: boolean;
  ttsLoading: boolean;
  audioSettings: AudioStudioSettings;
  selectedQuizAnswers: Record<number, string>;
  onSelectQuizAnswer: (questionId: number, option: string) => void;
  onTogglePlay: () => void;
  onSeek: (nextSec: number) => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onToggleVoiceMute: () => void;
  onToggleSubtitles: () => void;
  onChangeSpeed: (speed: number) => void;
}

/**
 * Full-screen theater player that fills the entire viewport (and invokes the native
 * Browser Fullscreen API when permitted, gracefully remaining full-viewport inside iframes).
 */
export function FullscreenVideoModal({
  open,
  onClose,
  currentTime,
  isPlaying,
  ttsLoading,
  audioSettings,
  selectedQuizAnswers,
  onSelectQuizAnswer,
  onTogglePlay,
  onSeek,
  onPrevScene,
  onNextScene,
  onToggleVoiceMute,
  onToggleSubtitles,
  onChangeSpeed,
}: FullscreenVideoModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const activeScene = getSceneAtTime(currentTime);

  // Lock page scroll and sync with native Browser Fullscreen API without re-running on frame ticks
  useEffect(() => {
    if (!open) return;

    let enteredNativeFs = Boolean(document.fullscreenElement);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        enteredNativeFs = true;
      } else if (enteredNativeFs) {
        enteredNativeFs = false;
        onCloseRef.current();
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [open]);

  if (!open) return null;

  const handleExit = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  };

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full screen video player"
      data-testid="fullscreen-video-overlay"
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col justify-between p-3 sm:p-5 select-none overflow-hidden"
    >
      {/* Top Cinema Header */}
      <div className="flex items-center justify-between gap-4 shrink-0 px-1">
        <div className="min-w-0 flex items-center gap-3">
          <span className="text-sm sm:text-base font-bold font-display truncate">
            Scene {activeScene.number}: {activeScene.title}
          </span>
          <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
            ·
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-400 hidden sm:inline">
            {formatTimecode(currentTime)} / {formatTimecode(TOTAL_DURATION_SEC)}
          </span>
          {ttsLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-sky-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Preparing OpenAI voice
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleExit}
          aria-label="Exit full screen"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Minimize2 className="w-4 h-4" />
          Exit Full Screen
        </button>
      </div>

      {/* Centered Maximum-Size 16:9 Stage (guaranteed no clipping at any aspect ratio) */}
      <div className="flex-1 min-h-0 flex items-center justify-center py-2">
        <div className="w-full max-w-[min(96vw,calc((100vh-236px)*16/9))]">
          <HyperFramesStage
            currentTime={currentTime}
            subtitlesEnabled={audioSettings.subtitlesEnabled}
            selectedQuizAnswers={selectedQuizAnswers}
            onSelectQuizAnswer={onSelectQuizAnswer}
          />
        </div>
      </div>

      {/* Bottom Cinema Controls */}
      <div className="shrink-0 max-w-6xl w-full mx-auto bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-3.5 space-y-2.5">
        {/* Scrubber + Scene Buttons */}
        <div className="space-y-1.5">
          <input
            type="range"
            aria-label="Full screen video timeline scrubber"
            min={0}
            max={TOTAL_DURATION_SEC}
            step={0.1}
            value={currentTime}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer h-2"
          />
          <div className="grid grid-cols-9 gap-1">
            {SCENES.map((s) => {
              const isActive = s.id === activeScene.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSeek(s.startSec)}
                  title={`Scene ${s.number}: ${s.title}`}
                  aria-label={`Full screen jump to Scene ${s.number}: ${s.title}`}
                  className={`py-1 px-1 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer truncate ${
                    isActive
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  S{s.number}
                </button>
              );
            })}
          </div>
        </div>

        {/* Transport Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPrevScene}
              aria-label="Full screen previous scene"
              className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNextScene}
              aria-label="Full screen next scene"
              className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSeek(activeScene.startSec)}
              aria-label="Full screen replay scene"
              className="p-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span className="ml-2 text-xs sm:text-sm font-mono tabular-nums text-slate-200 font-semibold">
              {formatTimecode(currentTime)}{' '}
              <span className="text-slate-500">
                / {formatTimecode(TOTAL_DURATION_SEC)}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoiceMute}
              aria-label={
                audioSettings.voiceEngine === 'off'
                  ? 'Unmute voice narration'
                  : 'Mute voice narration'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioSettings.voiceEngine === 'off'
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-sky-500/20 border-sky-400/40 text-sky-200'
              }`}
            >
              {audioSettings.voiceEngine === 'off' ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              {audioSettings.voiceEngine === 'openai'
                ? `OpenAI · ${audioSettings.openaiVoice}`
                : audioSettings.voiceEngine === 'browser'
                  ? 'Browser Voice'
                  : 'Voice Off'}
            </button>

            <button
              type="button"
              onClick={onToggleSubtitles}
              aria-label="Toggle full screen captions"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioSettings.subtitlesEnabled
                  ? 'bg-white border-white text-slate-950'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Subtitles className="w-4 h-4" />
              Captions
            </button>

            <select
              aria-label="Full screen narration speed"
              value={audioSettings.voiceSpeed}
              onChange={(e) => onChangeSpeed(Number(e.target.value))}
              className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-mono font-semibold text-slate-100 cursor-pointer"
            >
              {VOICE_SPEEDS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp.toFixed(2).replace(/\.00$/, '.0')}×
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scene 8 Quiz Jumper inside Full Screen */}
        {activeScene.id === 'scene-8' && (
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-400">
              Jump to Knowledge Check Question:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUIZ_QUESTIONS.map((q) => {
                const isCurr =
                  currentTime >= q.startSec && currentTime < q.endSec;
                const answered = Boolean(selectedQuizAnswers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onSeek(q.startSec + 0.2)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      isCurr
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : answered
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    Q{q.id}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
