# Proposal

## Why

Reports from a tab's videos are handled one by one, whatever video they are about, so the toolbar icon and the controlled video can end up wrong:

- Switching to another video sometimes leaves the icon gray: Chrome does not finish changing it in the order it was asked to, and the off report of a video on the page can arrive after the on report of one in an iframe.
- Two videos in different frames that start together release each other: no video is on, while the icon stays red.

## What Changes

- Each video that turns on carries when it did. The tab's latest one stays on, and only the earlier ones are released.
- The icon follows the frame that turned on last: an off report from another frame leaves it as it is.
- A tab's icon changes one at a time, each once Chrome has finished the one before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: which video stays on when several turn on, and which reports the toolbar icon follows.

## Impact

- `extension/src/shared/messages.ts`: when a video turned on, in the on, off and release messages, and which of two is the later.
- `extension/src/background/background.ts`: the frame that turned on last in each tab, and the icon changes in order.
- `extension/src/content/activation.ts`: when the video turned on, and releasing only an earlier one.
- `extension/tests/`: the order of the reports and of the icon changes, and two videos starting together.
