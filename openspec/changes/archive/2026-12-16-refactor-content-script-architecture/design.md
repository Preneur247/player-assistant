# Design

## Context

See proposal.md for motivation. Today:

- `pa.js` (isolated world, all frames, regular sites) and `pa4nf.js` (Netflix main world, loaded through a `<script src>` tag that `inject.js` appends) each implement the same key switch for A/D/Q/E/R/W/S/Home/End and digits, the same modifier-key check, the same `getValidValue` clamp and the same volume rounding.
- Defaults `{5, 0.25, 0.10}` appear in `pa.js`, `inject.js` and `popup.js`; the 16x speed and 1.0 volume limits appear in `pa.js` and `pa4nf.js` (clamp and status reply), and the offset ranges (time 0–99999, speed 0–16, volume 1–100) are hard-coded in `popup.js`.

Constraints: plain JavaScript, no build step, `source/` loads unpacked as is. `pa4nf.js` must keep running in the page's main world to reach `netflix.appContext`.

## Goals / Non-Goals

**Goals:**
- One definition each of defaults, limits and the key-to-action mapping.
- Each site script only knows how to drive its player and its own extra rules.

**Non-Goals:**
- Changing any shortcut, activation rule, popup UI or propagation behavior.
- Moving the Netflix script to `"world": "MAIN"`, checking `postMessage` senders, reworking the message protocol or popup status path, switching to `storage.onChanged`, or renaming files. Each can be its own change later.
- Fixing the volume-offset lower bound (`value <= 1` rejects 1%) or the popup's `www.netflix.com` URL check.
- Automated tests.

## Decisions

### 1. Shared code as plain scripts on one namespace
Add `source/js/shared/constants.js` and `source/js/shared/shortcuts.js`. Each attaches one frozen sub-object to `globalThis.PlayerAssistant` (`constants`, `shortcuts`), creating the namespace if it does not exist yet.
- Alternative: ES modules. Rejected: content scripts cannot be modules without a build step, and `pa4nf.js` is loaded as a classic script tag.
- Alternative: pass limits to `pa4nf.js` inside the existing `init` message. Rejected: it covers constants but not the key mapping, which is code.

### 2. Loading per context
- Regular sites: the manifest entry lists `shared/constants.js`, `shared/shortcuts.js`, then `pa.js`. All three share the isolated world, which the page cannot see.
- Netflix isolated world: the manifest entry lists `shared/constants.js` before `inject.js`, for the default offsets.
- Netflix main world: `inject.js` appends script tags for `shared/constants.js`, `shared/shortcuts.js` and `pa4nf.js` in that order with `async = false`, so they run in insertion order. Both shared files join `pa4nf.js` in `web_accessible_resources` for Netflix.
- Popup: `popup.html` loads `js/shared/constants.js` before `js/popup.js`.
- `background.js` has no duplicated values and is not touched.

### 3. Shortcut table plus site code
`shortcuts.js` provides:
- `getAction(event)`: returns `null` when Ctrl/Alt/Shift/Meta is held; otherwise maps `event.code` to an action name (`seekForward`, `seekBackward`, `speedUp`, `speedDown`, `speedReset`, `volumeUp`, `volumeDown`, `toggleFullscreen`, `toggleMute`, `togglePlay`, `nextEpisode`, `toggleCaptions`, `jumpToStart`, `jumpToEnd`), or `event.key` `0`–`9` to `jumpToFraction` with the fraction, or `null`.
- `clamp(value, limit)`, `nextSpeed(current, delta)` and `nextVolume(current, delta)` (rounded to two decimals, then clamped), using `PLAYBACK_LIMITS` from `constants.js`.

Each site script keeps a `switch` on the action name and ignores actions it does not support:
- `pa.js`: HTML5 `<video>` calls; keeps click activation, the mouse-position and input/contenteditable gating, unmute on volume keys, the 300 ms deferred toggles for Space/F/M, and its exact `preventDefault`/`stopImmediatePropagation` calls per key.
- `pa4nf.js`: player-API calls (milliseconds, `setVolume`, text tracks); keeps the watch-page and session gating, skip-intro on `S`, next episode on `N`, captions on `C`, the catch-all `try`, and never stops propagation.
- Alternative: an adapter object per site with one method per action and a shared dispatcher. Rejected for now: the per-key propagation rules and Netflix's `S` special case make a generic dispatcher harder to read than a short switch.

### 4. Playback limits and offset limits kept apart
`constants.js` has `PLAYBACK_LIMITS` (the range the video's speed and volume may reach, bounds included, volume as a 0–1 fraction) and `OFFSET_LIMITS` (the range of an offset typed in the popup, bounds excluded, volume in percent). Only the popup uses `OFFSET_LIMITS`.
- Alternative: one `LIMITS` set for both. Rejected: the speed maximum happens to be 16 in both, but the two have different units and bound rules, and changing one must not change the other.

### 5. Main-world namespace on Netflix
On Netflix the shared scripts run in the page's main world, so `PlayerAssistant` is a global on Netflix's `window`. `pa4nf.js` captures it into a local constant and deletes the global when it starts.

## Risks / Trade-offs

- [Regressions with no automated tests] → Task 5.2 walks every scenario in `openspec/specs/` by hand on a regular site, an embedded iframe video and Netflix.
- [Script tags run out of order and `pa4nf.js` starts without the namespace] → `async = false` keeps insertion order for dynamically added scripts; 5.2 checks Netflix shortcuts after a fresh load.
- [Namespace briefly visible to Netflix's own scripts] → captured and deleted at start; it holds only constants and pure functions.
- [More web-accessible files on Netflix] → limited to `https://*.netflix.com/*`; the files contain no secrets.

## Migration Plan

Ship as a normal extension update. Storage keys are unchanged, so saved offsets carry over. Rollback is reinstalling the previous version.
