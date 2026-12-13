# Tasks

## 1. Offsets from storage changes

- [x] 1.1 In `popup.js`, remove the `change offset` broadcast so an accepted offset is only saved; verify `node --check` passes and `grep` finds no `change offset` in `source/popup/`
- [x] 1.2 In `generic.js`, load offsets with one function on start and on `chrome.storage.onChanged` for the `local` area, and drop the `change offset` branch and the `content` target; verify in a node mock that saving and removing an offset updates the values the shortcuts use
- [x] 1.3 In `netflix-bridge.js`, send `init` on `chrome.storage.onChanged` for the `local` area, stop relaying `change offset`, and drop the `content` target; in `netflix-page.js`, drop the `change offset` branch; verify in a two-world node mock that a saved offset reaches the page script and the start-up handshake still works in both orders

## 2. Verification

- [x] 2.1 Run `openspec validate optimize-message-passing --strict` and `openspec validate --all --strict`; run `node --check` on every JS file under `source/`; verify all pass and `grep` finds no `change offset` or `'content'` target under `source/`
- [ ] 2.2 Load `source/` unpacked; on a regular video site and on Netflix, change each offset in the popup and check the next shortcut uses it without reloading the tab
