# Tasks

## 1. Shared code

- [x] 1.1 In `constants.js`, set `volume_offset` default to 10, `PLAYBACK_LIMITS.volume` to 0–100, and set `OFFSET_LIMITS` to `min` 0 with `max` 99999, 16 and 100 under the rule `min < v ≤ max`; verify with a `node` snippet that reads back these values
- [x] 1.2 In `shortcuts.js`, make `nextVolume` add whole percents and clamp to 0–100 without rounding; verify with a `node` snippet that `nextVolume(95, 10)` is 100 and `nextVolume(5, -10)` is 0

## 2. Site scripts

- [x] 2.1 In `pa.js`, add `getVolumePercent`/`setVolumePercent` around `<video>.volume`, use them for the volume keys and the `cur_volume` status in percent; verify the "Volume control" scenarios in `keyboard-shortcuts` and an old-vs-new node comparison showing the same video volume for every volume key and starting volume with a whole-percent value
- [x] 2.2 In `pa4nf.js`, add the same accessors around the player's `getVolume`/`setVolume` and use them the same way; verify the "Volume up on Netflix" scenario and the same old-vs-new comparison for Netflix

## 3. Popup and background

- [x] 3.1 In `popup.js`, show and save the volume offset as entered, label volume as `Math.round(value) + '%'`, and check offsets against `OFFSET_LIMITS` (`min < v ≤ max`); verify every "Offset validation" and "Applying a new offset" scenario with a node snippet on `isValidOffset`
- [x] 3.2 In `background.js`, remove a stored `volume_offset` below 1 on `onInstalled` with reason `update`; verify with a node snippet using a mocked `chrome` that 0.05 is removed, 20 stays 20, a missing value stays missing, and nothing happens on `install`

## 4. Popup offset input

- [x] 4.1 In `popup.js`, on `Enter` clamp a number above the maximum, round a volume offset to a whole percent, and put the stored offset back for text that is not a number, longer than 5 characters or not above 0; flash yellow in every case; verify every "Offset validation" and "Applying a new offset" scenario with a node snippet that mocks `chrome.storage` and the button

## 5. Netflix main world and bridge

- [x] 5.1 Rename `inject.js` to `bridge.js` with `git mv`, remove the script-tag injection, send the stored offsets to the page on start as well as on `init`, and rename the `inject` message target to `bridge` in `bridge.js`, `pa4nf.js` and `popup.js`; verify `node --check` passes and `grep` finds no `inject` target left
- [x] 5.2 In `manifest.json`, point the isolated Netflix entry at `bridge.js`, add a `"world": "MAIN"` entry with the shared files and `pa4nf.js`, remove `web_accessible_resources` and set `minimum_chrome_version` to `"111"`; verify the JSON parses
- [x] 5.3 In `pa4nf.js`, look up the Netflix video player on use instead of at load, and update its comments for the main-world entry; verify the old-vs-new node comparison still matches and `pa4nf.js` loads in node without a `netflix` global
- [x] 5.4 Update the layout in `.claude/CLAUDE.md`; verify every listed path exists
- [x] 5.5 Keep shared files out of the isolated Netflix entry (a file listed in both entries is injected only once per frame, which left the main world without `constants`): the bridge sends stored values and the page script fills in defaults; verify the two-world simulation still delivers stored values and defaults

## 6. Layout by execution context

- [x] 6.1 Move files with `git mv` to `background/`, `content/` (`generic.js`, `netflix-bridge.js`, `netflix-page.js`), `popup/` and `shared/`, and move the popup's inline CSS to `popup/popup.css`; verify `git status` shows renames and `source/js/` no longer exists
- [x] 6.2 Update every path in `manifest.json`, `popup.html` and `background.js`, the message targets and log prefixes to the new file names, and the file comments; verify the manifest parses, every path it lists exists, and `grep` finds no old file name or target in `source/`
- [x] 6.3 Update the layout in `.claude/CLAUDE.md` and the file names in each spec's Purpose and in this change's `netflix-integration` delta; verify `openspec validate --all --strict` passes and every path in `CLAUDE.md` exists
- [x] 6.4 Rename `images/` to `assets/` with `git mv` and update the icon paths in `manifest.json` and `background.js`; verify every icon path exists and `grep` finds no `images/` in `source/`

## 7. Verification

- [x] 7.1 Run `openspec validate optimize-internals --strict` and `node --check` on every JS file under `source/`; verify both pass and `grep` finds no `* 100` or `/ 100` volume conversions outside the `getVolumePercent`/`setVolumePercent` accessors
- [ ] 7.2 Build and load `extension/dist/` unpacked, update over a copy that has an old fractional `volume_offset`, and walk the changed scenarios on a regular video site and Netflix, including a fresh Netflix load to check that offsets arrive; record which scenarios were run and which were not

## Workflow follow-up

- Archive the change after 7.2 passes.
- Bump `manifest.json` version and add a CHANGELOG entry (volume offset now in whole percent and reset to 10% on update; offsets accept their maximum; out-of-range offsets are clamped and invalid input restores the saved value) when this is released.
