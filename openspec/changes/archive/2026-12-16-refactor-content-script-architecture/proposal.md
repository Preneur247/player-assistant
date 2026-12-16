# Proposal

## Why

`pa.js` and `pa4nf.js` each carry their own copy of the key handling, value clamping and limits, and the default offsets are repeated in `pa.js`, `inject.js` and `popup.js`. A change to a shortcut, limit or default has to be made in several places in slightly different ways, and the copies can drift apart.

## What Changes

- Add `source/js/shared/constants.js` with the default offsets, the playback limits (speed and volume the video may reach) and the offset limits (values accepted in the popup), kept as two separate sets.
- Add `source/js/shared/shortcuts.js` with the key-to-action mapping, modifier-key gating and the clamping helpers.
- Make `pa.js` and `pa4nf.js` use the shared files; each keeps only the code that drives its own player and its site-specific rules.
- Make `inject.js` and `popup.js` read defaults and limits from `constants.js`.
- Load the shared files: listed before `pa.js` and `inject.js` in the manifest, injected as script tags before `pa4nf.js` on Netflix (and exposed as web-accessible resources there), and loaded by `popup.html`.

Shortcut keys, activation, popup behavior, the Netflix injection method, the message protocol and file names stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is an internal refactor with no spec-level behavior change (`skip_specs: true`).

## Impact

- Code: `source/js/pa.js`, `pa4nf.js`, `inject.js`, `popup.js`, `source/popup.html`, `source/manifest.json`, and the new `source/js/shared/` folder.
- Netflix pages can now load two more extension files (the shared scripts) as web-accessible resources.
- Docs: file layout in `.claude/CLAUDE.md`.
- No new dependencies, no build step, no change to the minimum Chrome version.
