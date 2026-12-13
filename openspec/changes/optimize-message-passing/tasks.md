# Tasks

## 1. Offsets from storage changes

- [x] 1.1 In `popup.js`, remove the `change offset` broadcast so an accepted offset is only saved; verify `node --check` passes and `grep` finds no `change offset` in `source/popup/`
- [x] 1.2 In `generic.js`, load offsets with one function on start and on `chrome.storage.onChanged` for the `local` area, and drop the `change offset` branch and the `content` target; verify in a node mock that saving and removing an offset updates the values the shortcuts use
- [x] 1.3 In `netflix-bridge.js`, send `init` on `chrome.storage.onChanged` for the `local` area, stop relaying `change offset`, and drop the `content` target; in `netflix-page.js`, drop the `change offset` branch; verify in a two-world node mock that a saved offset reaches the page script and the start-up handshake still works in both orders

## 2. One way to ask for status

- [x] 2.1 In `popup.js`, send `{ msg: 'ask' }` to the active tab with a callback on every site and remove the URL check and the `runtime.onMessage` listener; verify `node --check` passes and `grep` finds no `netflix` regex or `'popup'` target in `source/`
- [x] 2.2 In `generic.js`, answer `ask` without a target check and only when a video is activated; verify in a node mock that a frame without a video stays silent and an active frame answers
- [x] 2.3 In `netflix-bridge.js`, keep pending `sendResponse` callbacks, return `true`, and answer them when the page script posts the status; verify in a two-world node mock that the popup callback receives the status and the background worker receives nothing

## 3. Verification

- [x] 3.1 Run `openspec validate optimize-message-passing --strict` and `openspec validate --all --strict`; run `node --check` on every JS file under `source/`; verify all pass and `grep` finds no `change offset` or `'content'` target under `source/`
- [ ] 3.2 Load `source/` unpacked; on a regular video site and on Netflix, change each offset in the popup and check the next shortcut uses it without reloading the tab, and open the popup to check the status bars, including on `netflix.com` without `www.`
