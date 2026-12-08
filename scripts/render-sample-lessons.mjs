import { spawnSync } from 'node:child_process';
import {
  readFile,
  writeFile,
  readdir,
  mkdir,
  mkdtemp,
  rm,
} from 'node:fs/promises';
import { basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';

const source = 'content/lesson-media';
const delivered = 'public/learning';
const fps = 24;
const W = 1280;
const H = 720;
const ids = new Set(process.argv.slice(2));
const idFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const enc = (value) => Buffer.from(value).toString('base64');
const font = enc(
  await readFile(
    'node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2',
  ),
);
const bodyFont = enc(
  await readFile(
    'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
  ),
);

function run(program, args) {
  const result = spawnSync(program, args, {
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0)
    throw new Error(`${program}: ${result.error ?? result.stderr ?? 'failed'}`);
  return result.stdout.trim();
}
const ff = (...args) =>
  run('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-threads',
    '2',
    ...args,
  ]);
const duration = (path) =>
  Number(
    run('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=nokey=1:noprint_wrappers=1',
      path,
    ]),
  );
function stamp(ms) {
  const iso = new Date(ms).toISOString();
  return iso.slice(11, 23);
}
const escape = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
function frame({ subject, year, headline, line, art, index, total }) {
  return `<!doctype html><html lang="en-GB"><meta charset="utf-8"><style>
  @font-face{font-family:Outfit;src:url(data:font/woff2;base64,${font});font-weight:100 900}
  @font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${bodyFont});font-weight:200 800}
  *{box-sizing:border-box}
  body{margin:0;background:#f9f7ed;color:#003049;font-family:Jakarta,sans-serif}
  main{height:720px;padding:48px 64px 90px;display:grid;grid-template-columns:430px 1fr;gap:40px;align-items:center}
  .brand{display:inline-flex;gap:12px;align-items:center;font:750 23px Outfit,sans-serif}
  .brand span{width:27px;height:27px;border-radius:8px;background:#003049;color:#fcbf49;display:grid;place-content:center;font-size:17px}
  .topic{margin:34px 0 13px;color:#34586c;font:750 19px Outfit,sans-serif;letter-spacing:.06em;text-transform:uppercase}
  h1{margin:0;font:760 62px/1.02 Outfit,sans-serif;letter-spacing:-.027em;overflow-wrap:anywhere}
  p{margin:23px 0 0;font:550 26px/1.38 Jakarta,sans-serif;color:#2b2e44;overflow-wrap:anywhere}
  figure{margin:0;height:490px;display:grid;place-items:center;background:#fff;border:1px solid #ddd4b5;border-radius:28px;box-shadow:0 14px 30px #0030490f;padding:19px;overflow:hidden}
  img{width:100%;height:100%;max-height:451px;object-fit:contain}
  footer{height:35px;position:absolute;left:64px;right:64px;bottom:63px;display:flex;align-items:center;justify-content:space-between;gap:28px;font:700 17px Outfit,sans-serif}
  .meter{display:flex;gap:6px;flex:1;max-width:260px}
  .meter i{height:5px;background:#ded6b6;flex:1;border-radius:5px}
  .meter i.done{background:#003049}
  .meter i.here{background:#f4a800}
  </style><main><section><div class="brand"><span aria-hidden="true">S</span> Studytomy</div><div class="topic">${escape(year)} · ${escape(subject)}</div><h1>${escape(headline)}</h1><p>${escape(line)}</p></section><figure><img alt="" src="data:image/svg+xml;base64,${enc(art)}"></figure></main>
  <footer><span>Original sample lesson</span><div class="meter">${Array.from({ length: total }, (_, n) => `<i class="${n === index ? 'here' : n < index ? 'done' : ''}"></i>`).join('')}</div><span>${index + 1} / ${total}</span></footer></html>`;
}

for (const id of ids)
  if (!idFormat.test(id)) throw new Error('Expected a valid lesson ID');
const decks = (await readdir(source, { withFileTypes: true })).filter(
  (entry) => entry.isDirectory() && (ids.size === 0 || ids.has(entry.name)),
);
if (decks.length === 0 || (ids.size && decks.length !== ids.size))
  throw new Error('Requested storyboard not found');
const subjects = await Promise.all(
  (await readdir('content/iprimary'))
    .filter((n) => n.endsWith('.json'))
    .map(async (filename) => {
      const path = join('content/iprimary', filename);
      return { path, doc: JSON.parse(await readFile(path, 'utf8')) };
    }),
);
const lookup = new Map();
for (const { doc, path } of subjects)
  for (const unit of doc.units ?? [])
    for (const lesson of unit.lessons)
      lookup.set(lesson.id, { lesson, subject: doc, path });
