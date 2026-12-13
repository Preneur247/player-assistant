# Tasks

## 1. Offsets from storage changes

- [x] 1.1 In `popup.js`, remove the `change offset` broadcast so an accepted offset is only saved; verify `node --check` passes and `grep` finds no `change offset` in `source/popup/`
- [x] 1.2 In `generic.js`, load offsets with one function on start and on `chrome.storage.onChanged` for the `local` area, and drop the `change offset` branch and the `content` target; verify in a node mock that saving and removing an offset updates the values the shortcuts use
- [x] 1.3 In `netflix-bridge.js`, send `init` on `chrome.storage.onChanged` for the `local` area, stop relaying `change offset`, and drop the `content` target; in `netflix-page.js`, drop the `change offset` branch; verify in a two-world node mock that a saved offset reaches the page script and the start-up handshake still works in both orders

## 2. One way to ask for status

- [x] 2.1 In `popup.js`, send `{ msg: 'ask' }` to the active tab with a callback on every site and remove the URL check and the `runtime.onMessage` listener; verify `node --check` passes and `grep` finds no `netflix` regex or `'popup'` target in `source/`
- [x] 2.2 In `generic.js`, answer `ask` without a target check and only when a video is activated; verify in a node mock that a frame without a video stays silent and an active frame answers
- [x] 2.3 In `netflix-bridge.js`, keep pending `sendResponse` callbacks, return `true`, and answer them when the page script posts the status; verify in a two-world node mock that the popup callback receives the status and the background worker receives nothing

## 3. Netflix activation in the bridge

- [x] 3.1 In `netflix-bridge.js`, decide the on/off state from the watch-page URL and a `<video>`, re-check on DOM changes at most every 100 ms, send `action` to the background worker only on a change, and stop relaying `action` from the page; verify in a node mock that browse → watch with video sends `on`, leaving sends `off`, a trailer on browse sends nothing, and watch → watch sends nothing
- [x] 3.2 In `netflix-page.js`, remove the `history` wrappers, the `popstate` listener, `init` and the `action` messages; verify `node --check` passes, the old-vs-new key comparison still matches, and `grep` finds no `pushState` or `'action'` in `netflix-page.js`

## 4. One-way offsets on Netflix

- [x] 4.1 In `manifest.json`, add `"run_at": "document_start"` to the main-world Netflix entry; verify the manifest parses and only that entry has `run_at`
- [x] 4.2 In `netflix-page.js`, start with the default offsets, handle `offsets` instead of `init`, and stop posting the `init` request; in `netflix-bridge.js`, send `offsets` and drop the `init` request handler; verify in a two-world node mock, loading the page first, that the page has the defaults before the bridge starts, the stored values after, and new values after a storage change, and that `grep` finds no `init` message in `source/`

## 5. Message channel and targets

- [x] 5.1 In `netflix-page.js` and `netflix-bridge.js`, add the `channel` marker to every posted message, post to `window.location.origin`, and accept only same-window messages with the marker and their own target; verify in a two-world node mock that offsets and `ask` still work and that messages from another window or without the marker are ignored
- [x] 5.2 In `generic.js`, `netflix-bridge.js` and `background.js`, send and handle `action` without the `bg` target; verify `node --check` passes, `grep` finds no `'bg'` or `"*"` target under `source/`, and the background still switches the icon in a node mock

## 6. Verification

- [x] 6.1 Run `openspec validate optimize-message-passing --strict` and `openspec validate --all --strict`; run `node --check` on every JS file under `source/`; verify all pass and `grep` finds no `change offset` or `'content'` target under `source/`
- [ ] 6.2 Build and load `extension/dist/` unpacked; on a regular video site and on Netflix, change each offset in the popup and check the next shortcut uses it without reloading the tab, and open the popup to check the status bars, including on `netflix.com` without `www.`; on Netflix, check the icon turns on when an episode starts, off on the browse page, and stays off while a trailer plays there; with a non-default time offset saved, reload a Netflix watch page and check `d` uses it
