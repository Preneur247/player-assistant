# Proposal

## Why

The toolbar icon can disagree with whether a video is on:

- It stays red when the page removes or navigates the iframe holding the controlled video, since the script there is gone before it reports.
- It is gray after going back to a page Chrome kept: the video is still on and the keys work, but Chrome reset the icon when the page was left and nothing reports again.

## What Changes

- A frame with a controlled video reports off when its page goes away.
- A page Chrome kept and shows again reports on when its video is still on.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: the toolbar icon when a page goes away or comes back.

## Impact

- `extension/src/content/activation.ts`: the reports when a page goes away and is shown again.
- `extension/tests/`: the icon tests, and an option for a browser that keeps pages, which Playwright turns off.
