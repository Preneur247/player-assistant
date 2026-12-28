## Why

The settings are stored in five groups that no longer match how the user thinks of them, and share storage with whatever else the extension may keep later.

## What Changes

- All settings are stored under one key, `settings`, in the groups `shortcut`, `activation` and `display`.
- An update moves what the released versions stored there.
- A change made before the popup has read the settings is not saved.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: how the settings are stored, and moving those of older versions.
- `video-activation`: the names of the three settings it follows.

## Impact

- `extension/src/shared/settings.ts` and every file that reads a setting, the migration in `extension/src/background/background.ts`, and the tests.
- All settings share the 8 KB Chrome allows a key, which holds some 300 excluded sites. When two computers change settings at nearly the same time, the later save wins for all of them.
- `sites` and `appearance` were never released, so they are not moved.
- Archived after `settings-categories`.
