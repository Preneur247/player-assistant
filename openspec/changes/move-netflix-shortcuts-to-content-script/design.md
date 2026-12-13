# Design

## Context

`netflix-player.js` runs in the main world, where `netflix.appContext` is reachable, and has no `chrome.*` APIs. `netflix.js` runs in the isolated world with `chrome.*` APIs. Both see the same DOM, but neither can reach the other's JavaScript objects, so they talk over `window.postMessage`. Chrome injects a file once per frame, so a shared file listed for both scripts runs in only one of the two worlds.

## Goals / Non-Goals

**Goals:**
- The Netflix content script has the same parts as `generic.js`: a player adapter, activation, shortcuts and messages.
- The page script holds only what needs Netflix's player API.

**Non-Goals:**
- Changing which keys do what on Netflix.

## Decisions

### 1. Read from the `<video>`, write through page commands
The content script's player adapter reads `currentTime`, `duration`, `playbackRate` and `volume` from the `<video>` and sets `playbackRate` on it. `seek` and `setVolume` post a command to the page script, which calls `videoPlayer.seek` (ms) and `setVolume` (0–1); the captions shortcut posts `toggleCaptions`.
- Setting `currentTime` on Netflix's `<video>` breaks playback, so seeking must go through the player API.
- Alternative: ask the page script for the player's state on each key. Rejected: every shortcut would wait for a round trip and the shared actions would have to become asynchronous.

### 2. Shortcuts follow the activation state
The content script handles a key only while it has reported Player Assistant as on. The page script runs a command only while a player session whose id starts with `watch` exists, and ignores errors from the player API.

### 3. Shared files load with the content script
The content script's manifest entry lists `shared/constants.js` and `shared/shortcuts.js`; the page script's entry lists no shared file, so it no longer removes a global from the page.

### 4. One-way page channel
With the offsets and the status handled in the content script, only commands cross the window, from the content script to the page script. Messages keep the channel marker and the page's own origin, and the page script still ignores other windows. The `target` field is dropped, since only the page script listens.

## Risks / Trade-offs

- [The `<video>` values might differ from the player API's] → `currentTime` and `duration` are read from the same media element the player drives; check seeks, the 0–9 keys and the popup bars on a Netflix watch page before archiving.
- [The `<video>` volume might not follow the player's volume] → check `w`/`s` and the volume bar on Netflix before archiving.
