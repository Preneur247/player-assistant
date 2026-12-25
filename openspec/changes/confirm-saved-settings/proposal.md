# Proposal

## Why

The popup shows a step as saved before Chrome has stored it. When Chrome refuses, as after 120 saves in a minute, the popup goes on showing a ✓ and a value that is not stored, and says nothing.

## What Changes

- A step shows as saved only once Chrome has stored it.
- When Chrome refuses to save a setting, the popup shows the stored settings again, and a step shakes as refused.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: what the popup shows when a setting could not be saved.

## Impact

- `extension/src/shared/settings.ts`: `saveSettings` gives the result of the save.
- `extension/src/popup/popup.ts`: every save waits for it before showing the result.
