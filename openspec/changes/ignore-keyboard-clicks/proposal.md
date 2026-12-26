# Proposal

## Why

Pressing a focused button with Space or Enter makes the browser send a click, at the point (0, 0). The content script takes it for a click there: with "You click outside the video" on, the video turns off, such as after pressing the player's own play button with Space. A video at the page's top-left corner turns on.

## What Changes

- A click made with the keyboard no longer turns a video on or off.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: which clicks count.

## Impact

- `extension/src/content/activation.ts`: the click handler.
- `extension/tests/mock/generic.spec.ts`: buttons pressed with the keyboard.
