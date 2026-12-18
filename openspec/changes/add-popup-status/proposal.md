# Proposal

## Why

The Status tab is empty since `add-popup-shell` removed the old status bars. This change, phase 3 of the v2.0.0 popup redesign, fills it: what video Player Assistant controls in this tab and where its playback is, or how to turn it on when no video is controlled.

## What Changes

- With a controlled video, Status shows:
  - its cover, title and site, and whether it is playing or paused;
  - Time (current and total), Speed and Volume rows, each with a bar.
- The cover fills the width of the popup, with the title and site over it, and the popup is 360 by 540 pixels.
- The values update every 0.5 seconds while the popup is open.
- With no controlled video, Status shows "No video turned on", how to turn one on, and a "How to use" button that opens the Guide.
- The content script's answer to the status request is grouped into the playback (time, duration, speed, volume, and now whether it is paused) and the video's details: site, title and cover. The highest speed and volume, the same on every site, are no longer sent; the popup reads them from the shared limits.
- The cover is a thumbnail of the video (the site's media artwork, the video's poster or a captured frame), or the site's icon when there is none. The details are read when the video turns on or its source changes, not on every request.
- On Netflix, which gives the media session nothing, Player Assistant sets it to the watched episode's title and still, or the film's title and artwork, from what Netflix has loaded; the Status shows those.
- Live streams have no total time; they show `--:--` for now.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the Status tab, and the details in the status answer.
- `netflix-integration`: the watched episode or film in the media session.

## Impact

- `extension/src/shared/status.ts`: the paused state and the video's details in the Status.
- `extension/src/shared/activation.ts`: passes the active video to the status.
- `extension/src/content/netflix-player.ts`: names the watched episode or film in the media session.
- `extension/src/popup/`: the Status tab in `popup.html`, `popup.css` and `popup.ts`, reusing the old status bars' code.
- `extension/tests/mock/popup.spec.ts`: Status tests; `netflix.spec.ts` and its stand-in page: the Netflix details.
- `add-popup-shell` and `add-popup-guide` add the popup requirements this change builds on; archive them first.
