# Proposal

## Why

The popup is being redesigned for v2.0.0 in five phases: the shell, then the Guide, Status, Settings and Support. This first phase lays down the shell that the later phases fill in. It also makes the popup open on every tab. Today a click on the toolbar icon does nothing until a video is on, which leaves a new user without any explanation.

## What Changes

- The toolbar popup opens on every tab, whether or not Player Assistant is on there. The toolbar icon still shows on or off.
- The popup shows the new shell:
  - a red header with the logo and the name;
  - three equal tabs: Status, Settings and Support. Status is selected when the popup opens, and clicking a tab selects it;
  - an empty main area under the tabs;
  - a footer with the version on the left and a `?` button on the right. The Guide that the `?` opens comes in phase 2; until then the button does nothing.
- **BREAKING** The status bars and the offset buttons are removed until their tabs are redesigned: Status in phase 3, Settings in phase 4. Until then the offsets cannot be changed from the popup. Stored offsets keep working, and the shortcuts keep using them.
- Content scripts still answer the status request, ready for the Status tab in phase 3.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`:
  - the popup opens on every tab;
  - the shell layout and tab selection are added;
  - the status bars, the offset buttons and their validation are removed;
  - the content scripts' answer to the status request becomes a requirement of its own;
  - the offset defaults no longer mention the popup.
- `video-activation`: "Toolbar icon and popup reflect activation" is replaced by "Toolbar icon reflects activation", which covers only the icon; the popup no longer turns on and off with activation.
- `netflix-integration`: the scenarios that save an offset in the popup or ask for the status from it now describe a change in storage and a status request. Their names stay, since phases 3 and 4 bring the popup side back.

## Impact

- `extension/src/manifest.json`: the action gets a default popup.
- `extension/src/background/background.ts`: stops setting and clearing the popup per tab; the icon is unchanged.
- `extension/src/popup/`: `popup.html`, `popup.css` and `popup.ts` are rewritten for the shell.
- Tests:
  - `tests/fixtures.ts` reads on/off from the toolbar icon instead of the popup;
  - `tests/mock/popup.spec.ts` tests the shell;
  - `tests/mock/messaging.spec.ts` sends the status request without the popup;
  - `tests/mock/background.spec.ts` checks the popup on every tab.
- `.claude/CLAUDE.md`: the popup's description.
- `README.md`: its "Popup window" section describes the offset buttons, which this change removes. It needs the user's approval to change.
- `add-auto-activation`, merged but not archived, modifies "Toolbar icon and popup reflect activation", which this change removes. It must be archived before this change.
