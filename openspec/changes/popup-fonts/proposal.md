## Why

The popup uses the fonts of the system, so its text has another look and width on Windows than on macOS. No line height is set either, so each font sets its own: a row with Chinese text is higher than one with English, which would move the layout between languages.

## What Changes

- The popup brings its own fonts, the same on every system: Inter for Latin text, digits and symbols, and Noto Sans TC for Chinese.
- All text is one of four, the same in both languages, in place of the sixteen sizes and five weights before: 19 px in 700, 17 px in 500 or 400, and 15 px in 400.
- The popup is 400 by 560 px, from 360 by 540, so the larger text fits without scrolling.
- Reset to defaults and Add a site are centered, in the color of the text with only their symbol in red, so they no longer look like the red titles.
- The English titles are no longer in capitals.
- Every text has a set line height, so the rows are as high in any language.
- The title of the video, which can have any character, shows in Inter and, for the rest, the system's font.
- The pause symbol is drawn, and the signs for removing a site and between two caption languages are ones Inter has.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the fonts of the popup, the sizes and weights of its text, and the height of its rows.

## Impact

- `extension/src/popup/` (`popup.css`, `popup.html`, the Status and the excluded sites), `extension/build.mjs`, the mock tests, the README and the project instructions.
- New development packages: the two fonts and a tool that cuts a font down to some characters. The extension grows from about 70 KB to about 200 KB, the popup's Chinese texts included.
- No new permission. Chrome 119 stays the oldest version.
