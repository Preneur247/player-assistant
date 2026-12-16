# Proposal

## Why

Internal value handling is inconsistent. Volume is typed and shown in percent but stored and computed as a 0–1 fraction, so the popup multiplies and divides by 100 and the shortcut code rounds to two decimals to hide floating-point drift. Offset ranges exclude both ends, which rejects reasonable values such as a 1% volume step, a 16x speed step or a 99999 s time step, and the popup silently ignores a value it rejects, so the user cannot tell what happened. This change is the place for internal clean-ups of this kind; more items may be added to it later.

## What Changes

- Handle volume in percent (0–100) everywhere in the extension: the stored `volume_offset`, the shortcut math, the status sent to the popup and the popup buttons. Convert to the 0–1 range only when reading or writing the player (`<video>.volume`, Netflix `getVolume`/`setVolume`).
- **BREAKING** (stored data): `volume_offset` is stored in percent (default `10` instead of `0.10`). On update, a value saved by an older version is removed, so the default of 10% applies; users who had changed it set it again.
- Offsets accept `0 < v ≤ max`: time up to 99999 s, speed up to 16, volume up to 100%. Volume offsets are whole percent.
- Popup offset input: a number above the maximum is clamped to it and a volume offset is rounded to a whole percent; text that is not a number, longer than 5 characters, or not above 0 puts the stored offset back. Both cases flash the button yellow, where invalid input used to be ignored silently.
- Playback limits stay inclusive: speed 0–16, volume 0–100%.
- Run the Netflix page script from the manifest in the page's main world (`"world": "MAIN"`, Chrome 111+) instead of appending `<script>` tags, and stop exposing files as web-accessible resources.
- Rename `inject.js` to `bridge.js`: it only relays messages now, and sends the stored offsets to the page script when it starts as well as on request.
- Group `source/` by where each script runs: `background/`, `content/` (`generic.js`, `netflix-bridge.js`, `netflix-page.js`), `popup/` (with its CSS moved out of the HTML) and `shared/`. Message targets follow the new file names.

Shortcut keys and the size of each step with default settings stay the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: the volume offset is a whole percent and volume changes in whole percent steps.
- `netflix-integration`: default volume offset reported to the page script is 10 (percent); volume is clamped to 0–100%; the page script runs in the main world from the manifest with no web-accessible files, and offsets reach it whichever script starts first.
- `popup-settings`: volume offset stored and applied in percent, the stored value from older versions is reset to the default on update, the offset ranges include their maximum, and offset input is clamped or restored with visible feedback instead of being ignored.

## Impact

- Code: `source/js/shared/constants.js`, `source/js/shared/shortcuts.js`, `source/js/pa.js`, `source/js/pa4nf.js`, `source/js/popup.js`, `source/js/background.js`, `source/js/inject.js` → `source/js/bridge.js`, `source/manifest.json`.
- Compatibility: `minimum_chrome_version` becomes 111.
- Layout: every file under `source/js/` moves (see design.md, Decision 7); `source/popup.html` moves to `source/popup/` and gains `popup.css`; `source/images/` becomes `source/assets/`.
- Stored data: `volume_offset` changes unit; an old value is removed once on extension update.
- No new permissions or dependencies, no build step.
