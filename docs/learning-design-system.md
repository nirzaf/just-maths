# Studytomy learning design system

The Year 4 and Year 5 design system is opt-in. Use `LearningSurface` at the learning page boundary. It sets semantic tokens for colour, typography, spacing, corners, focus, motion and hit targets. It does not change the existing Maths routes or theme.

- Body text starts at 18 CSS pixels and controls are at least 48 CSS pixels in both dimensions. Sizes grow with the user's root font size. Prefer one primary action per view.
- Prussian Blue anchors reading and controls. Maize is a highlight rather than pale text on paper. Subject badges use readable foreground/background pairs and include a written name and decorative icon. Provide state in words, never just in colour.
- Use buttons for actions and real links for navigation. Keep visible focus, native semantics and browser zoom. Do not add automatic motion; any control transitions respect reduced-motion preferences.
- Use `LearningCallout` for tips and feedback. Set `announce` for changing feedback and keep its live-region container mounted before updating its contents. Do not announce static tips.
- Use `LearningState` for loading, empty, error and offline-media messages. Offer retry only when it can work. If a retry replaces the focused control, the consuming screen must move focus to a stable heading or next action. Keep the text route to the material available when media cannot load.
- Use `LearningProgress` with a unique ID and descriptive label. The primitive shows a count and does not decide which activities complete a lesson. A zero total is shown as “No lessons yet,” not indeterminate progress.

The component gallery is a test fixture, not a production route. Run `bun run test:design` after installing Playwright Chromium with `bunx --no-install playwright install chromium`. To view it locally, run `bunx --no-install vite --config tests/fixtures/design-system/vite.config.ts --host 127.0.0.1 --port 4182` and open `http://127.0.0.1:4182/tests/fixtures/design-system/`. The fixture has no production service bindings and includes no curriculum content.
