# Proposal

## Why

The `?` button in the popup footer does nothing yet. This change, phase 2 of the v2.0.0 popup redesign, puts the Guide behind it, so that a new user can learn how to turn Player Assistant on and which keys it has, without leaving the popup.

## What Changes

- Clicking `?` shows the Guide in place of the tabs. The header and the footer stay.
- The Guide has a "← Back" button and the title "Guide". Back returns to the tab that was selected before.
- The Guide has two sections:
  - How to use, in three steps: pin the icon to the toolbar, turn it on (when a video starts playing, or by clicking a video, which also switches to it; one video at a time), and press any shortcut;
  - Shortcuts, in two groups: General and Netflix.
- How to turn it off is left out; a Settings option will decide it.
- The amounts that seek, speed and volume keys step by are the saved offsets, or the defaults when none is saved.
- Content is a first version; the user will adjust the wording later.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the Guide, opened from `?`, with its content.

## Impact

- `extension/src/popup/`: `popup.html`, `popup.css` and `popup.ts` gain the Guide view.
- `extension/src/shared/offsets.ts`: `loadOffsets` is exported again, so the popup can read the saved offsets.
- `extension/tests/mock/popup.spec.ts`: tests for opening and closing the Guide, its shortcut list and its amounts.
- `add-popup-shell` adds the popup requirements this change builds on; archive it first.
