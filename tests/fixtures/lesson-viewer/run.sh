#!/usr/bin/env bash
# Local/CI synthetic viewer data. Never run against a production server.
set -euo pipefail
cd "$(dirname "$0")/../../.."
fixture=content/iprimary/lesson-viewer-fixture.json
assets=public/learning/lesson-viewer-fixture
test ! -e "$fixture"
mkdir -p public/learning
mkdir "$assets"
trap 'rm -f "$fixture" "$assets/clip.webm" "$assets/narration.wav" "$assets/captions.vtt"; rmdir "$assets"' EXIT
ffmpeg -hide_banner -loglevel error -f lavfi -i 'color=c=0x003049:s=320x180:r=12' \
  -f lavfi -i 'sine=frequency=440:sample_rate=48000' -t 18 -c:v libvpx -c:a libopus "$assets/clip.webm"
ffmpeg -hide_banner -loglevel error -f lavfi -i 'sine=frequency=330:sample_rate=24000' \
  -t 18 -c:a pcm_s16le "$assets/narration.wav"
cat > "$assets/captions.vtt" <<'VTT'
WEBVTT

00:00:00.000 --> 00:00:06.000
A complete path has no gaps.

00:00:12.000 --> 00:00:18.000
Trace the line to its end.
VTT
node --input-type=module - "$fixture" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const subject = JSON.parse(readFileSync('tests/fixtures/learning-navigation/subject.json', 'utf8'));
subject.id = 'viewer-fixture';
subject.title = 'Viewer Fixture';
subject.units = subject.units.slice(0, 1);
const [media, fallback] = subject.units[0].lessons;
const base = '/learning/lesson-viewer-fixture';
media.id = 'viewer-recorded';
fallback.id = 'viewer-fallback';
for (const lesson of [media, fallback]) {
  const video = lesson.blocks.find((block) => block.kind === 'video');
  video.captionTrack = base + '/captions.vtt';
  video.transcript = [
    { startMs: 0, endMs: 6000, text: 'A complete path has no gaps.' },
    { startMs: 12000, endMs: 18000, text: 'Trace the line to its end.' },
  ];
  lesson.narration.sections = video.transcript.map((cue, index) => ({
    ...cue, id: 'section-' + (index + 1), textBlockId: 'explanation',
  }));
  if (lesson === media) {
    video.source = { kind: 'recorded', src: base + '/clip.webm' };
    lesson.narration.recordedAudio = base + '/narration.wav';
  }
}
writeFileSync(process.argv[2], JSON.stringify(subject), { flag: 'wx' });
JS
E2E_LESSON_VIEWER=1 bun run test:e2e -- --output=test-results/lesson-viewer tests/e2e/lesson-viewer.pw.ts tests/e2e/learning-practice.pw.ts "$@"
