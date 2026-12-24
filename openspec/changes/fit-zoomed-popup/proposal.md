# Proposal

## Why

Chrome keeps a popup within 600 pixels of height, and its default zoom enlarges the popup too. From 125% on, the popup's fixed height no longer fits: the bottom is cut off, with the footer and its `?` button out of sight. People who zoom in are those who need to see it best.

## What Changes

- When Chrome gives the popup less height than it needs, the popup takes the height there is: the header, the tabs and the footer stay in sight, and the main area or the Guide scrolls between them.
- The rows of Status and Support keep a readable height instead of being squeezed.
- At 100% nothing changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: how the popup fits a height smaller than its own.

## Impact

- `extension/src/popup/popup.css`: the popup's height, and the heights of the Status and Support rows.
- `extension/tests/mock/popup.spec.ts`: the popup at the heights of 125% and 150% zoom.
- Out of scope: zoom levels of 250% and above, where the popup is also too wide for Chrome's limit.
