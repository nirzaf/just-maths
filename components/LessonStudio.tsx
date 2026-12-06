'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Subtitles,
  Download,
  BookOpen,
  Headphones,
  ListVideo,
  Compass,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Maximize2,
} from 'lucide-react';
import {
  formatTimecode,
  getCueAtTime,
  getSceneAtTime,
  getUpcomingCues,
  LEARNING_OBJECTIVES,
  LESSON_META,
  NARRATION_CUES,
  QUIZ_QUESTIONS,
  SCENES,
  TOTAL_DURATION_SEC,
} from '@/lib/lesson-timeline';
import {
  DEFAULT_AUDIO_SETTINGS,
  LessonAudioEngine,
  type AudioStudioSettings,
  type GeminiTtsModel,
  type GeminiVoiceName,
  type MusicMood,
  type VoiceEngine,
} from '@/lib/audio-engine';
import { HyperFramesStage } from '@/components/scenes/HyperFramesStage';
import { PracticeLab } from '@/components/PracticeLab';
import { VideoExportModal } from '@/components/VideoExportModal';
import { FullscreenVideoModal } from '@/components/FullscreenVideoModal';

type DeckTab = 'chapters' | 'audio' | 'script';
type MainView = 'video' | 'lab';

const VOICE_SPEEDS = [0.85, 0.95, 1.0, 1.15];
const GEMINI_VOICES: { id: GeminiVoiceName; label: string }[] = [
  { id: 'Kore', label: 'Kore (Warm teacher)' },
  { id: 'Zephyr', label: 'Zephyr (Bright & clear)' },
  { id: 'Puck', label: 'Puck (Upbeat friendly)' },
  { id: 'Charon', label: 'Charon (Calm steady)' },
  { id: 'Fenrir', label: 'Fenrir (Deep narrator)' },
];

interface LessonStudioProps {
  initialTime?: number;
  initialView?: MainView;
  initialAutoStart?: boolean;
}

