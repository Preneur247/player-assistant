# Proposal

## Why

A video turns on by itself only once each time it is played. When it is turned off by anything but the user, it stays off while it plays on, so the icon is gray and the keys do nothing although a video is playing:

- an ad or a preview takes over and then goes away, in the page or in an iframe;
- the page hides the video, or its iframe, and shows it again;
- the page takes a video out and puts it back to play again, as a feed that reuses its players does: the pause in between is not seen, so the new playback does not count as one.

With "Video out of view" on, a video that starts playing out of view also takes control from the one being watched, and is then turned off, which leaves none on.

## What Changes

- A video that plays on turns on again once no video of the tab is on, unless the user turned it off by clicking outside.
- A video's pause is also seen while it is not in the page.
- With "Video out of view" on, a playing video turns on by itself only while it is in view.
- Switching to another video in the same frame no longer reports the first one off, so a video playing in another frame does not turn on in between.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: when a video that plays on turns on again, and playing out of view.

## Impact

- `extension/src/content/activation/auto-activation.ts`: when a playing video turns on, and which playing videos are in view.
- `extension/src/content/activation/click-activation.ts`, `extension/src/content/controls/active-video.ts`: which videos the user turned off by clicking outside.
- `extension/tests/`: the cases above.
