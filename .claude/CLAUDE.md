# Player Assistant

Chrome extension (Manifest V3) that adds unified keyboard shortcuts to HTML5 video players, with extra Netflix support.

## Layout
- `source/manifest.json` — extension manifest (bump `version` for each release)
- `source/js/pa.js` — content script for regular sites: click-to-activate a video, keyboard shortcuts
- `source/js/bridge.js` + `source/js/pa4nf.js` — Netflix: isolated-world message relay + main-world script using Netflix's player API (both loaded by the manifest)
- `source/js/shared/` — `constants.js` (default offsets, playback and offset limits; volume in whole percent) and `shortcuts.js` (key-to-action mapping, value helpers), loaded before the scripts above and by the popup
- `source/js/background.js` — service worker: per-tab toolbar icon and popup
- `source/popup.html` + `source/js/popup.js` — status bars and offset settings
- `CHANGELOG.md`, `README.md` — user-facing docs; keep the shortcut table in README in sync with behavior

## Working on it
- No build step or tests. Try changes by loading `source/` as an unpacked extension at `chrome://extensions`, then reloading it after edits.
- Behavior is specified in `openspec/specs/`. For new features or behavior changes, use the OpenSpec workflow (`/opsx:propose`, `/opsx:apply`, `/opsx:archive`) and run `openspec validate --all` before committing.
