# Player Assistant

Chrome extension (Manifest V3) that adds unified keyboard shortcuts to HTML5 video players, with extra Netflix support.

## Layout
- `extension/` — the extension and its build: `package.json`, `tsconfig.json`, `build.mjs` (bundles `src/` into `dist/`, which is what Chrome loads); `dist/` and `node_modules/` are git-ignored
- `extension/src/manifest.json` — extension manifest (bump `version` for each release); its script paths name the bundled files, which keep their paths under `extension/dist/`
- Folders under `extension/src/` follow where the code runs:
  - `background/background.ts` — service worker: per-tab toolbar icon and popup, one-time storage clean-up on update
  - `content/generic.ts` — content script for regular sites (isolated world, every frame): click-to-activate a video, keyboard shortcuts
  - `content/netflix.ts` + `content/netflix-player.ts` — Netflix: isolated-world script (activation, shortcuts, popup status) + main-world script that only runs the commands needing Netflix's player API (seek, volume, captions), sent one way over window messages
  - `popup/` — `popup.html`, `popup.css`, `popup.ts`: status bars and offset settings
  - `shared/` — `constants.ts` (default offsets, playback and offset limits; volume in whole percent), `shortcuts.ts` (key-to-action mapping, and the playback actions and popup status built on a player adapter that each site script provides) `storage.ts` (the stored offsets, kept up to date) and `types.ts` (types shared across scripts: offsets, actions, the player adapter, popup status, messages); ES modules imported by the scripts above and bundled into each of them
  - `assets/` — extension and toolbar icons
- `CHANGELOG.md`, `README.md` — user-facing docs; keep the shortcut table in README in sync with behavior

## Working on it
- In `extension/`, run `npm install` once, then `npm run build`, which type-checks before bundling (`npm run watch` rebuilds on every save without type-checking; run `npm run typecheck` before committing). Load `extension/dist/` as an unpacked extension at `chrome://extensions` and reload it after each build. There are no tests.
- The code is TypeScript (strict; types for the Chrome APIs come from `@types/chrome`). Each script under `extension/src/` is an ES module, and imports name the `.ts` file; `build.mjs` bundles every entry into one classic `.js` script, since content scripts cannot load modules. Add a new entry script to `ENTRIES` in `build.mjs`, and any other file Chrome loads to `STATIC_FILES`.
- Behavior is specified in `openspec/specs/`. For new features or behavior changes, use the OpenSpec workflow (`/opsx:propose`, `/opsx:apply`, `/opsx:archive`) and run `openspec validate --all` before committing.
