# Proposal

## Why

The Guide says a video turns on automatically when it starts playing. With the Video playing setting on Off, or on With Sound for a muted video, it does not.

## What Changes

- The Guide, and the same steps in the README, say this is what happens by default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: what the Guide says about turning on when a video plays.

## Impact

- `extension/src/popup/popup.html`: one sentence in the Guide.
- `README.md`: the same sentence.
- `extension/tests/mock/popup.spec.ts`: the sentence.
- Out of scope: the Status tab's "Play or click a video to turn it on.", which stays as it is.
