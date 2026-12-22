# Proposal

## Why

Some sites build their player as a web component, with the `<video>` inside a shadow root: Archive.org in one, the BBC in two, one inside the other. A click on such a video does not turn Player Assistant on, since the page's own element lookups stop at the shadow root, so the shortcuts never work there.

## What Changes

- A click also finds a video inside open shadow roots, however deep, by the same rules as any other video.
- Not changed: a video inside a shadow root that starts playing without a click on it does not turn on by itself, since its media events do not leave the shadow root. Closed shadow roots are left alone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: which videos a click finds.

## Impact

- `extension/src/shared/activation.ts`: finding the clicked video.
- `extension/tests/mock/`, `extension/tests/real/sites.spec.ts`: tests.