const executablePath = process.env.DESIGN_CHROMIUM_PATH;
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.route('**/*', (route) => route.abort());
  for (const { name: id } of decks) {
    const ref = lookup.get(id);
    if (!ref) throw new Error(`No authored lesson for ${id}`);
    const { lesson, subject, path } = ref;
    const { lessonId, scenes } = JSON.parse(
      await readFile(join(source, id, 'storyboard.json'), 'utf8'),
    );
    if (lessonId !== id || !Array.isArray(scenes) || scenes.length < 3)
      throw new Error(`Invalid storyboard for ${id}`);
    const output = join(delivered, id);
    const temp = await mkdtemp(join(tmpdir(), 'studytomy-demo-'));
    const cues = [];
    const sections = [];
    let frameStart = 0;
    try {
      await mkdir(output, { recursive: true });
      for (const [number, scene] of scenes.entries()) {
        const { title, line, narration, textBlockId, artwork } = scene;
        if (
          ![title, line, narration, textBlockId, artwork].every(
            (value) => typeof value === 'string' && value.trim(),
          ) ||
          !/^[a-zA-Z0-9_-]+\.svg$/.test(artwork) ||
          basename(artwork) !== artwork
        )
          throw new Error(`Invalid scene ${number + 1} for ${id}`);
        const art = await readFile(join(source, id, artwork));
        const img = join(temp, `scene-${number}.png`);
        const written = join(temp, `line-${number}.txt`);
        const raw = join(temp, `raw-${number}.wav`);
        const wav = join(temp, `audio-${number}.wav`);
        const clip = join(temp, `video-${number}.mp4`);
        const words = narration
          .replace(/[‘’]/g, "'")
          .replace(/[“”]/g, '"')
          .replace(/[–—]/g, ', ');
        await writeFile(written, words);
        ff(
          '-f',
          'lavfi',
          '-i',
          `flite=textfile=${written}:voice=slt`,
          '-af',
          'atempo=0.92',
          raw,
        );
        const seconds = duration(raw);
        if (!Number.isFinite(seconds) || seconds <= 0)
          throw new Error(`Narration missing for ${id} scene ${number + 1}`);
        const sceneFrames = Math.ceil((seconds + 1.25) * fps);
        await page.setContent(
          frame({
            subject: subject.title,
            year: subject.yearId.replace('-', ' '),
            headline: title,
            line,
            art,
            index: number,
            total: scenes.length,
          }),
        );
        await page.evaluate(() =>
          document.fonts.ready.then(() =>
            Promise.all([...document.images].map((image) => image.decode())),
          ),
        );
        const overflow = await page
          .locator('main section')
          .evaluate(
            (element) =>
              element.getBoundingClientRect().height > 540 ||
              element.scrollWidth > element.clientWidth + 1,
          );
        if (overflow)
          throw new Error(
            `Headline or takeaway overflow: ${id}, scene ${number + 1}`,
          );
        await page.screenshot({ path: img });
        if (number === 0)
          ff(
            '-y',
            '-i',
            img,
            '-c:v',
            'libwebp',
            '-quality',
            '78',
            '-frames:v',
            '1',
            join(output, 'poster.webp'),
          );
        ff(
          '-i',
          raw,
          '-af',
          'aresample=48000,adelay=240,apad',
          '-t',
          String(sceneFrames / fps),
          '-ar',
          '48000',
          '-ac',
          '1',
          wav,
        );
        ff(
          '-loop',
          '1',
          '-framerate',
          String(fps),
          '-i',
          img,
          '-frames:v',
          String(sceneFrames),
          '-an',
          '-c:v',
          'libx264',
          '-threads',
          '2',
          '-preset',
          'fast',
          '-tune',
          'stillimage',
          '-crf',
          '23',
          '-pix_fmt',
          'yuv420p',
          clip,
        );
        const startMs = Math.round((frameStart / fps) * 1000) + 240;
        const endMs = startMs + Math.round(seconds * 1000);
        cues.push({ startMs, endMs, text: narration });
        sections.push({
          id: `scene-${number + 1}`,
          textBlockId,
          startMs,
          endMs,
          text: narration,
        });
        frameStart += sceneFrames;
      }
      async function concat(kind, ext) {
        const list = join(temp, `${kind}.list`);
        await writeFile(
          list,
          scenes
            .map((_, index) => `file '${kind}-${index}.${ext}'`)
            .join('\n') + '\n',
        );
        return list;
      }
      const videoConcat = await concat('video', 'mp4');
      const audioConcat = await concat('audio', 'wav');
      const audioFile = join(output, 'narration.m4a');
      const videoFile = join(output, 'lesson.mp4');
      ff(
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        audioConcat,
        '-c:a',
        'aac',
        '-b:a',
        '96k',
        '-movflags',
        '+faststart',
        audioFile,
      );
      ff(
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        videoConcat,
        '-i',
        audioFile,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        videoFile,
      );
      const finalSeconds = duration(videoFile);
      if (
        Math.abs(finalSeconds - frameStart / fps) > 0.1 ||
        cues.at(-1).endMs > finalSeconds * 1000
      )
        throw new Error(`Media and caption timing differ for ${id}`);
      await writeFile(
        join(output, 'captions.vtt'),
        `WEBVTT\n\n${cues.map((cue) => `${stamp(cue.startMs)} --> ${stamp(cue.endMs)}\n${cue.text}\n`).join('\n')}`,
      );
      const videoBlock = lesson.blocks.find((block) => block.kind === 'video');
      videoBlock.transcript = cues;
      videoBlock.source = {
        kind: 'recorded',
        src: `/learning/${id}/lesson.mp4`,
      };
      videoBlock.poster = `/learning/${id}/poster.webp`;
      videoBlock.captionTrack = `/learning/${id}/captions.vtt`;
      lesson.narration.recordedAudio = `/learning/${id}/narration.m4a`;
      lesson.narration.sections = sections;
      await writeFile(path, JSON.stringify(subject, null, 2) + '\n');
      console.log(
        `${id}: ${scenes.length} scenes; ${finalSeconds.toFixed(2)}s; last caption ${stamp(cues.at(-1).endMs)}`,
      );
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
} finally {
  await browser.close();
}
