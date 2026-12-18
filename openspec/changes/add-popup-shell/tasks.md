# Tasks

## 1. Popup on every tab

- [x] 1.1 Set `action.default_popup` to `popup/popup.html` in `manifest.json` and stop `background.ts` from setting the popup per tab, keeping the icon; verify `npm run build` passes
- [x] 1.2 In `tests/fixtures.ts`, record the icon each tab gets by wrapping `chrome.action.setIcon` in the `background` fixture, and make `getToolbarState` read it; verify the existing activation tests pass with `npm run test:mock`
- [x] 1.3 In `tests/mock/background.spec.ts`, test that the popup opens on a tab where Player Assistant is off and on one where it is on, and that the icon still follows on/off; verify the spec passes

## 2. Popup shell

- [x] 2.1 Rewrite `popup.html` and `popup.css`: header with the logo and name, three tabs with icons, one empty main area per tab, footer with the version and the `?` button, following the agreed mockup; verify by opening the built popup and comparing with the mockup
- [x] 2.2 Rewrite `popup.ts` to select a tab on click, with Status selected at open, and to fill the version from the manifest; keep the `AskMessage` type; verify `npm run build` type-checks
- [x] 2.3 Rewrite `tests/mock/popup.spec.ts` for Popup layout and Tab selection: header, the three tabs, Status selected at open, clicking Settings and Support, the version and the `?` button; verify the spec passes

## 3. Removed popup content

- [x] 3.1 Remove `saveOffset`, its checks and `OFFSET_LIMITS` from `shared/offsets.ts` and `shared/limits.ts`, and the status bar and offset helpers from `tests/fixtures.ts`; verify `npm run build` type-checks with nothing left unused
- [x] 3.2 In `tests/mock/messaging.spec.ts`, send the status requests from the worker instead of opening the popup, covering the Status answer scenarios: the frame with the controlled video answers, a frame without one does not, Netflix answers and stops answering after leaving the watch page; verify the spec passes
- [x] 3.3 Move the tests that typed an offset in the popup to save it to storage instead, where they check that the shortcuts follow storage, and drop the ones that only checked the buttons; verify `npm run test:mock` passes

## 4. Docs and checks

- [x] 4.1 Update the popup and shared-file descriptions in `.claude/CLAUDE.md`, and the Purpose of `openspec/specs/popup-settings/spec.md`; verify they match the code
- [x] 4.2 Run `openspec validate add-popup-shell --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
- [ ] 4.3 Ask the user whether and how to update the README's "Popup window" section, which describes the removed offset buttons; update it only with their approval

## Workflow follow-up

- Archive `add-auto-activation` before this change, since this change removes a requirement that one modifies.
- Have the user load `extension/dist/` in Chrome and check the popup and the toolbar icon by hand: the tests cannot click the real toolbar icon.
- Archive this change after the PR is reviewed.
