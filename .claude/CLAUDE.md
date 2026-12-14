# Player Assistant

Chrome extension (Manifest V3) that adds unified keyboard shortcuts to HTML5 video players, with extra Netflix support.

## Layout
- `extension/` — the extension, its build and its tests: `package.json`, `tsconfig.json`, `build.mjs` (bundles `src/` into `dist/`, which is what Chrome loads); `dist/`, `node_modules/` and the test output are git-ignored
- `extension/src/manifest.json` — extension manifest (bump `version` for each release); its script paths name the bundled files, which keep their paths under `extension/dist/`
- Folders under `extension/src/` follow where the code runs:
  - `background/background.ts` — service worker: per-tab toolbar icon and popup, one-time storage clean-up on update
  - `content/generic.ts` — content script for regular sites (isolated world, every frame): click-to-activate a video, keyboard shortcuts; both site scripts are laid out Activation, Shortcuts (the site's player and the key handler), Messages, Init (what runs once at start, such as loading the offsets)
  - `content/netflix.ts` + `content/netflix-player.ts` — Netflix: isolated-world script (activation, shortcuts, popup status) + main-world script that only runs the commands needing Netflix's player API (seek, volume, captions), sent one way over window messages
  - `popup/` — `popup.html`, `popup.css`, `popup.ts`: status bars and offset settings
  - `shared/` — `limits.ts` (the ranges values are kept in: playback, and the offsets typed in the popup; volume in whole percent), `offsets.ts` (everything else about the offsets: their type and defaults, reading them from storage, and checking and saving a typed one; importing it runs nothing: the site scripts call `keepOffsetsUpToDate` in Init, the popup loads them once), `shortcuts.ts` (keys read into actions, then one table that runs every action on the player adapter each site script provides, with the action and player adapter types), and `status.ts` (the popup status a content script answers with, and its type); the player adapter has every operation a shortcut can trigger, and a site leaves the ones it does not have, or leaves to its own shortcut, empty, so each site's player shows what the site supports; ES modules imported by the scripts above and bundled into each of them
  - `assets/` — extension and toolbar icons
- `extension/tests/` — everything for the Playwright end-to-end tests, which load `dist/` in Chromium; its output goes to `tests/test-results/`:
  - `playwright.config.ts` — the two projects below, mock and real; `tsconfig.json` type-checks the tests
  - `fixtures.ts` — shared: a browser with the extension, the stand-in sites, helpers
  - `mock/` — stand-in sites served from `mock/pages/`, offline and covering every behavior: one spec each for regular sites, Netflix (a stand-in watch page with a fake player API), the popup, the background worker and the messages between scripts
  - `real/` — real sites over the network (`sites.spec.ts`: YouTube, MDN, w3schools): activation, the keys and the toggles on players we did not write; a site that cannot be reached or asks for a human check is skipped, and YouTube, which treats cloud servers as bots, is skipped on CI (`CI` set) and runs locally
- `.github/` — `assets/` (README images) and `workflows/test.yml`, which runs `npm test` on every pull request to main and keeps the failed tests' screenshots and traces as an artifact
- `CHANGELOG.md`, `README.md` — user-facing docs; keep the shortcut table in README in sync with behavior

## Working on it
- In `extension/`, run `npm install` once, then `npm run build`, which type-checks before bundling (`npm run watch` rebuilds on every save without type-checking). Load `extension/dist/` as an unpacked extension at `chrome://extensions` and reload it after each build.
- `npm test` builds and runs both projects headless (run `npx playwright install chromium` once first); `npm run test:mock` runs only the stand-in sites (no network), `npm run test:real` only the real ones. Add or update tests with each behavior change: mock tests for the behavior, and a real site when it depends on how sites behave. A real-site failure can come from the site changing: check it in Chrome before changing the extension. The tests cannot reach the real Netflix or the toolbar icon, so check those by hand in Chrome.
- Run `npm test` before opening a pull request and open it only if everything passes. If it fails, don't open it: report what failed and why. Commits don't need a test run.
- The code is TypeScript (strict; types for the Chrome APIs come from `@types/chrome`). There is no shared types file: each type lives in the file that owns what it describes, and other files import it with `import type`, which the bundle drops. The messages between scripts are typed by the script at their fixed end: the on/off report in `background.ts`, the status request in `popup.ts`, the Netflix player commands in `netflix-player.ts`. Each script under `extension/src/` is an ES module, and imports name the `.ts` file; `build.mjs` bundles every entry into one classic `.js` script, since content scripts cannot load modules. Add a new entry script to `ENTRIES` in `build.mjs`, and any other file Chrome loads to `STATIC_FILES`.
- Behavior is specified in `openspec/specs/`. For new features or behavior changes, use the OpenSpec workflow (`/opsx:propose`, `/opsx:apply`, `/opsx:archive`) and run `openspec validate --all` before committing.
