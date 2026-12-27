# Proposal

## Why

Some players, such as Plyr and Shaka Player, use a slider input (`<input type="range">`) as their progress or volume bar. A click on it leaves the focus there, and every key pressed in an `<input>` counts as typing, so the shortcuts stop working until the user clicks elsewhere, while the toolbar icon stays on.

## What Changes

- The shortcuts work while a slider input has the focus. The arrow keys, which are no shortcuts, still move the slider.

Out of scope: checkboxes, radio buttons and input buttons, which few players use and which need Space for themselves.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: which inputs count as a place for entering text.

## Impact

- `extension/src/content/controls/shortcuts.ts`: the check for typing.
- `extension/tests/mock/generic.spec.ts`: shortcuts pressed on a slider.
