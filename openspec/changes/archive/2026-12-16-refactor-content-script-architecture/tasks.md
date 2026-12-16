# Tasks

## 1. Shared code

- [x] 1.1 Add `source/js/shared/constants.js` with the default offsets, `PLAYBACK_LIMITS` and `OFFSET_LIMITS` under `PlayerAssistant.constants`; verify `node --check` passes and a `node` snippet reads back the defaults `5`, `0.25`, `0.10`, playback maxima `16` and `1`, and offset ranges 0–99999, 0–16 and 1–100
- [x] 1.2 Add `source/js/shared/shortcuts.js` with `getAction`, `clamp`, `nextSpeed` and `nextVolume` under `PlayerAssistant.shortcuts`; verify with a `node` snippet that `KeyD` maps to `seekForward`, Ctrl+D maps to `null`, key `3` maps to `jumpToFraction` 0.3, `nextSpeed(16, 0.25)` is `16` and `nextVolume(0.95, 0.1)` is `1`

## 2. Regular sites

- [x] 2.1 Rewrite the key handling in `pa.js` on top of `getAction` and the shared helpers, and read defaults and limits from `constants.js`, keeping every gating, deferred-toggle and propagation rule; verify by checking every scenario in `keyboard-shortcuts` and `video-activation` against the code
- [x] 2.2 List `shared/constants.js` and `shared/shortcuts.js` before `pa.js`, and `shared/constants.js` before `inject.js`, in `manifest.json`; verify the JSON parses

## 3. Netflix

- [x] 3.1 In `inject.js`, read default offsets from `constants.js` and append script tags for both shared files and `pa4nf.js` in order with `async = false`; add both shared files to `web_accessible_resources` for Netflix; verify the manifest JSON parses and the tag order in the code
- [x] 3.2 Rewrite the key handling in `pa4nf.js` on top of the captured namespace (deleting the global), `getAction` and the shared helpers, keeping the watch-page and session gating and the N/C/S behavior; verify against every `netflix-integration` scenario

## 4. Popup and docs

- [x] 4.1 Load `js/shared/constants.js` in `popup.html` and use its defaults and `OFFSET_LIMITS` in `popup.js`; verify against the `popup-settings` scenarios "Offset defaults and persistence" and "Offset validation"
- [x] 4.2 Add `source/js/shared/` to the file layout in `.claude/CLAUDE.md`; verify every listed path exists

## 5. Verification

- [x] 5.1 Run `openspec validate refactor-content-script-architecture --strict` and `node --check` on every file in `source/js/` and `source/js/shared/`; verify both pass and `grep` finds no remaining copies of the default offsets or of any playback or offset limit outside `constants.js`
- [ ] 5.2 Build and load `extension/dist/` unpacked and walk every scenario in `openspec/specs/` on a regular video site, a page with an embedded iframe video and a Netflix watch page; record which scenarios were run and which were not

## Workflow follow-up

- Archive the change after 5.2 passes.
- Bump `manifest.json` version and add a CHANGELOG entry when this is released.
