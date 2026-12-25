# Proposal

## Why

With a speed step such as 0.1, the speed is not what adding and subtracting on paper gives: three presses of `Q` from 1 give 0.7000000000000001, which the popup shows in full, and from 0.1 one more gives a tiny number instead of 0. Chrome refuses speeds between 0 and 0.0625, so that press fails and `Q` is stuck.

The popup also saves some steps far too small to do anything: 0.0000001 passes the check for at most 5 characters, since it is counted as `1e-7`.

## What Changes

- `E` and `Q` give the exact decimal speed, so 1 goes down to 0 in ten steps of 0.1.
- The popup shows the speed to four decimals at most, also one the site set.
- A shortcut step is at least 0.001 seconds, 0.001x or 1%, and a field takes only digits and a decimal point.
- A speed Chrome refuses is passed over: `Q` goes on to 0, `E` to 0.0625.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: the speed `E` and `Q` give.
- `popup-settings`: the speed the Status tab shows, and the checks of a typed step.

## Impact

- `extension/src/content/shortcuts.ts`: the next speed.
- `extension/src/shared/limits.ts`: the slowest speed above 0 Chrome plays at, rounding a speed, and the smallest steps.
- `extension/src/popup/popup.ts`: the speed shown, and reading a typed step.
- `extension/src/shared/settings.ts`: the check of a step.
