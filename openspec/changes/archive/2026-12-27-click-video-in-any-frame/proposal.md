# Proposal

## Why

A click is only looked at by the frame it lands in, so clicking a video does not always turn it on:

- An iframe drawn over a video, such as an ad, takes the click, and the video beneath stays off. The same goes for an element drawn over an iframe that holds the video.
- With "You click outside the video" on, a click in another frame than the video's, such as the article around an embedded player, leaves the video on.
- An iframe without an address of its own (`about:blank`, `srcdoc`, `blob:` or `data:`) does not run the content script, so a video inside it never turns on.

## What Changes

- A click where a video is turns that video on, whichever frame it is in and whatever is drawn over it. The clicked frame looks at that point first, then passes the click to the frames around it and to the iframes at that point.
- With the setting on, a click outside the video turns it off whichever frame the click is in.
- The keyboard focus stays where the user clicked; the shortcuts still work there with the `control-video-from-any-frame` change.
- The content script also runs in iframes without an address of their own.
- **BREAKING** The extension needs Chrome 119 or newer, up from 111, for running in those iframes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: which frames the content script runs in, how a click finds the video, and a click outside it in another frame.

## Impact

- `extension/src/manifest.json`, `extension/build.mjs`: the iframes to run in and the oldest Chrome supported.
- `extension/src/content/activation.ts`: finding the clicked video.
- `extension/src/content/frames.ts`: new, passing a click between frames.
- `extension/tests/`: a click on a video in the page, a shadow root and an iframe, also under other elements and iframes.
