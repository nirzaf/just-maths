# Studytomy sample lessons

| Year | Subject       | Original sample                                                                                   |
| ---- | ------------- | ------------------------------------------------------------------------------------------------- |
| 4    | Maths         | [Compare fractions with the same denominator](/learn/year-4/maths/fractions/y4-compare-fractions) |
| 4    | Science       | [How water changes state](/learn/year-4/science/states-of-matter/y4-water-states)                 |
| 5    | Maths         | [Measure and draw acute angles](/learn/year-5/maths/angles/y5-measuring-angles)                   |
| 5    | Science       | [How plants suit their habitats](/learn/year-5/science/plant-adaptations/y5-plant-adaptations)    |
| 5    | Science recap | [Friction: test two surfaces](/learn/year-5/science/forces/y5-friction)                           |

Each sample includes an illustrated video, same-origin audio narration, synchronized English captions and a matching transcript, an explanation, two worked examples, vocabulary and five practice formats. These are independent materials written in British English for Years 4 and 5. The media use a local synthetic demonstration voice and no external streaming dependencies.

The public [Pearson iPrimary Maths overview](https://qualifications.pearson.com/en/qualifications/edexcel-international-primary-curriculum/mathematics-2018.html) and [Science overview](https://qualifications.pearson.com/en/qualifications/edexcel-international-primary-curriculum/science-2018.html) are background references, not verification of exact year-level objectives. Leave the lesson mappings as `needs_review` until an educator can match them to an authorised curriculum edition. Nothing is presented as endorsed by Pearson.

Pearson’s [published science specification](https://middleeast.pearson.com/content/dam/region-core/middle-east/pearson-middle-east/media-campaign/iPrimary-Science-Spec-Iss1.pdf#page=13) places plant adaptations in Year 5; the [Science Bug catalogue](https://www.pearson.com/international-schools/british-curriculum/primary-curriculum/science-bug-international.html) lists friction in Year 3. The friction lesson remains at its original address as a prior-learning recap, using the same content and assessment versions. No formal objective code or endorsement is claimed. Plant examples were checked against [Royal Botanic Gardens, Kew](https://www.kew.org/plants/giant-waterlily) and the [Denver Botanic Gardens collection strategy](https://www.botanicgardens.org/sites/default/files/file/2022-12/2021LivingCollectionsStrategy100521.pdf#page=22).

## Reproduce the sample media

Source files are under `content/lesson-media/<lesson-id>/`. Each storyboard references readable blocks and local SVGs. The media tool requires the existing Playwright Chromium and FFmpeg with libflite, H.264/AAC and WebP support. Run from the repository root:

```sh
bunx --no-install playwright install chromium
node scripts/render-sample-lessons.mjs
```

Pass one or more lesson IDs to render only those lessons. The tool takes voice timings from the rendered audio, pads each scene to a video frame boundary, writes the four assets under `public/learning/`, and updates timestamps in the lesson JSON. The sample media should be reviewed for narration and captions before production use. The plant-adaptations release uses the local macOS Daniel UK demonstration voice. Re-rendering with another voice, including the default Flite voice, regenerates timings for all media from the same script. Do not reuse narration cue timings with a different recording.

Run `bun run learning:check` and `bun run test:e2e -- --output=test-results/sample-lessons tests/e2e/sample-lessons.pw.ts` to verify integration.
