# Proposal

## Why

Changing a shortcut step in Settings by more than a little takes many clicks on − or +, or typing the value. Scrolling over it is quicker.

## What Changes

- Scrolling up over a shortcut step in Settings raises it, and scrolling down lowers it, by the same amounts and with the same checks as + and −.
- The value and the Guide's amounts change while scrolling; the step is saved once the scroll stops, or when the popup closes before that.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: scrolling as another way to change a shortcut step.

## Impact

- `extension/src/popup/popup.ts`: scrolling over a stepper.
- `extension/src/shared/steps.ts`: changing a step without saving it.
- `extension/tests/mock/popup.spec.ts`: tests for scrolling.
- The stepper requirements this builds on are added by `add-popup-settings`; archive it first.
