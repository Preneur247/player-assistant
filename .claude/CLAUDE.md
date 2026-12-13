# Player Assistant

Chrome extension (Manifest V3) that adds unified keyboard shortcuts to HTML5 video players, with extra Netflix support.

## Layout
- `source/manifest.json` — extension manifest (bump `version` for each release)
- Folders under `source/` follow where the code runs:
  - `background/background.js` — service worker: per-tab toolbar icon and popup, one-time storage clean-up on update
  - `content/generic.js` — content script for regular sites (isolated world, every frame): click-to-activate a video, keyboard shortcuts
  - `content/netflix.js` + `content/netflix-player.js` — Netflix: isolated-world script (activation, shortcuts, popup status) + main-world script that only runs the commands needing Netflix's player API (seek, volume, captions), sent one way over window messages
  - `popup/` — `popup.html`, `popup.css`, `popup.js`: status bars and offset settings
  - `shared/` — `constants.js` (default offsets, playback and offset limits; volume in whole percent), `shortcuts.js` (key-to-action mapping, and the playback actions and popup status built on a player adapter that each site script provides) and `storage.js` (the stored offsets, kept up to date), loaded before `generic.js` and `netflix.js` (never by `netflix-player.js`: Chrome injects a file once per frame)
  - `assets/` — extension and toolbar icons
- `CHANGELOG.md`, `README.md` — user-facing docs; keep the shortcut table in README in sync with behavior

## Working on it
- No build step or tests. Try changes by loading `source/` as an unpacked extension at `chrome://extensions`, then reloading it after edits.
- Behavior is specified in `openspec/specs/`. For new features or behavior changes, use the OpenSpec workflow (`/opsx:propose`, `/opsx:apply`, `/opsx:archive`) and run `openspec validate --all` before committing.
