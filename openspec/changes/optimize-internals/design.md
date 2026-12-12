# Design

## Context

See proposal.md for motivation. After the shared-code refactor:

- `constants.js` holds `DEFAULT_OFFSETS` (`volume_offset: 0.10`), `PLAYBACK_LIMITS` (volume 0–1, bounds included) and `OFFSET_LIMITS` (both bounds excluded; volume 1–100 in percent).
- `shortcuts.js` `nextVolume` adds two fractions, rounds to two decimals and clamps to 0–1. `pa.js` and `pa4nf.js` pass the player's 0–1 volume straight in.
- `pa.js` and `pa4nf.js` report `cur_volume` as a fraction with `max_volume: 1`; the popup multiplies by 100 for the label and the button, and divides by 100 before saving.
- `background.js` only switches the per-tab icon and popup.

The player APIs are fixed: `<video>.volume` and Netflix `getVolume`/`setVolume` use 0–1.

## Goals / Non-Goals

**Goals:**
- One unit for volume inside the extension (whole percent), with the 0–1 conversion only at the player calls.
- One offset rule: greater than 0 and at most the maximum.
- Existing users keep their saved volume step.

**Non-Goals:**
- Changing the default step sizes, shortcut keys or popup layout.
- Changing time or speed units.
- Other internal clean-ups; they can be added to this change later as separate tasks.

## Decisions

### 1. Whole percent inside, fraction only at the player
- `PLAYBACK_LIMITS.volume` becomes 0–100 and `DEFAULT_OFFSETS.volume_offset` becomes 10.
- `nextVolume(currentPercent, deltaPercent)` in `shortcuts.js` only adds and clamps; the two-decimal rounding goes away.
- Each site script has one pair of accessors around its player, `getVolumePercent()` (`Math.round(player volume * 100)`) and `setVolumePercent(percent)` (`player volume = percent / 100`), and is the only code that sees 0–1. Key handling is `setVolumePercent(nextVolume(getVolumePercent(), offset))`.
- Alternative: shared `fractionToPercent`/`percentToFraction` helpers called at each use. Rejected: every call site still wraps the player value itself, so 0–1 leaks into the key handling and status code; the two sites touch different player APIs anyway (`pa.volume` vs `setVolume`), so each owns its own accessors. Status replies send `cur_volume` in percent and `max_volume` 100, so the popup label is `Math.round(value) + '%'` and the button shows the stored value as is.
- Alternative: keep fractions and convert only in the popup. Rejected: the shortcut math keeps the float drift and the rounding that hides it.

### 2. Volume offsets are whole percent
With whole-percent offsets and whole-percent reads, every volume value the extension computes is an integer, so no rounding is needed after adding.
- Alternative: allow fractional percent (for example 2.5) and round to two decimals. Rejected: brings the rounding back for a step size nobody needs.

### 3. Offsets are `0 < v ≤ max`
`OFFSET_LIMITS` keeps a `min` and `max` per offset (`time` 0–99999, `speed` 0–16, `volume` 0–100) with the rule `min < v ≤ max`, stated in its comment. The popup accepts a value inside that range and, for volume, a whole number. Playback limits stay `min ≤ v ≤ max`.
- Alternative: inclusive bounds with a chosen minimum (for example 0.1 s). Rejected: the minimums would be arbitrary; the real rule for a step is only that it is positive.

### 4. Reset an old value on update
`background.js` listens to `chrome.runtime.onInstalled` and, when `reason` is `update`, reads `volume_offset`; a value below 1 is removed, so every script falls back to the default of 10. Older versions only accepted volume offsets above 1%, so their stored fractions are between 0.01 and 1, and new values are whole numbers of at least 1: the ranges cannot overlap, and later updates leave a percent value alone.
- Alternative: convert the old value with `Math.round(value * 100)`. Rejected: keeps a custom step but adds a conversion rule for one release; resetting to the default is simpler and the user can set the step again.
- Alternative: a new storage key. Rejected: leaves the old key behind and needs fallback reads in every script.
- Alternative: handle the old value wherever the offset is read. Rejected: repeats the same check in four places.

