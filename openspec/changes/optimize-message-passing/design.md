# Design

## Context

Offsets live in `chrome.storage.local`. Today `generic.js` reads them once on start and the Netflix bridge reads them on start or on request; after that both rely on the popup's `change offset` broadcast. Both scripts run in the isolated world and can use `chrome.storage`; `netflix-page.js` runs in the main world and cannot.

## Goals / Non-Goals

**Goals:**
- Storage is the single source of offsets after start-up; the popup only writes it.
- One code path for loading offsets on start and on change in each script.

**Non-Goals:**

## Decisions

### 1. Watch `chrome.storage.onChanged` in the isolated-world scripts
`generic.js` and `netflix-bridge.js` add a `chrome.storage.onChanged` listener for the `local` area. On a change they read all offsets again with the same function they use on start, instead of applying `changes[key].newValue`.
- Re-reading treats a removed key like a missing one, so the default applies (for example when the background worker removes an old `volume_offset` on update).
- Alternative: keep the popup broadcast. Rejected: it messages tabs and frames with no receiver and duplicates what storage already knows.

### 2. Reuse `init` for offset updates on Netflix
On a storage change the bridge calls the function that already sends `init` with all stored offsets. `netflix-page.js` already fills in defaults and converts seconds to milliseconds there, so it only drops its `change offset` branch. (Decision 7 later renames `init` to `offsets` and removes the page's request.)

### 3. Remove the `content` target
`content` was only used by the `change offset` broadcast. `generic.js` and the bridge now accept only their own targets.

### 4. Answer `ask` with `sendResponse` on every site
The popup sends `{ msg: 'ask' }` to the active tab with a callback and drops its URL check and its `runtime.onMessage` listener. The manifest already decides which content script runs in a tab, so the popup does not need to know.
- `generic.js` answers at once as before.
- `netflix-bridge.js` keeps each pending `sendResponse` and returns `true` from its listener, so Chrome keeps the request open, then answers every pending request when the page script posts the status back.
- The `ask` message has no `target`: `tabs.sendMessage` only reaches content scripts in that tab, and only one kind runs in each tab.
- Alternative: keep the separate `runtime.sendMessage` reply. Rejected: it needs the URL check, a second listener in the popup, and also reaches the background worker.

### 5. Silent frames without an activated video
`generic.js` runs in every frame. A frame where no video was clicked has no player and now ignores `ask` instead of throwing.

### 6. Netflix activation decided by the bridge
The state only depends on the URL and the DOM, which the isolated world shares with the page. `netflix-bridge.js` checks `location.href` against the watch-page pattern and looks for a `<video>`, and sends `action` to the background worker itself when the result differs from the last one it sent.
- A `MutationObserver` on the document schedules the check; checks are coalesced to at most one per 100 ms, since Netflix's UI changes the DOM constantly. In-app navigation always adds or removes the player, so no `history` hook is needed.
- `netflix-page.js` drops its `history.pushState`/`replaceState` wrappers, its `popstate` listener and its polling `init`. It keeps its own watch-page check before handling keys.
- The page no longer posts `action`, so nothing is lost if it starts before the bridge, and a stale poll can no longer turn the icon on outside a watch page.
- Alternative: Navigation API events in the bridge. Not chosen: unverified in the isolated world, and it would still need a check for the video appearing later.

### 7. One-way offsets with a fixed start order
The manifest entry for `netflix-page.js` gets `"run_at": "document_start"`; the bridge keeps the default `document_idle`. Chrome runs `document_start` scripts before `document_idle` ones, so the page is listening when the bridge starts.
- `netflix-page.js` starts with `DEFAULT_OFFSETS` (time converted to milliseconds) instead of 0 and only listens for `offsets`; it no longer posts an `init` request.
- `netflix-bridge.js` sends `offsets` with everything stored when it starts and on every storage change, and drops its `init` request handler.
- Until the bridge starts, the page uses the defaults. Netflix's player does not exist yet at that point, so no shortcut runs with them in practice.
- Running earlier is safe for the page script: at load it only adds `message` and `keydown` listeners, and it looks up the player and the `<video>` when a key is pressed.
- Alternative: keep the two-way handshake. Rejected: two meanings for one message name, and code in both scripts to cover a start order the manifest can fix.

### 8. A marked, same-window channel between page and bridge
Every message between `netflix-page.js` and `netflix-bridge.js` carries `channel: 'player-assistant'` next to `target`, and is posted with `window.location.origin` instead of `*`. A listener handles a message only if `event.source === window`, the channel matches and the target is its own; `event.data` is read with optional chaining, since Netflix also posts strings and `null`.
- `target` stays: every listener on the window, including the sender, receives each message, so the direction still has to be named.
- Alternative: `CustomEvent` on `document`. Not chosen: it has the same visibility to page scripts and needs serialized details.

### 9. Drop the `bg` target
`action` is the only runtime message left, and the background worker is its only listener since the popup no longer listens. `generic.js` and the bridge send `{ msg: 'action', value }`, and the background checks `msg`.

## Risks / Trade-offs

- [A storage change in another key also triggers a reload] → Only offsets are stored; a reload is cheap.
- [A frame keeps its video after another frame is activated] → `deactivateVideo` only runs inside the same frame, so a frame activated earlier still answers `ask`, and the first answer wins. Fixing it needs the background worker to track the active frame per tab; left for a later item.
- [Netflix page script never answers, e.g. no player yet] → The popup's request stays open until the popup closes and the bars stay empty, as before.
- [The observer runs on every DOM change on Netflix] → The callback only schedules a timer; the check itself (a regex and one `querySelector`) runs at most every 100 ms.
- [The start-order guarantee is wrong or changes] → The page would keep the default offsets until the next storage change. Check a fresh Netflix load in Chrome with a non-default offset.
- [Archive order] → `optimize-internals` modifies the same popup and Netflix requirements; archive it first so this change's versions win.
- [No automated tests] → Compare with node scripts and check manually in Chrome on a regular site and on Netflix.
