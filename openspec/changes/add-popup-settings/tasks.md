# Tasks

## 1. Settings page

- [x] 1.1 Restore `saveOffset`, `toOffset`, `clampOffset` and the exported `DEFAULT_OFFSETS` in `shared/offsets.ts`, and `OFFSET_LIMITS` in `shared/limits.ts`, as they were before `add-popup-shell`; verify `npm run build` type-checks
- [x] 1.2 Add the Settings markup and styles to `popup.html` and `popup.css`: Shortcut steps, Turn on and Turn off; verify by rendering the built popup
- [x] 1.3 In `popup.ts`, show and save the shortcut steps (Enter, leaving the field, − and +), reset them, refresh the Guide's amounts, and run the menu and the switch as controls only; verify `npm run build` type-checks
- [x] 1.4 Add tests to `tests/mock/popup.spec.ts` for Settings layout, Shortcut step fields, Shortcut step checks, Shortcut step buttons, Reset to defaults and Settings menu; verify they pass
- [x] 1.5 Update the popup and `offsets.ts` descriptions in `.claude/CLAUDE.md`; verify they match the code
- [ ] 1.6 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked

## 2. Turn on and Turn off (one commit each, each adding its requirement)

- [x] 2.1 When a video starts playing: store the option and apply Off and With Sound in `shared/activation.ts`
- [x] 2.2 When it scrolls out of view: store the switch, turn the controlled video off once fully out of view and on again once back

## 3. Rename offsets to shortcut steps

- [x] 3.1 Rename the offsets to steps in the code, tests and storage keys (`time_step`, `speed_step`, `volume_step`); verify `npm run build` type-checks and no `offset` is left but the old keys
- [x] 3.2 Move the old stored keys to the new ones on update in `background.ts`, dropping an old volume fraction; verify with `tests/mock/background.spec.ts`
- [ ] 3.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes

## 4. Click outside the video

- [x] 4.1 Store the switch and leave the video on after a click outside while it is off, in `shared/activation.ts` and `popup.ts`
- [x] 4.2 Leave keys to places for entering text on both site scripts, from one check in `shared/shortcuts.ts`; verify with mock tests on text fields, editable elements, shadow trees and the Netflix stand-in
- [ ] 4.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes

## Workflow follow-up

- Archive `add-popup-shell` and `add-popup-guide` before this change.
- Ask the user whether a video that gets its sound while playing should then turn on (With Sound).
