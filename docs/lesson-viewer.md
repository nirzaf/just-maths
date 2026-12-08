# Studytomy lesson viewer

Existing Grade 5 Maths lessons still use the original Lesson Studio. Available lessons in the new library show their objectives and four modes:

- **Read** opens first. Written blocks follow the authored order. Worked examples reveal one step at a time; vocabulary has definitions, optional pronunciation notes, and a tap-to-hear control when an on-device English voice exists.
- **Watch** lazily mounts the video, with no autoplay. The player has play/pause, volume and full screen, with large controls for rewinding 10 seconds, captions and playback speed. The transcript stays available when playback or captions cannot load. A video marked as a placeholder is always labelled as such.
- **Listen** prefers recorded narration. Sections highlight while the recording plays, and learners can jump to or replay a section at their chosen speed. Without a recording, or if it fails, the optional browser voice runs only when started by the learner and only when the browser identifies the English voice as on-device. On-device narration pauses by stopping the current utterance and restarts that section on demand. If no suitable voice is installed, readable narration is always available.

- **Practise** gives instant feedback on multiple choice, true/false, typed answers, matching and ordering. Matching uses selects and ordering uses buttons, so neither requires drag and drop. The first incorrect check shows a hint; subsequent incorrect checks show a worked solution. Incomplete responses do not count as attempts. Learners can retry without a timer.

Switching modes pauses the previous source. The selected mode and media positions are restored on this device without autoplay. Revealed examples and unsubmitted responses remain in the open lesson only.

## Completion and privacy

Opening a lesson marks it In progress. It becomes Completed when every authored required check has been answered correctly at least once. Later retries do not erase completion. Playback, narration and reading are not required for completion, and this is practice progress, not a formal grade.

The new library shows the most recently opened lesson under Continue learning, a status on each lesson, and completion totals for each unit and subject. Progress and feedback counts stay in browser storage and are not sent to a server. If storage is denied or full, progress works in memory and the viewer warns that it will not survive a reload. Unsubmitted answers and typed response text are never stored. The browser receives authored explanations and answer keys for published practice only so feedback can work locally; do not reuse this model for formal examinations.

Use stable lesson and question IDs. A content version change resets the old media positions and mode; an assessment version change resets earned checks and attempts. Existing Grade 5 Maths progress is kept separate.

## Authored media and local verification

Follow the content schema in the README. Keep media same-origin, synchronise each VTT cue and narration timecode to the matching recording, and use the same words in the transcripts. Firefox, Safari, iOS and browser voice availability should be tested on the intended devices before shipping real lessons.

To exercise playback with disposable test data, install the repo's Playwright Chromium and have FFmpeg with VP8 and Opus support on your local path. Run:

```sh
bash tests/fixtures/lesson-viewer/run.sh
```

The script uses a flat colour and test tones, not student lesson media. It temporarily adds one local subject and its media, runs the viewer and practice browser suites, then removes the generated files. Do not run it against a remote server or commit the temporary assets.
