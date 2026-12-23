# Proposal

## Why

Clicking elsewhere on the page turned the video off, and the shortcuts stopped working until it was clicked again. Text typed in a field already reaches the page while a video is on, so the click need not turn it off.

## What Changes

- "You click outside the video" in Settings is off by default: a click elsewhere on the page leaves the video on.
- Whoever wants the click to turn it off can still switch it on. A stored choice is kept.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: the default of the setting, and the scenarios that relied on it being on.
- `netflix-integration`: what turns a video off by default.
- `popup-settings`: the default the switch and the feedback form show.

## Impact

- `extension/src/shared/settings.ts`: the default.
- `extension/src/popup/popup.html`: the switch before the settings are read.
- `extension/src/popup/popup.ts`: the example in the feedback form's comment.
- `extension/tests/mock/generic.spec.ts`, `extension/tests/mock/popup.spec.ts`: tests that relied on the old default.
- `extension/tests/real/sites.spec.ts`: leaving a YouTube video is tested without the home page's previews turning it on.
