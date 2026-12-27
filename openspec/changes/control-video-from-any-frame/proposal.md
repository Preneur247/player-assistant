# Proposal

## Why

With the controlled video in one frame, such as an embedded player, a click in another frame, such as the article around it, takes the keyboard there. With "You click outside the video" off, the toolbar icon stays red but the shortcuts do nothing.

## What Changes

- The shortcuts keep working after a click in another frame: each shortcut goes to the frame of the video, by way of the background worker.
- This is so for every controlled video, also one that turned on by playing, whether or not the user ever clicked its frame. Setting "Video playing" to "With Sound" keeps muted videos, such as most ads, from taking the page's keys.
- An iframe that loads after the video turned on has the background worker check where it is, so the shortcuts work there too.
- When an iframe goes away with the controlled video, the page around it has the background worker check, so the icon turns off and the page gets its keys back. The iframe's own report is lost while the worker is asleep.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: shortcuts pressed in another frame than the video's.
- `video-activation`: a controlled video that goes away with its iframe.

## Impact

- `extension/src/background/background.ts`, `extension/src/shared/messages.ts`: telling every frame which one has the controlled video, also when it turns off, and passing shortcuts on.
- `extension/src/content/controls/active-video.ts`: which frame has the tab's controlled video, and running a shortcut on it, whichever frame it is in.
- `extension/src/content/controls/shortcuts.ts`: the keys of every site, Netflix's page included when the video is in another site's iframe on it.
- `extension/tests/`: shortcuts pressed in another frame than the video's.
