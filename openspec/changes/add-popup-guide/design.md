# Design

## Context

The popup from `add-popup-shell` is a header, a tab row with one main area per tab, and a footer with the `?` button. `popup.ts` selects a tab by setting `aria-selected` on the tab and `hidden` on its area.

## Goals / Non-Goals

**Goals:**
- Show the Guide in the same popup, from `?`, and return to where the user was.

**Non-Goals:**
- Final wording; the user will adjust it.
- Changing offsets from the Guide (phase 4).

## Decisions

### 1. Two views in the popup body
- **What:** The tab row and the main areas sit in one view; the Guide, with its own bar and content, in another. `?` hides the tab view and shows the Guide view; Back does the opposite.
- **Why:** Hiding the whole tab view leaves its selection untouched, so Back returns to the same tab with no state to remember.
- **Alternative:** A fourth, hidden tab. Rejected: it would need its own rule in tab selection and would lose which tab was selected.

### 2. The Guide is static markup
- **What:** The steps and shortcut rows are written in `popup.html`, with `<kbd>` for each key.
- **Why:** The content changes only when the shortcuts do, and the user will edit its wording; markup is the easiest place to do that.
- **Alternative:** Generating rows from the key table in `shortcuts.ts`. Rejected: the table has no labels or groups, and it would tie the Guide's wording to code.

### 3. Amounts filled from storage
- **What:** Each amount is an element marked with its offset's storage key, filled from `loadOffsets` when the popup opens; the defaults are written in the markup.
- **Why:** The Guide stays right once Settings can change the offsets.

## Risks / Trade-offs

- [The Guide's list can drift from the real shortcuts] → A test checks that the Guide shows every key the shortcuts use.
