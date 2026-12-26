# Proposal

## Why

A page can close a shadow root, which hides it from scripts. A video inside one never turns on, neither by playing nor by a click. A key typed into a text field inside one looks like it goes to the element holding the shadow root, so while a video is on, typing runs shortcuts.

## What Changes

- A video inside a closed shadow root turns on by playing and by a click, by the same rules as one inside an open shadow root. So does one in an iframe inside a closed shadow root.
- A key typed into a text field inside a closed shadow root goes to the field and runs no shortcut.
- One module looks into shadow roots, open or closed, for everything that needs to: playing, clicks, iframes and typing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: closed shadow roots.
- `keyboard-shortcuts`: typing inside a closed shadow root.

## Impact

- `extension/src/content/shadow-roots.ts`: new, the shadow roots in a frame.
- `extension/src/content/activation.ts`, `extension/src/content/frames.ts`, `extension/src/content/shortcuts.ts`: use it.
- `extension/tests/`: videos and text fields inside closed shadow roots.
