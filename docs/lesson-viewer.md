# Studytomy lesson viewer

Existing Grade 5 Maths lessons still use the original Lesson Studio. Available lessons in the new library show their objectives and three modes:

- **Read** opens first. Written blocks follow the authored order. Worked examples reveal one step at a time; vocabulary has definitions, optional pronunciation notes, and a tap-to-hear control when an on-device English voice exists.
- **Watch** lazily mounts the video, with no autoplay. The player has play/pause, volume and full screen, with large controls for rewinding 10 seconds, captions and playback speed. The transcript stays available when playback or captions cannot load. A video marked as a placeholder is always labelled as such.
- **Listen** prefers recorded narration. Sections highlight while the recording plays, and learners can jump to or replay a section at their chosen speed. Without a recording, or if it fails, the optional browser voice runs only when started by the learner and only when the browser identifies the English voice as on-device. On-device narration pauses by stopping the current utterance and restarts that section on demand. If no suitable voice is installed, readable narration is always available.

Switching modes pauses the previous source and retains positions and revealed steps in the current lesson. Changing lessons or reloading resets the viewer at this milestone. No URL, progress-store, account, TTS service or analytics changes are required. The viewer does not ship practice answers to the browser.

## Authored media and local verification

Follow the content schema in the README. Keep media same-origin, synchronise each VTT cue and narration timecode to the matching recording, and use the same words in the transcripts. Firefox, Safari, iOS and browser voice availability should be tested on the intended devices before shipping real lessons.

To exercise playback with disposable test data, install the repo's Playwright Chromium and have FFmpeg with VP8 and Opus support on your local path. Run:

```sh
bash tests/fixtures/lesson-viewer/run.sh
```

The script uses a flat colour and test tones, not student lesson media. It temporarily adds one local subject and its media, runs the viewer browser suite, then removes the generated files. Do not run it against a remote server or commit the temporary assets.
