## Why

Most of the popup's buttons look the same with the pointer over them, so it is not clear what can be clicked.

The site card says "Player Assistant is on" even when no video is on, which reads as a contradiction next to "No video turned on", and its red button seems to ask the user to exclude the site.

## What Changes

- Every button and link of the popup responds to the pointer, in the same way for each kind.
- The site card has a switch in place of its button and its line of text, and stays open when the switch is used.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: adds how the popup's buttons and links respond to the pointer.
- `site-exclusion`: the site card's switch.

## Impact

- `extension/src/popup/` (`popup.html`, `popup.css`, `sections/header.ts`), its mock tests, and the README.
- No change to settings, messages or permissions.
