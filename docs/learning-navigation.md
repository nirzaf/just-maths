# Studytomy learning navigation

The learning library is available at `/learn`. Each URL is a hierarchy, not a separate page template:

- `/learn/year-4`: subjects for Year 4.
- `/learn/year-4/science`: units for that subject, or a coming-soon state.
- `/learn/<year>/<subject>/<unit>`: lessons in a unit.
- `/learn/<year>/<subject>/<unit>/<lesson>`: learning objectives, breadcrumbs and adjacent lessons within the same subject.

The existing Grade 5 Maths curriculum, diagnostic, progress, and all bookmarked URLs still use their original routes. A lesson page includes [Watch, Listen, Read and Practise](lesson-viewer.md). The library shows Continue learning and practice progress from this browser, without changing the existing Grade 5 Maths dashboard.

The server reads the validated JSON catalogue and returns only the navigation view for the requested location. A planned subject is visible as coming soon, but its draft units and lesson content are not returned. Invalid or misplaced IDs return 404 rather than silently redirecting to another lesson.

## Verify data-only navigation

Run the usual navigation checks with `bun run test:e2e -- --output=test-results/learning-navigation tests/e2e/learning-navigation.pw.ts`. To exercise the unit and lesson routes before sample content is published, add one synthetic subject to a **local test checkout only**:

```sh
(
  set -euC
  fixture=content/iprimary/navigation-fixture.json
  test ! -e "$fixture"
  cat tests/fixtures/learning-navigation/subject.json > "$fixture"
  trap 'rm -f "$fixture"' EXIT
  E2E_LEARNING_FIXTURE=1 bun run test:e2e -- --output=test-results/learning-navigation tests/e2e/learning-navigation.pw.ts
)
```

Do not commit the temporary subject or include it in a deployment. For actual content, use the catalogue authoring instructions in the README, including valid media references.
