## Why

The popup has texts and attributes that only screen readers use. They are translated, tested and kept up to date with the rest, and the project does not aim to support screen readers.

## What Changes

- The seven texts that only screen readers read are gone, in both languages, and so are the names given to buttons for them.
- The attributes that only screen readers use are gone. Those the styles or the scripts read, such as whether a switch is on, stay.
- Nothing the user sees or clicks changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the menu button is no longer marked for screen readers.

## Impact

- `extension/src/popup/`, `extension/src/_locales/`, the mock tests and the project instructions.
- With a screen reader, buttons that show only a symbol, such as `?` and ×, and the switches have no name.
