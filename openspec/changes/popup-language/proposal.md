## Why

The popup is in English only. Users who read Traditional Chinese should have it, and the extension's description, in their language.

## What Changes

- The popup can be in English or Traditional Chinese, chosen under Settings, General, Display.
- Until the user chooses one, it follows Chrome's language: Traditional Chinese when Chrome is in it, else English.
- The extension's description on `chrome://extensions` and in the store follows Chrome's language.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the language of the popup, its row in the settings, and the feedback form, which stays in English.

## Impact

- `extension/src/_locales/` (new, every text in both languages), `extension/src/popup/`, `extension/src/shared/settings.ts`, `extension/src/manifest.json`, the build, the mock tests, the README and the project instructions.
- No new permission and no new package.
