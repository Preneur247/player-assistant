# Proposal

## Why

− does nothing at 0.25x, though 0.001 can be typed, so the buttons and the fields do not agree on the smallest step. Nothing shows either whether a step was saved or refused: a refused one only jumps back.

## What Changes

- Below 5 seconds, 0.25x and 5%, − and + go on in smaller steps, one in the first digit: 0.25, 0.2, 0.1, 0.09, down to the smallest step a field takes.
- A saved step shows a green border and a ✓ in place of its unit for a moment.
- A refused one, typed or by a button that cannot go further, shakes with a red border and red digits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the amounts of − and +, and what a step shows once saved or refused.

## Impact

- `extension/src/popup/popup.ts`: the next step, and showing the result.
- `extension/src/popup/popup.css`: the animations.
