# Player Assistant

Chrome extension (Manifest V3) that adds unified keyboard shortcuts to HTML5 video players, with extra Netflix support.

## Layout
- `extension/` — the extension and its build: `package.json`, `build.mjs` (bundles `src/` into `dist/`, which is what Chrome loads); `dist/` and `node_modules/` are git-ignored
- `extension/src/manifest.json` — extension manifest (bump `version` for each release); its script paths name the bundled files, which keep their paths under `extension/dist/`
- Folders under `extension/src/` follow where the code runs:
  - `background/background.js` — service worker: per-tab toolbar icon and popup, one-time storage clean-up on update
  - `content/generic.js` — content script for regular sites (isolated world, every frame): click-to-activate a video, keyboard shortcuts
  - `content/netflix.js` + `content/netflix-player.js` — Netflix: isolated-world script (activation, shortcuts, popup status) + main-world script that only runs the commands needing Netflix's player API (seek, volume, captions), sent one way over window messages
  - `popup/` — `popup.html`, `popup.css`, `popup.js`: status bars and offset settings
  - `shared/` — `constants.js` (default offsets, playback and offset limits; volume in whole percent), `shortcuts.js` (key-to-action mapping, and the playback actions and popup status built on a player adapter that each site script provides) and `storage.js` (the stored offsets, kept up to date); ES modules imported by the scripts above and bundled into each of them
  - `assets/` — extension and toolbar icons
- `CHANGELOG.md`, `README.md` — user-facing docs; keep the shortcut table in README in sync with behavior

## Working on it
- In `extension/`, run `npm install` once, then `npm run build` (or `npm run watch` to rebuild on every save). Load `extension/dist/` as an unpacked extension at `chrome://extensions` and reload it after each build. There are no tests.
- Each script under `extension/src/` is an ES module; `build.mjs` bundles every entry into one classic script, since content scripts cannot load modules. Add a new entry script to `ENTRIES` in `build.mjs`, and any other file Chrome loads to `STATIC_FILES`.
- Behavior is specified in `openspec/specs/`. For new features or behavior changes, use the OpenSpec workflow (`/opsx:propose`, `/opsx:apply`, `/opsx:archive`) and run `openspec validate --all` before committing.