export function LessonStudio({
  initialTime = 0,
  initialView = 'video',
  initialAutoStart = false,
}: LessonStudioProps) {
  const [mainView, setMainView] = useState<MainView>(initialView);
  const [currentTime, setCurrentTime] = useState<number>(initialTime);
  const [isPlaying, setIsPlaying] = useState<boolean>(initialAutoStart);
  const [deckTab, setDeckTab] = useState<DeckTab>('chapters');
  const [audioSettings, setAudioSettings] = useState<AudioStudioSettings>(
    DEFAULT_AUDIO_SETTINGS
  );
  const [ttsLoading, setTtsLoading] = useState<boolean>(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [selectedQuizAnswers, setSelectedQuizAnswers] = useState<
    Record<number, string>
  >({});
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [fullscreenOpen, setFullscreenOpen] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const audioEngineRef = useRef<LessonAudioEngine | null>(null);
  const lastCueIdRef = useRef<string | null>(null);
  const lastFrameTsRef = useRef<number | null>(null);
  const settingsRef = useRef<AudioStudioSettings>(audioSettings);
  const ttsLoadingRef = useRef<boolean>(false);

  useEffect(() => {
    settingsRef.current = audioSettings;
  }, [audioSettings]);

  // Initialize Audio Engine once
  useEffect(() => {
    const engine = new LessonAudioEngine();
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  // Smooth deterministic HyperFrames RAF playback loop
  useEffect(() => {
    if (!isPlaying) {
      lastFrameTsRef.current = null;
      ttsLoadingRef.current = false;
      audioEngineRef.current?.stopMusic();
      audioEngineRef.current?.stopSpeech();
      return;
    }

    audioEngineRef.current?.startMusic(settingsRef.current.musicMood);

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = now;
      }
      const dtSec = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      // Hold timeline briefly while uncached Gemini TTS audio prepares so narration stays in sync
      if (!ttsLoadingRef.current) {
        setCurrentTime((prev) => {
          const next = prev + dtSec * settingsRef.current.voiceSpeed;
          if (next >= TOTAL_DURATION_SEC) {
            setIsPlaying(false);
            return TOTAL_DURATION_SEC;
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying]);

  // Keep music mood synced while playing
  useEffect(() => {
    if (!isPlaying) return;
    audioEngineRef.current?.startMusic(audioSettings.musicMood);
  }, [audioSettings.musicMood, isPlaying]);

  // Trigger synchronized narration cue + SFX + polite lookahead Gemini TTS prefetching
  const activeScene = getSceneAtTime(currentTime);
  const activeCue = getCueAtTime(currentTime);
  const activeCueId = activeCue?.id ?? null;

  useEffect(() => {
    if (!isPlaying || !activeCueId || !activeCue) {
      if (!isPlaying) {
        lastCueIdRef.current = null;
      }
      return;
    }

    if (lastCueIdRef.current === activeCueId) return;
    lastCueIdRef.current = activeCueId;

    const engine = audioEngineRef.current;
    if (!engine) return;

    if (activeCue.sfx) {
      engine.playSfx(activeCue.sfx, settingsRef.current.sfxEnabled);
    }

    let prefetchTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    void engine
      .speakCue(
        activeCue.id,
        activeCue.text,
        activeCue.sceneId,
        settingsRef.current,
        (st) => {
          if (st.loading !== undefined) {
            ttsLoadingRef.current = st.loading;
            setTtsLoading(st.loading);
          }
          if (st.error !== undefined) setTtsError(st.error);
        },
        activeCue.voiceStyle
      )
      .then((succeeded) => {
        if (
          cancelled ||
          !succeeded ||
          settingsRef.current.voiceEngine !== 'gemini'
        ) {
          return;
        }
        // Politely prefetch the next 1 cue after active narration begins so we never burst RPM
        prefetchTimer = setTimeout(() => {
          if (cancelled) return;
          const upcoming = getUpcomingCues(activeCue.startSec + 0.1, 1).slice(1);
          engine.prefetchCues(upcoming, settingsRef.current);
        }, 1500);
      });

    return () => {
      cancelled = true;
      if (prefetchTimer) clearTimeout(prefetchTimer);
    };
  }, [isPlaying, activeCueId, activeCue]);

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC, nextSec));
    lastCueIdRef.current = null;
    ttsLoadingRef.current = false;
    setTtsLoading(false);
    setCurrentTime(clamped);
    audioEngineRef.current?.stopSpeech();
  };

  const handleTogglePlay = () => {
    audioEngineRef.current?.unlockAudio();
    if (isPlaying) {
      ttsLoadingRef.current = false;
      setTtsLoading(false);
    }
    if (currentTime >= TOTAL_DURATION_SEC - 0.5) {
      setCurrentTime(0);
      lastCueIdRef.current = null;
    }
    setIsPlaying((prev) => !prev);
  };

  const handlePrevScene = () => {
    const idx = activeScene.number - 1;
    const prevIdx = Math.max(0, idx - 1);
    handleSeek(SCENES[prevIdx].startSec);
  };

  const handleNextScene = () => {
    const idx = activeScene.number - 1;
    const nextIdx = Math.min(SCENES.length - 1, idx + 1);
    handleSeek(SCENES[nextIdx].startSec);
  };

  const handleToggleVoiceMute = () => {
    setTtsError(null);
    setAudioSettings((s) => ({
      ...s,
      voiceEngine: s.voiceEngine === 'off' ? 'gemini' : 'off',
    }));
  };

  const handleToggleSubtitles = () => {
    setAudioSettings((s) => ({
      ...s,
      subtitlesEnabled: !s.subtitlesEnabled,
    }));
  };

  // Keyboard shortcuts for smooth video & fullscreen playback
  useEffect(() => {
    if (mainView !== 'video' || exportOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape' && fullscreenOpen) {
        e.preventDefault();
        setFullscreenOpen(false);
        return;
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        audioEngineRef.current?.unlockAudio();
        setIsPlaying((prev) => !prev);
        return;
      }
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFullscreenOpen((prev) => !prev);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        lastCueIdRef.current = null;
        audioEngineRef.current?.stopSpeech();
        setCurrentTime((prev) => Math.min(TOTAL_DURATION_SEC, prev + 5));
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        lastCueIdRef.current = null;
        audioEngineRef.current?.stopSpeech();
        setCurrentTime((prev) => Math.max(0, prev - 5));
        return;
      }
      if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setAudioSettings((s) => ({
          ...s,
          subtitlesEnabled: !s.subtitlesEnabled,
        }));
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setAudioSettings((s) => ({
          ...s,
          voiceEngine: s.voiceEngine === 'off' ? 'gemini' : 'off',
        }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mainView, exportOpen, fullscreenOpen]);

  const handleSelectQuizAnswer = (questionId: number, option: string) => {
    setSelectedQuizAnswers((prev) => ({ ...prev, [questionId]: option }));
    const q = QUIZ_QUESTIONS.find((item) => item.id === questionId);
    if (q) {
      audioEngineRef.current?.playSfx(
        option === q.correctAnswer ? 'chime' : 'error',
        audioSettings.sfxEnabled
      );
    }
  };

  const handlePreviewVoice = () => {
    audioEngineRef.current?.unlockAudio();
    const sampleText =
      activeCue?.text ??
      'Welcome to Exploring Angles! Remember our three golden rules: Centre, Align, and Read from zero.';
    audioEngineRef.current?.speakCue(
      activeCue?.id ?? 'preview-intro',
      sampleText,
      activeCue?.sceneId ?? activeScene.id,
      audioSettings,
      (st) => {
        if (st.loading !== undefined) setTtsLoading(st.loading);
        if (st.error !== undefined) setTtsError(st.error);
      },
      activeCue?.voiceStyle
    );
  };

  const sceneCues = NARRATION_CUES.filter((c) => c.sceneId === activeScene.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#lesson-stage"
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            Studytomy
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#lesson-stage"
              onClick={() => setMainView('video')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lesson Video
            </a>
            <a
              href="#scene-guide"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Scene Guide
            </a>
            <a
              href="#practice-lab-anchor"
              onClick={() => setMainView('lab')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Practice Lab
            </a>
            <a
              href="#objectives"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Objectives
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setMainView('video');
                setExportOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export WebM
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-8">
        {/* Clean Hero Header + Workspace Mode Switcher */}
        <motion.section
          id="lesson-stage"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{LESSON_META.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{LESSON_META.ageRange}</span>
              <span aria-hidden="true">·</span>
              <span>9 Animated Scenes</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{LESSON_META.durationLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-slate-900 leading-tight">
              {LESSON_META.title}
            </h1>
          </div>

          {/* Workspace Mode Switcher (placed in workspace toolbar, never in top header) */}
          <div className="inline-flex items-center p-1 bg-slate-200/75 rounded-xl shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setMainView('video')}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm ${
                mainView === 'video'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListVideo className="w-4 h-4" />
              Animated Video
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setMainView('lab');
              }}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm ${
                mainView === 'lab'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="w-4 h-4" />
              Practice Lab
            </button>
          </div>
        </motion.section>

        {/* Primary View: HyperFrames Video Lesson Studio OR Interactive Practice Lab */}
        {mainView === 'video' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Dominant Stage (8 cols on XL) */}
            <div className="xl:col-span-8 space-y-4">
              <div className="relative group">
                <HyperFramesStage
                  currentTime={currentTime}
                  subtitlesEnabled={audioSettings.subtitlesEnabled}
                  svgRef={svgRef}
                  selectedQuizAnswers={selectedQuizAnswers}
                  onSelectQuizAnswer={handleSelectQuizAnswer}
                />
                {ttsLoading && isPlaying && (
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/85 text-white text-xs font-medium pointer-events-none">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
                    Preparing Gemini narration
                  </div>
                )}
              </div>

              {/* Transport & HyperFrames Timeline Scrubber */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                {/* Timeline Scrubber Bar with 9 Scene Markers */}
                <div className="space-y-1.5">
                  <div className="relative flex items-center">
                    <input
                      type="range"
                      aria-label="Lesson video timeline scrubber"
                      min={0}
                      max={TOTAL_DURATION_SEC}
                      step={0.1}
                      value={currentTime}
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      className="w-full accent-sky-600 cursor-pointer h-2"
                    />
                  </div>
                  {/* Scene jump strip */}
                  <div className="grid grid-cols-9 gap-1">
                    {SCENES.map((s) => {
                      const isActive = s.id === activeScene.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleSeek(s.startSec)}
                          title={`Scene ${s.number}: ${s.title}`}
                          aria-label={`Jump to Scene ${s.number}: ${s.title}`}
                          className={`py-1 px-1 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer truncate ${
                            isActive
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          S{s.number}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Controls Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-4 h-4" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          Play Lesson
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handlePrevScene}
                      aria-label="Previous scene"
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextScene}
                      aria-label="Next scene"
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeek(activeScene.startSec)}
                      aria-label="Replay current scene"
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <span className="ml-1.5 text-xs sm:text-sm font-mono tabular-nums text-slate-700 font-semibold whitespace-nowrap">
                      {formatTimecode(currentTime)}{' '}
                      <span className="text-slate-400">
                        / {formatTimecode(TOTAL_DURATION_SEC)}
                      </span>
                    </span>
                  </div>

                  {/* Quick Audio / Captions / Speed / Full Screen Toggles */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleVoiceMute}
                      aria-label={
                        audioSettings.voiceEngine === 'off'
                          ? 'Unmute voice narration'
                          : 'Mute voice narration'
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        audioSettings.voiceEngine === 'off'
                          ? 'bg-slate-100 border-slate-200 text-slate-500'
                          : 'bg-sky-50 border-sky-200 text-sky-900'
                      }`}
                    >
                      {audioSettings.voiceEngine === 'off' ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      {audioSettings.voiceEngine === 'gemini'
                        ? `Gemini · ${audioSettings.geminiVoice}`
                        : audioSettings.voiceEngine === 'browser'
                        ? 'Browser Voice'
                        : 'Voice Off'}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleSubtitles}
                      aria-label="Toggle subtitles"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        audioSettings.subtitlesEnabled
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Subtitles className="w-3.5 h-3.5" />
                      Captions
                    </button>

                    <select
                      aria-label="Narration speed"
                      value={audioSettings.voiceSpeed}
                      onChange={(e) =>
                        setAudioSettings((s) => ({
                          ...s,
                          voiceSpeed: Number(e.target.value),
                        }))
                      }
                      className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
                    >
                      {VOICE_SPEEDS.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp.toFixed(2).replace(/\.00$/, '.0')}×
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setFullscreenOpen(true);
                        if (
                          typeof document !== 'undefined' &&
                          document.fullscreenEnabled &&
                          !document.fullscreenElement
                        ) {
                          document.documentElement
                            .requestFullscreen()
                            .catch(() => {});
                        }
                      }}
                      aria-label="Enter full screen video"
                      className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Full Screen
                    </button>
                  </div>
                </div>

                {/* Scene 8 Quick Question Selector Bar when inside Knowledge Check */}
                {activeScene.id === 'scene-8' && (
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-600">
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
                            onClick={() => handleSeek(q.startSec + 0.2)}
                            className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                              isCurr
                                ? 'bg-sky-600 text-white border-sky-600'
                                : answered
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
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

            {/* Right Control & Concept Deck (4 cols on XL) */}
            <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {/* Deck Tabs */}
              <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1.5 gap-1">
                <button
                  type="button"
                  onClick={() => setDeckTab('chapters')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    deckTab === 'chapters'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ListVideo className="w-3.5 h-3.5" />
                  9 Scenes
                </button>
                <button
                  type="button"
                  onClick={() => setDeckTab('audio')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    deckTab === 'audio'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  Audio/Voice
                </button>
                <button
                  type="button"
                  onClick={() => setDeckTab('script')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    deckTab === 'script'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Script
                </button>
              </div>

              {/* Tab 1: 9-Scene Chapter Navigator */}
              {deckTab === 'chapters' && (
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                  {SCENES.map((scene) => {
                    const isActive = scene.id === activeScene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => handleSeek(scene.startSec)}
                        className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                          isActive ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5 ${
                            isActive
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {scene.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-sm font-semibold truncate ${
                                isActive ? 'text-sky-950' : 'text-slate-900'
                              }`}
                            >
                              {scene.title}
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                              {formatTimecode(scene.startSec)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                            {scene.objective}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tab 2: Audio / Voice Studio Controls */}
              {deckTab === 'audio' && (
                <div className="p-5 space-y-5">
                  <div className="space-y-2">
                    <label
                      htmlFor="voice-engine-select"
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Voice Narration Engine
                    </label>
                    <select
                      id="voice-engine-select"
                      value={audioSettings.voiceEngine}
                      onChange={(e) => {
                        setTtsError(null);
                        setAudioSettings((s) => ({
                          ...s,
                          voiceEngine: e.target.value as VoiceEngine,
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800"
                    >
                      <option value="gemini">Gemini Studio Voice (Recommended)</option>
                      <option value="browser">Browser Voice (Offline Fallback)</option>
                      <option value="off">No Voice (Subtitles Only)</option>
                    </select>
                  </div>

                  {audioSettings.voiceEngine === 'gemini' && (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="gemini-model-select"
                          className="block text-xs font-semibold text-slate-600"
                        >
                          Gemini TTS Model
                        </label>
                        <select
                          id="gemini-model-select"
                          value={audioSettings.geminiModel}
                          onChange={(e) => {
                            setTtsError(null);
                            setAudioSettings((s) => ({
                              ...s,
                              geminiModel: e.target.value as GeminiTtsModel,
                            }));
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800"
                        >
                          <option value="gemini-3.8-flash-lite-tts">
                            Gemini Flash Lite TTS · Recommended
                          </option>
                          <option value="gemini-3.8-flash-tts">
                            Gemini Flash TTS · Studio Expressive
                          </option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="gemini-voice-select"
                          className="block text-xs font-semibold text-slate-600"
                        >
                          Teacher Voice Persona
                        </label>
                        <select
                          id="gemini-voice-select"
                          value={audioSettings.geminiVoice}
                          onChange={(e) =>
                            setAudioSettings((s) => ({
                              ...s,
                              geminiVoice: e.target.value as GeminiVoiceName,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800"
                        >
                          {GEMINI_VOICES.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Narration Speed
                      </span>
                      <span className="text-xs font-mono font-bold text-sky-700">
                        {audioSettings.voiceSpeed.toFixed(2)}×
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {VOICE_SPEEDS.map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() =>
                            setAudioSettings((s) => ({ ...s, voiceSpeed: sp }))
                          }
                          className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                            audioSettings.voiceSpeed === sp
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {sp}×
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="music-mood-select"
                      className="block text-xs font-semibold text-slate-600"
                    >
                      Background Music Mood
                    </label>
                    <select
                      id="music-mood-select"
                      value={audioSettings.musicMood}
                      onChange={(e) =>
                        setAudioSettings((s) => ({
                          ...s,
                          musicMood: e.target.value as MusicMood,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800"
                    >
                      <option value="classroom-lofi">Gentle Classroom Lo-Fi</option>
                      <option value="acoustic-chimes">Bright Acoustic Chimes</option>
                      <option value="calm-piano">Calm Piano Pulse</option>
                      <option value="off">Music Off</option>
                    </select>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                      <span className="text-sm font-medium text-slate-700">
                        Sound Effects (Pencil, Ruler, Chime)
                      </span>
                      <input
                        type="checkbox"
                        checked={audioSettings.sfxEnabled}
                        onChange={(e) =>
                          setAudioSettings((s) => ({
                            ...s,
                            sfxEnabled: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-sky-600"
                      />
                    </label>

                    <label className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                      <span className="text-sm font-medium text-slate-700">
                        On-Screen Subtitles
                      </span>
                      <input
                        type="checkbox"
                        checked={audioSettings.subtitlesEnabled}
                        onChange={(e) =>
                          setAudioSettings((s) => ({
                            ...s,
                            subtitlesEnabled: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-sky-600"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={audioSettings.voiceEngine === 'off' || ttsLoading}
                    onClick={handlePreviewVoice}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {ttsLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating Gemini Voice...
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        Preview Current Narration
                      </>
                    )}
                  </button>

                  {ttsError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900"
                    >
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{ttsError}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Synchronized Scene Script */}
              {deckTab === 'script' && (
                <div className="p-4 space-y-3 max-h-[540px] overflow-y-auto">
                  <div className="text-xs font-semibold text-slate-500 px-1">
                    Scene {activeScene.number} Narration Cues ({sceneCues.length})
                  </div>
                  {sceneCues.map((cue) => {
                    const isActive = cue.id === activeCue?.id;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() => handleSeek(cue.startSec + 0.05)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-sky-50 border-sky-400 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1">
                          <span>
                            {formatTimecode(cue.startSec)} – {formatTimecode(cue.endSec)}
                          </span>
                          {cue.sfx && <span>SFX: {cue.sfx}</span>}
                        </div>
                        <p className="text-sm leading-relaxed">{cue.text}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        ) : (
          <div id="practice-lab-anchor">
            <PracticeLab />
          </div>
        )}

        {/* Secondary Section: Learning Objectives & Three Golden Rules */}
        <section
          id="objectives"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2"
        >
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Lesson Learning Objectives
            </h2>
            <ul className="space-y-3">
              {LEARNING_OBJECTIVES.map((obj) => (
                <li
                  key={obj}
                  className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">
                Three Golden Protractor Rules
              </h2>
              <p className="text-sm text-slate-600 mb-5">
                Follow these three steps every time you measure or draw an angle:
              </p>
              <ol className="space-y-3">
                <li className="flex items-center gap-3 text-sm">
                  <span className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-mono font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="text-slate-800">
                    <strong>Centre</strong> — Place the centre crosshair right on the vertex.
                  </span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <span className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 font-mono font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span className="text-slate-800">
                    <strong>Align</strong> — Match the 0° baseline flush with one arm.
                  </span>
                </li>
                <li className="flex items-center gap-3 text-sm">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span className="text-slate-800">
                    <strong>Read from zero</strong> — Count from 0° on the matching scale.
                  </span>
                </li>
              </ol>
            </div>

            {mainView === 'video' && (
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMainView('lab');
                }}
                className="mt-6 w-full py-2.5 px-4 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-sm font-semibold transition-colors cursor-pointer"
              >
                Open Interactive Protractor Lab
              </button>
            )}
          </div>
        </section>

        {/* Complete 9-Scene Lesson Storyboard Reference */}
        <section id="scene-guide" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              Complete 9-Scene Storyboard Guide
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Click any scene to jump directly
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SCENES.map((scene) => {
              const isActive = mainView === 'video' && scene.id === activeScene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setMainView('video');
                    handleSeek(scene.startSec);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-50 border-sky-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1.5">
                    <span>Scene {scene.number}</span>
                    <span>
                      {formatTimecode(scene.startSec)} – {formatTimecode(scene.endSec)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {scene.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {scene.objective}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Studytomy · Exploring Angles – Grade 5 Mathematics (Ages 10–11)
          </span>
          <span>Centre → Align → Read from zero</span>
        </div>
      </footer>

      <VideoExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        activeScene={activeScene}
        svgRef={svgRef}
        audioSettings={audioSettings}
        audioEngineRef={audioEngineRef}
        onSeekToTime={(t) => setCurrentTime(t)}
        onPausePlayback={() => setIsPlaying(false)}
      />

      <FullscreenVideoModal
        open={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        currentTime={currentTime}
        isPlaying={isPlaying}
        ttsLoading={ttsLoading}
        audioSettings={audioSettings}
        selectedQuizAnswers={selectedQuizAnswers}
        onSelectQuizAnswer={handleSelectQuizAnswer}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onPrevScene={handlePrevScene}
        onNextScene={handleNextScene}
        onToggleVoiceMute={handleToggleVoiceMute}
        onToggleSubtitles={handleToggleSubtitles}
        onChangeSpeed={(speed) =>
          setAudioSettings((s) => ({ ...s, voiceSpeed: speed }))
        }
      />
    </div>
  );
}
