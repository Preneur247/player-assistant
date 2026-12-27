# Proposal

## Why

A video inside a web component's shadow root does not turn on when it starts playing, as on Reddit: the browser keeps its media events inside the shadow root, and the content script listens on `window` only. The user has to click the video first.

## What Changes

- A video inside an open shadow root turns on once it plays, by the same rules as any other video, whichever frame it is in, how deep its shadow root is nested, and also when the page adds it later.
- The content script is told of a new shadow root as a video in it plays, so it does not keep looking through the page.

Out of scope: closed shadow roots, which the `support-closed-shadow-roots` change adds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: a video that plays inside an open shadow root.

## Impact

- `extension/src/content/activation.ts`: where the auto activation listens.
- `extension/src/content/shadow-root-events.ts`: new, a main-world script on every site; added to `manifest.json` and `build.mjs`.
- `extension/tests/`: videos that play inside shadow roots; Archive.org's video now turns on by playing.
