## Why

Most of the popup's buttons look the same with the pointer over them, so it is not clear what can be clicked.

## What Changes

- Every button and link of the popup responds to the pointer, in the same way for each kind.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: adds how the popup's buttons and links respond to the pointer.

## Impact

- `extension/src/popup/popup.css`, and its tests in `extension/tests/mock/popup.spec.ts`.
- No change to settings, messages or permissions.
