# Design

## Context

Today the background worker turns the popup on and off per tab with `chrome.action.setPopup`, following the content scripts' on/off reports, and the manifest has no default popup. The tests read whether Player Assistant is on in a tab from `chrome.action.getPopup`, because Chrome has no API to read a tab's icon back. About 80 test lines rely on that through `getToolbarState` and `activate` in `tests/fixtures.ts`.

The layout follows the mockup the user agreed to (popup-redesign phase 1):
- 320 px wide;
- a red gradient header (`#e8141c` to `#b00c12`) with the logo and the name;
- three tabs with an icon above each label, the selected one red with a red underline;
- a footer with the version on the left and a round red `?` on the right.

## Goals / Non-Goals

**Goals:**
- Make the shell that phases 2–5 fill in without changing it: header, tabs, one main area per tab, footer.
- Keep every test that relies on on/off working, by reading the state from the icon instead.

**Non-Goals:**
- What the tabs and the Guide contain (phases 2–5).
- Any change to activation, the shortcuts or the icon images.

## Decisions

### 1. One popup for every tab, set in the manifest
- **What:** `action.default_popup` is `popup/popup.html`, and the background worker no longer calls `setPopup`.
- **Why:** Nothing per tab remains to manage.
- **Alternative:** Setting the popup on every tab at runtime. Rejected: it needs a listener for every new tab, and it does the same thing as the manifest.

### 2. Tabs as buttons with ARIA tab roles
- **Markup:**
  - each tab is a `<button role="tab">` with `aria-selected` and `aria-controls`;
  - each main area is a `<section role="tabpanel">`, with `hidden` on all but the selected one;
  - a `data-tab` name ties a tab to its area.
- **Script:** `popup.ts` selects a tab by setting `aria-selected` and `hidden`; the CSS styles the selected tab from `[aria-selected="true"]`.
- **Why:** The state lives in one attribute that the tests and assistive technology read the same way.
- **Alternative:** Radio inputs with CSS only. Rejected: harder to style as tabs, and they don't map to tab semantics.

### 3. Version from the manifest
- **What:** The footer shows `v` + `chrome.runtime.getManifest().version`.
- **During development** this is the released version (1.2.1), not `version_name`, so the footer reads `v2.0.0` once the release bumps the version.
- **Alternative:** `version_name`. Rejected: it carries the dev date, which users never see.

### 4. The `?` button is in place but inert
- **What:** a `<button>` with an accessible name ("Guide") and no handler; phase 2 adds the Guide.
- **Why:** The footer layout stays fixed from now on.

### 5. Tests read on/off from the icon the worker sets
- **How:**
  - the `background` fixture wraps `chrome.action.setIcon` in the worker before any page opens;
  - the wrapper records whether each tab's last icon is the on or the off icon, then calls the real function;
  - `getToolbarState` reads that record. A tab with no record is off, as the manifest's default icon is.
- **Why:** It checks the same thing users see, with no change to the extension.
- **Alternative:** A per-tab title such as "Player Assistant: on", read with `chrome.action.getTitle`. Rejected: it changes what users see only to make it testable.
- **Status requests** that the popup used to send are sent by the tests from the worker with `chrome.tabs.sendMessage`, as the Status tab will in phase 3.

### 6. Remove the popup-only offset code
- **What goes:** `saveOffset`, its checks and `OFFSET_LIMITS` were only used by the offset buttons, so they go with them.
- **What stays:**
  - the offset type, the defaults, `loadOffsets` and `keepOffsetsUpToDate`, which the content scripts use;
  - the `AskMessage` type in `popup.ts`, which the content scripts answer.
- **Phase 4** writes its own settings code for the new controls.

## Risks / Trade-offs

- [The worker could restart during a test, losing the `setIcon` wrapper and its record] → Tests are short and the worker stays alive while Playwright is attached to it. A test that reloads the extension would need to wrap it again; none does.
- [Users cannot change offsets until phase 4] → The user chose this. Stored offsets keep working. Phases ship one PR at a time to main, but only a release publishes them, so no user sees the gap unless a release is cut between phase 1 and phase 4.
- [`add-auto-activation` modifies "Toolbar icon and popup reflect activation", which this change removes] → Archive it before this change.
