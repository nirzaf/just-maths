# Studytomy sample lessons

| Year | Subject | Original sample                                                                                   |
| ---- | ------- | ------------------------------------------------------------------------------------------------- |
| 4    | Maths   | [Compare fractions with the same denominator](/learn/year-4/maths/fractions/y4-compare-fractions) |
| 4    | Science | [How water changes state](/learn/year-4/science/states-of-matter/y4-water-states)                 |
| 5    | Maths   | [Measure and draw acute angles](/learn/year-5/maths/angles/y5-measuring-angles)                   |
| 5    | Science | [Friction: test two surfaces](/learn/year-5/science/forces/y5-friction)                           |

Each sample includes an illustrated video, same-origin audio narration, synchronized English captions and a matching transcript, an explanation, a worked example, vocabulary and five practice formats. These are independent materials written in British English for Years 4 and 5. The media use a local synthetic demonstration voice and no external streaming dependencies.

The public [Pearson iPrimary Maths overview](https://qualifications.pearson.com/en/qualifications/edexcel-international-primary-curriculum/mathematics-2018.html) and [Science overview](https://qualifications.pearson.com/en/qualifications/edexcel-international-primary-curriculum/science-2018.html) are background references, not verification of exact year-level objectives. Leave the lesson mappings as `needs_review` until an educator can match them to an authorised curriculum edition. Nothing is presented as endorsed by Pearson.

## Reproduce the sample media

Source files are under `content/lesson-media/<lesson-id>/`. Each storyboard references readable blocks and local SVGs. The media tool requires the existing Playwright Chromium and FFmpeg with libflite, H.264/AAC and WebP support. Run from the repository root:

```sh
bunx --no-install playwright install chromium
node scripts/render-sample-lessons.mjs
```

Pass one or more lesson IDs to render only those lessons. The tool takes voice timings from the rendered audio, pads each scene to a video frame boundary, writes the four assets under `public/learning/`, and updates timestamps in the lesson JSON. The sample media should be reviewed for narration and captions before production use. To replace the voice with a reviewed recording, regenerate its cues rather than reusing timings from the synthetic track.

Run `bun run learning:check` and `bun run test:e2e -- --output=test-results/sample-lessons tests/e2e/sample-lessons.pw.ts` to verify integration.
