# Proposal

## Why

Every setting is stored under a key of its own, in one flat list that grows with each setting added. Grouped as the Settings tab shows them, they stay easy to find in the code and in storage.

## What Changes

- The settings are stored in three groups, one for each section of the Settings tab: `steps`, `turn_on_when` and `turn_off_when`.
- An update, or an install on a new computer, moves the settings of version 2.0.0, and of the versions before it, to their groups, so nobody loses their settings.
- The Settings tab's "Turn on" and "Turn off" become "Turn on when" and "Turn off when", and each setting under them finishes that sentence: "You click a video", "Video playing", "You click outside the video" and "Video out of view". The settings are named the same in the code and in storage, and in the feedback form.
- What each setting does stays the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: how the settings are stored, moving stored settings on update and install, and the words of the Turn on when and Turn off when sections.
- `video-activation`: where the Turn on and Turn off settings are stored.

## Impact

- `extension/src/shared/settings.ts`: the groups, their defaults, loading and saving.
- `extension/src/background/background.ts`: moving old settings on update and install.
- `extension/src/popup/` and `extension/src/content/`: read each setting from its group.
- `extension/tests/mock/`: the stored settings, and the updates from older versions.
- Another computer of the same Chrome profile still on 2.0.0 shows the defaults until it updates too.
- The requirements this changes are added by `add-popup-settings`, `sync-settings` and `add-popup-support`; archive those first.
