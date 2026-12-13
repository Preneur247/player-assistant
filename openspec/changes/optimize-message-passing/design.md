# Design

## Context

Offsets live in `chrome.storage.local`. Today `generic.js` reads them once on start and the Netflix bridge reads them on start or on request; after that both rely on the popup's `change offset` broadcast. Both scripts run in the isolated world and can use `chrome.storage`; `netflix-page.js` runs in the main world and cannot.

## Goals / Non-Goals

**Goals:**
- Storage is the single source of offsets after start-up; the popup only writes it.
- One code path for loading offsets on start and on change in each script.

**Non-Goals:**
- Changing how `ask` is answered or how `action` reaches the background worker.
- Changing the start-up handshake between the bridge and the page script, or renaming `init`.

## Decisions

### 1. Watch `chrome.storage.onChanged` in the isolated-world scripts
`generic.js` and `netflix-bridge.js` add a `chrome.storage.onChanged` listener for the `local` area. On a change they read all offsets again with the same function they use on start, instead of applying `changes[key].newValue`.
- Re-reading treats a removed key like a missing one, so the default applies (for example when the background worker removes an old `volume_offset` on update).
- Alternative: keep the popup broadcast. Rejected: it messages tabs and frames with no receiver and duplicates what storage already knows.

### 2. Reuse `init` for offset updates on Netflix
On a storage change the bridge calls the function that already sends `init` with all stored offsets. `netflix-page.js` already fills in defaults and converts seconds to milliseconds there, so it only drops its `change offset` branch.

### 3. Remove the `content` target
`content` was only used by the `change offset` broadcast. `generic.js` and the bridge now accept only their own targets.

## Risks / Trade-offs

- [A storage change in another key also triggers a reload] → Only offsets are stored; a reload is cheap.
- [Archive order] → `optimize-internals` modifies the same popup and Netflix requirements; archive it first so this change's versions win.
- [No automated tests] → Compare with node scripts and check manually in Chrome on a regular site and on Netflix.
