# Proposal

## Why

On Netflix the main-world page script handles the shortcuts, so it needs the shared shortcut code and the offsets, and the isolated-world content script has to send it every stored offset and relay each popup status question to it and back. Only three things really need Netflix's player API: seeking, setting the volume and switching captions. Everything else, such as reading the `<video>`, changing the playback rate and clicking the next-episode button, works from the content script, because the DOM is shared between the two worlds.

## What Changes

- The Netflix content script handles the shortcuts. It reads time, duration, speed and volume from the `<video>`, sets the playback rate on it, and clicks the next-episode button itself.
- The page script only runs three commands from the content script through Netflix's player API: seek, set volume and switch captions.
- The content script uses the offsets it reads from storage directly; the `offsets` message to the page script is removed.
- The content script answers the popup's status request from the `<video>` at once; the `ask` and status messages to and from the page script are removed.
- Shortcuts on Netflix work while Player Assistant is on, which the content script already decides from the watch-page URL and the `<video>`.
- Messages go one way, from the content script to the page script.
- The isolated-world script is renamed from `netflix-bridge.js` to `netflix.js`, since it no longer only relays messages, and the main-world script from `netflix-page.js` to `netflix-player.js`, since it only runs player commands.

Shortcut behavior and the popup stay the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netflix-integration`: the content script handles the shortcuts and the popup status and sends player commands to the page script, which no longer receives offsets or status questions; shortcut gating follows the content script's on/off state; page messages go one way; the scripts are renamed `netflix.js` and `netflix-player.js`.

## Impact

- Code: `source/content/netflix.js`, `source/content/netflix-player.js`, `source/manifest.json`.
- `optimize-internals` and `optimize-message-passing` modify the same Netflix requirements and must be archived before this change.
