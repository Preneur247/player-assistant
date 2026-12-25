# Proposal

## Why

A muted video keeps its volume, so after M the popup still shows Volume `100%` with a full bar, though nothing is heard.

## What Changes

- While the video is muted, Volume shows "Muted" with an empty bar, and its volume again once it is not.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the status answer and the Volume row.

## Impact

- `extension/src/shared/messages.ts` and `extension/src/content/status.ts`: whether the video is muted, in the status.
- `extension/src/popup/popup.ts` and `extension/src/popup/popup.css`: the Volume row.
