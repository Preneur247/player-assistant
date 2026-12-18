# Proposal

## Why

The `?` button only opens the Guide: clicking it again while the Guide is shown does nothing, though the button is still in the footer where the user just clicked it, and nothing shows that the Guide is open because of it.

## What Changes

- Clicking `?` while the Guide is shown hides it and shows the tabs again, as Back does.
- While the Guide is shown, the `?` button looks pressed (filled red, white `?`) and is marked pressed for screen readers.
- Back stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the `?` button shows and hides the Guide.

## Impact

- `extension/src/popup/popup.ts`, `popup.css`: the toggle and its pressed look.
- `extension/tests/mock/popup.spec.ts`: the Guide test.
- `add-popup-guide` adds the requirement this change modifies; archive it first.
