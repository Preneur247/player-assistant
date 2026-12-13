# Proposal

## Why

When the user saves an offset, the popup sends a `change offset` message to every open tab. Tabs without a content script, such as `chrome://` pages, have no receiver, every frame of every tab gets a copy, and the Netflix bridge has to forward a second kind of offset message to the page script. Each content script can watch storage itself instead. Asking for playback status also works two ways: a regular site answers the popup's request directly, while the Netflix bridge sends a separate message back, so the popup has to guess the site from the URL first, and that check misses `netflix.com` without `www.`. On Netflix the page script also decides when Player Assistant turns on by wrapping the site's `history` functions and polling for a `<video>`, then asks the bridge to tell the background worker; that message can be lost if the bridge is not running yet, and a poll left running after leaving a watch page can turn the icon on for a trailer on the browse page. Offsets reach the page script through a two-way `init` handshake only because the two Netflix scripts may start in either order. This change collects clean-ups of the extension's internal messaging; more items may be added to it later.

## What Changes

- The popup only saves an offset to storage and no longer messages any tab.
- `generic.js` and `netflix-bridge.js` read the offsets on start and again whenever `chrome.storage.local` changes, with defaults for anything not stored.
- The bridge sends the offsets to the page script with the existing `init` message on start, on request and on every storage change. The `change offset` message and the shared `content` message target are removed.

- The popup sends one `ask` to the active tab and reads the reply to that request on every site, with no URL check. The Netflix bridge keeps the request open until the page script reports the status. A frame that has no activated video does not answer.
- On Netflix the bridge decides on its own when Player Assistant is on: a watch-page URL and a `<video>` on the page, checked when the DOM changes. It reports to the background worker directly, only when the state changes. The page script no longer wraps `history` or polls for the video.
- The Netflix page script runs at `document_start`, so it always starts before the bridge. It starts with the default offsets and only listens; the bridge sends the stored offsets in an `offsets` message when it starts and whenever storage changes. The page's `init` request is removed.
- Messages between the Netflix page script and the bridge carry a Player Assistant channel marker, are posted to the page's own origin instead of `*`, and are accepted only from the same window. The `bg` target on `action` is removed, since the background worker is the only listener left for runtime messages.

Shortcut behavior and the popup's input handling stay the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: an accepted offset is saved to storage only; content scripts pick it up from storage changes. The popup gets the status the same way on every site.
- `netflix-integration`: the relay sends offsets on start, on request and on storage changes, no longer relays `change offset` or `action`, and answers `ask` in reply to the popup's request; activation on watch pages is decided by the content script from the URL and DOM; the page script runs at `document_start` and receives offsets in one direction as `offsets`; page messages are limited to the same window and marked as Player Assistant's.
- `keyboard-shortcuts`: shortcuts use the stored offsets, read on start and on every storage change, with defaults for anything not stored.

## Impact

- Code: `source/popup/popup.js`, `source/content/generic.js`, `source/content/netflix-bridge.js`, `source/content/netflix-page.js`, `source/manifest.json`.
- No new permissions: `chrome.storage.onChanged` is covered by the existing `storage` permission.
- `optimize-internals` modifies the same popup and Netflix requirements and must be archived before this change.
