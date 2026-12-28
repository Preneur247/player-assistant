## Context

`popup.css` names some of its colors in variables and repeats others in the rules. Red is one variable for both text and filled buttons.

## Goals / Non-Goals

**Goals:** a readable dark look, one place for the colors of each look, the light look unchanged.

**Non-Goals:** the toolbar icon and anything drawn on a page.

## Decisions

- **A script sets `data-theme` on the page** from the setting and `prefers-color-scheme`. The dark colors are then listed once, where a media query and an attribute would need them twice. CSS `light-dark()` would do without a script but needs Chrome 123, and the extension supports 119.
- **Red is split in two variables**: `--red` for text, lines and icons, which is lighter in the dark (6.1:1 on the background, where the light look's red has 3.7:1), and `--red-fill` for filled controls, the same in both.
- **The theme is stored in sync storage like the other settings, and the last one is also kept in the popup's `localStorage`**. Sync storage is read after the popup is first drawn, so a dark popup on a light system would flash white without it.
- **Theme is a row of three radio buttons** rather than a menu, since it sits at the end of the tab, where a menu would open past the footer.

## Risks / Trade-offs

- [The four rows of General need more height] → the rows of Settings are slightly lower, so the tab still fits without scrolling.
