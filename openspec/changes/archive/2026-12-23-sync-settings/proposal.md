# Proposal

## Why

Settings are kept in `chrome.storage.local`, so each computer has its own. Kept in `chrome.storage.sync`, they follow the user's Chrome profile to every computer signed in to it.

## What Changes

- Every setting is stored in `chrome.storage.sync`: the shortcut steps, "When a video starts playing", "Click outside the video" and "When it scrolls out of view".
- The content scripts and the popup read them from, and follow changes to, sync storage. A setting changed on another computer applies once Chrome syncs it, without reloading.
- An update moves what older versions stored in local storage to sync storage, renaming the old offset keys as before, and keeps any setting sync storage already holds from another computer.
- Without Chrome sync, sync storage still works and stays on the computer, as local storage did.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: shortcut step storage, and moving stored settings on update.
- `keyboard-shortcuts`: the shortcut steps follow sync storage.
- `video-activation`: the Turn on and Turn off settings are stored in sync storage.
- `netflix-integration`: the Netflix content script reads the shortcut steps from sync storage.
