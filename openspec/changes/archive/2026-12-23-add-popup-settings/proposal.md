# Proposal

## Why

The Settings tab has been empty since `add-popup-shell` removed the old offset buttons. This change, phase 4 of the v2.0.0 popup redesign, fills it: the shortcut steps the shortcuts use, and how a video is turned on and off.

## What Changes

- Settings shows three sections:
  - **Shortcut steps**: Time (seconds), Speed (x) and Volume (%), each a field with − and + buttons, and a "Reset to defaults" button.
  - **Turn on**: "Click a video", always on, and "When a video starts playing", a menu of Off, Any Video and With Sound.
  - **Turn off**: "Click outside the video" and "When it scrolls out of view", a switch each, the first on by default and the second off.
- The shortcut steps work as the old offset buttons did: the same checks and maximums, saved on Enter, on leaving the field and on − or +. − and + step by 5 seconds, 0.25x and 5%.
- The offsets are renamed shortcut steps, in the code and in storage: `time_step`, `speed_step` and `volume_step`. An update moves values stored under the old `*_offset` keys.
- The Turn on and Turn off controls come first as controls only; each setting's behavior lands in its own commit of this change, which adds its requirement:
  - When a video starts playing: Off turns automatic activation off; With Sound turns on only a video that is not muted and whose volume is above 0.
  - When it scrolls out of view: the controlled video turns off once it is fully out of view, and on again once it scrolls back, unless another video was turned on or the user clicked outside it meanwhile.
  - Click outside the video: while it is off, such a click leaves the video on.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the Settings tab and its shortcut steps, and their storage keys.
- `keyboard-shortcuts`: the shortcut steps the content scripts read from storage.
- `video-activation`: the Turn on and Turn off settings, in later commits.
- `netflix-integration`: Netflix's shortcuts use the shortcut steps, and its videos turn on and off as the settings allow.

## Impact

- `extension/src/shared/offsets.ts`, `limits.ts`: the saving logic and offset limits removed by `add-popup-shell`, restored as they were, then renamed to `steps.ts` and step limits.
- `extension/src/background/background.ts`: moves the stored offsets to the new keys on update.
- `extension/src/popup/`: the Settings tab in `popup.html`, `popup.css` and `popup.ts`.
- `extension/src/shared/activation.ts`: the Turn on and Turn off settings, read from storage.
- `extension/tests/mock/popup.spec.ts`: Settings tests.
- `add-popup-shell` removed the old offset requirements and `add-popup-guide` adds the Guide amounts; archive both first.