### 5. Popup input: clamp a number, restore anything else
On `Enter` the popup turns the text into the offset to save, or into nothing:
- not a number, more than 5 characters → nothing;
- volume → rounded to a whole percent;
- not above the minimum (0) → nothing, since an excluded minimum has no nearest valid value to clamp to;
- above the maximum → the maximum.
A result is shown in the button, saved and broadcast; nothing puts the stored offset (from `chrome.storage.local`, with defaults) back in the button. Both paths flash the button yellow, so every `Enter` gets feedback.
- Alternative: clamp values at or below 0 to a small step such as 0.1. Rejected: it would invent a minimum that the offset rule does not have.
- Alternative: reject fractional volume input as before. Rejected: rounding matches the "fix it to the nearest valid value" behavior used for the maximum.

### 6. Netflix page script in the main world from the manifest
A second Netflix content-script entry lists `shared/constants.js`, `shared/shortcuts.js` and `pa4nf.js` with `"world": "MAIN"`; `web_accessible_resources` is removed and `minimum_chrome_version` is set to `"111"`. The isolated-world script no longer appends `<script>` tags, so it is renamed `bridge.js` and only relays. The message target `inject` becomes `bridge`.
- The isolated entry lists only `netflix-bridge.js`. Chrome injects a given file once per frame, so a shared file listed in both Netflix entries runs only in the first one and is missing in the main world. The bridge therefore sends whatever is stored, and `netflix-page.js` fills in the defaults from `constants.js`.
- The two entries run independently, so either may start first. `bridge.js` sends the stored offsets to the page when it starts, and `pa4nf.js` still asks with `init` when it starts; whichever happens second succeeds.
- `pa4nf.js` looks up `netflix.appContext...videoPlayer` when a key is pressed or status is asked, not at load, so it does not fail if the `netflix` global is not ready yet.
- `pa4nf.js` still captures and deletes the shared `PlayerAssistant` global, which is visible to Netflix's scripts in the main world.
- Alternative: `chrome.scripting.executeScript({ world: 'MAIN' })` from the background. Rejected: needs the `scripting` permission and tab events for every navigation, which the manifest entry gives for free.

### 7. Layout by execution context
| Before | After | Runs in |
|---|---|---|
| `js/background.js` | `background/background.js` | service worker |
| `js/pa.js` | `content/generic.js` | content script, isolated world, every frame of regular sites |
| `js/bridge.js` | `content/netflix-bridge.js` | content script, isolated world, Netflix |
| `js/pa4nf.js` | `content/netflix-page.js` | content script, main world, Netflix |
| `popup.html`, `js/popup.js` | `popup/popup.html`, `popup/popup.js`, `popup/popup.css` | popup page |
| `js/shared/*.js` | `shared/*.js` | loaded into each of the above |
| `images/` | `assets/` | static files: extension and toolbar icons |

The folder says which APIs a file can use; `netflix-` names the pair that has to cooperate. `assets/` and `manifest.json` sit at the root. Files are moved with `git mv`. Message targets match the file names (`generic`, `netflix-bridge`, `netflix-page`), and so do the unknown-request log prefixes. Earlier decisions and tasks in this document use the names from before this move.
- `chrome.action.setIcon` paths in the background become `../assets/...`: the worker is one folder below the root.
- Alternative: keep `js/` and only rename files. Rejected: the popup's HTML, CSS and JS would still be split across folders, and the folder would not tell which context a file runs in.

## Risks / Trade-offs

- [A tab loads in the moment between the update and the reset and reads 0.1] → its volume step is 0.1% until that tab reloads; the reset runs as soon as the worker starts after the update, so the window is very short.
- [A yellow flash no longer means "saved"] → the button text shows what is in effect after every `Enter`, so the user can see whether the value changed.
- [Users who changed the volume step lose it] → it goes back to 10%; the CHANGELOG entry tells them to set it again.
- [Sites that set volume to values like 0.555] → read as 56%, so one step may differ from the old result by up to 0.5%.
- [Users on Chrome before 111 stop receiving updates] → Chrome 111 shipped in March 2023.
- [Regressions with no automated tests] → compare the new key handling with the previous commit in a node harness, and walk the changed scenarios by hand in Chrome.

## Migration Plan

Ship as a normal extension update; the reset in Decision 4 runs once. Rolling back to an older version would read a percent value as a fraction (10 → a 1000% step, clamped to full volume), so a rollback needs the user to re-enter the volume offset.
