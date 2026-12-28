## Why

"Turn on when" and "Turn off when" open a page each that holds only two rows, and more settings would no longer fit the Settings tab without scrolling.

## What Changes

- The Settings tab shows one category at a time, chosen above it: General, with the shortcut steps and the theme, or Activation.
- The settings that had a page of their own are in Activation, the excluded sites too.
- Theme is a menu, like "Video playing", with Light and Dark. System is gone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the categories in place of the pages, and the options of Theme.
- `site-exclusion`: the list of excluded sites is in Activation, where the site card leads.

## Impact

- `extension/src/popup/`, the `Theme` type in `extension/src/shared/settings.ts`, the mock tests, the README and the project instructions.
- No change to the stored groups, messages or permissions. No released version has a theme, so no stored System needs moving.
- Archived after `popup-theme`.
