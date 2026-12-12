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

## 5. Verification

- [x] 5.1 Run `openspec validate optimize-internals --strict` and `node --check` on every file in `source/js/` and `source/js/shared/`; verify both pass and `grep` finds no `* 100` or `/ 100` volume conversions outside the `getVolumePercent`/`setVolumePercent` accessors
- [ ] 5.2 Load `source/` unpacked, update over a copy that has an old fractional `volume_offset`, and walk the changed scenarios on a regular video site and Netflix; record which scenarios were run and which were not

## Workflow follow-up

- Archive the change after 5.2 passes.
- Bump `manifest.json` version and add a CHANGELOG entry (volume offset now in whole percent and reset to 10% on update; offsets accept their maximum; out-of-range offsets are clamped and invalid input restores the saved value) when this is released.
