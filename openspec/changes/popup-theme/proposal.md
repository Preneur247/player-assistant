## Why

The popup is always light, which glares when a video is watched in the dark or the rest of the system is dark.

## What Changes

- The popup has a dark look. The header stays red in both.
- Settings has a "Theme" row: Light, the default, and Dark keep one look; System follows the system.
- "Activation" in Settings becomes "General", since its rows now hold the theme too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the dark look, the Theme setting, its group in storage and its line in the feedback form.

## Impact

- `extension/src/popup/` (colors in `popup.css`, the Theme row and its script), `extension/src/shared/settings.ts` (the `appearance` group), the mock tests and the README.
- No new permission. Chrome 119 stays the oldest version.
