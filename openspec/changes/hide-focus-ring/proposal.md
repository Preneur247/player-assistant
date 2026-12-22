# Proposal

## Why

A video with the browser's own controls takes the focus when it is clicked, and Chrome draws a focus ring around it at the next key press. Player Assistant is used by pressing keys on a clicked video, so the ring shows most of the time, in the page and as a thin line at the edges of the screen in fullscreen.

## What Changes

- The controlled video shows no focus ring, whether Chrome's own or one the site styles.
- The video keeps the focus, so its own controls and the site's keys work as before.
- Once the video is turned off, its outline is as the site set it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: the controlled video shows no focus ring.

## Impact

- `extension/src/shared/activation.ts`: the outline of the controlled video.
- `extension/tests/mock/generic.spec.ts`, `extension/tests/real/sites.spec.ts`: tests.
- A keyboard user who moves the focus to the controlled video with Tab sees no ring around it; the buttons inside its controls keep theirs.
