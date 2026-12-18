# Proposal

## Why

On regular sites Player Assistant only turns on after the user clicks a video, so a video started some other way, such as by autoplay, the site's own play button outside the video, or the next video in a playlist, gets no shortcuts until the user thinks to click it. The video that just started playing is almost always the one the user wants to control, so it can turn on by itself.

## What Changes

- On regular sites, a `<video>` that starts playing becomes the controlled video by itself, muted or not, and so does one that was already playing before the content script ran. Muted videos count because many sites, such as Instagram stories, start their videos muted until the user interacts with the page.
- Any such video takes over from the current one, including one the user clicked.
- A video turned on by itself gets the shortcuts without a click.
- A click outside any video turns Player Assistant off, instead of keeping it on with the shortcuts paused, so the icon shows whether the keys work.
- Clicking a video still turns it on.
- Pausing the controlled video keeps it controlled.
- Only one video per tab is controlled, across frames: when a frame turns a video on, other frames release theirs.
- A controlled video that the page removes or hides is released, such as when a single-page site like YouTube navigates away from it.
- Auto activation is always on for now; the popup redesign adds a setting to turn it off, and may make it skip muted videos.
- Netflix uses the same activation as regular sites, on every Netflix page: it turns on when a video plays or is clicked, instead of as soon as the watch page shows a video, and off when its video is removed or hidden, such as when leaving the watch page, or after a click outside it. Browse-page trailers now turn it on too; Netflix's player commands still run only while an episode is watched. Between episodes the icon turns off and on again, since Netflix replaces the `<video>`.
- The nudge for a video stuck before its buffered data is removed: it seeked back to where the video was and never helped.
- Clicks a page script makes are ignored, and clicks are listened for at once when the content script starts after the page has loaded.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: a video that starts playing turns on by itself; one controlled video per tab across frames; a removed or hidden video is released; a click outside any video turns it off; the stuck buffer nudge is removed.
- `netflix-integration`: Netflix uses the same activation as regular sites, on every Netflix page.
- `keyboard-shortcuts`: shortcuts work while a video is active, without the separate check that the last click was inside it.

## Impact

- Code: a new `extension/src/shared/activation.ts` with the whole activation, used by `extension/src/content/generic.ts` and `extension/src/content/netflix.ts`, which only supply their player; `extension/src/background/background.ts` (telling other frames to release their video).
- Tests: new stand-in cases in `extension/tests/mock/` for auto activation, frames and Netflix; the stand-in browser already allows autoplay, and the stand-in Netflix video is clicked for the existing Netflix tests to turn on.
- The real Netflix needs a manual check.
- Docs: `README.md` is left for later.
- Keys still reach only the frame that has keyboard focus, so a video turned on by itself inside an iframe the user has not clicked gets its shortcuts once the user clicks it.
- No new permissions, dependencies or stored data.
