'use client';

import React, { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { curriculumManifest } from '@/lib/curriculum/manifest';
import type { MasteryStatus } from '@/lib/curriculum/types';
import { useProgress } from '@/hooks/use-progress';

const STATUS_BADGES: Readonly<Record<MasteryStatus, string>> = {
  'not-started': 'bg-slate-100 text-slate-600',
  learning: 'bg-sky-100 text-sky-900',
  practising: 'bg-amber-100 text-amber-900',
  mastered: 'bg-emerald-100 text-emerald-900',
  review: 'bg-rose-100 text-rose-900',
};

export function ProgressDashboard() {
  const {
    hydrated,
    state: progressState,
    storageMode,
    notice,
    exportJson,
    importJson,
    resetAll,
  } = useProgress();

  const [importDraft, setImportDraft] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const objectiveRows = useMemo(() => {
    return curriculumManifest.lessons.flatMap((lesson) =>
      lesson.objectiveIds.map((objectiveId) => ({
        lesson,
        objectiveId,
        progress: hydrated ? progressState.objectives[objectiveId] : undefined,
      })),
    );
  }, [hydrated, progressState.objectives]);

  const counts = useMemo(() => {
    const out: Record<MasteryStatus, number> = {
      'not-started': 0,
      learning: 0,
      practising: 0,
      mastered: 0,
      review: 0,
    };
    for (const row of objectiveRows) {
      const status = row.progress?.status ?? 'not-started';
      out[status] += 1;
    }
    return out;
  }, [objectiveRows]);

  const handleDownloadBackup = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'just-maths-grade5-progress.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = () => {
    const res = importJson(importDraft);
    if (res.ok) {
      setImportStatus('Progress restored cleanly from JSON.');
      setImportDraft('');
    } else {
      setImportStatus(`Import failed: ${res.error}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    setImportStatus(
      res.ok
        ? 'Progress file imported cleanly.'
        : `Import failed: ${res.error}`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
            Mastery & Progress Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tracks objective mastery across all {objectiveRows.length} Grade 5
            objectives stored locally in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Local Progress
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  resetAll();
                  setConfirmReset(false);
                }}
                className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {(notice || storageMode !== 'persisted') && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Storage mode: <strong>{storageMode}</strong>. {notice ?? ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(
          [
            ['mastered', 'Mastered'],
            ['practising', 'Practising'],
            ['learning', 'Learning'],
            ['review', 'Needs Review'],
            ['not-started', 'Not Started'],
          ] as const
        ).map(([status, label]) => (
          <div
            key={status}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs"
          >
            <div className="text-xs font-medium text-slate-600">{label}</div>
            <div className="text-2xl font-bold font-mono text-slate-950">
              {counts[status]}
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-slate-950 font-display">
          Backup & Restore Progress JSON
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
            <Upload className="w-4 h-4" />
            Upload JSON File
            <input
              type="file"
              accept="application/json"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
          <span className="text-xs text-slate-600">
            or paste an exported backup payload below:
          </span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <textarea
            aria-label="Paste progress JSON backup"
            rows={2}
            value={importDraft}
            onChange={(e) => setImportDraft(e.target.value)}
            placeholder='{"schemaVersion":2,...}'
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
          />
          <button
            type="button"
            disabled={!importDraft.trim()}
            onClick={handleImportSubmit}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer self-start"
          >
            Import JSON
          </button>
        </div>
        {importStatus && (
          <div className="text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
            {importStatus}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-950 font-display">
            All {objectiveRows.length} Learning Objectives
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Objective</th>
                <th className="px-4 py-2.5 font-semibold">Lesson</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Evidence</th>
                <th className="px-4 py-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {objectiveRows.map(({ lesson, objectiveId, progress }) => {
                const status: MasteryStatus = progress?.status ?? 'not-started';
                return (
                  <tr key={objectiveId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                      {objectiveId}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {lesson.id} · {lesson.title}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold capitalize ${STATUS_BADGES[status]}`}
                      >
                        {status === 'mastered' && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {progress
                        ? `${progress.correct}/${progress.eligible}`
                        : '0/0'}
                    </td>
                    <td className="px-4 py-2.5 space-x-2 whitespace-nowrap">
                      <Link
                        to="/lesson/$lessonId"
                        params={{ lessonId: lesson.id }}
                        className="text-sky-700 hover:underline font-medium"
                      >
                        Lesson
                      </Link>
                      <Link
                        to="/practice/$lessonId"
                        params={{ lessonId: lesson.id }}
                        className="text-emerald-700 hover:underline font-medium"
                      >
                        Practice
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
