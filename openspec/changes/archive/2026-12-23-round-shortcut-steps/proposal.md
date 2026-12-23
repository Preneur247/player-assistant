# Proposal

## Why

After typing a shortcut step such as 6 seconds, − and + kept adding to it, giving 1, 11, 16 and so on, so getting back to a round step meant typing again.

## What Changes

- − and +, and scrolling over a shortcut step, go to the next multiple of 5 seconds, 0.25x or 5% below or above the current step: from 6 seconds, + gives 10 and − gives 5.
- A step that already is such a multiple changes by the same amount as before.
- The Seek step is called Time, as in the Status tab.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: what − and +, and scrolling, change a shortcut step to.

## Impact

- `extension/src/popup/popup.ts`: the next step of a stepper, and the name in the feedback form's settings answer.
- `extension/src/popup/popup.html`: the name of the Time step.
- `extension/tests/mock/popup.spec.ts`: tests for steps between two multiples.
- The requirements this changes are added by `add-popup-settings` and `scroll-steps`; archive those first. The name is changed in their specs and in those of `add-popup-support`.
