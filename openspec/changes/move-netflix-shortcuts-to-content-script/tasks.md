# Tasks

## 1. Shortcuts in the content script

- [x] 1.1 In `manifest.json`, list `shared/constants.js` and `shared/shortcuts.js` in the `netflix.js` entry and no shared file in the `netflix-player.js` entry; verify the manifest parses
- [x] 1.2 In `netflix.js`, add a player adapter over the `<video>` whose `seek` and `setVolume` post commands, handle `keydown` while on (including next episode, captions and the skip-intro check), use the offsets from storage directly, and answer `ask` from the adapter; verify in a node mock that every key gives the same player calls as before
- [x] 1.3 In `netflix-player.js`, keep the watched-player lookup, run `seek`, `setVolume` and `toggleCaptions` from the content script, and remove the offsets, the shortcuts and the status reply; verify in a two-world node mock that commands reach the player and messages from an iframe or without the marker are ignored

## 2. Verification

- [x] 2.1 Run `openspec validate move-netflix-shortcuts-to-content-script --strict` and `openspec validate --all --strict`, and `node --check` on every JS file under `source/`; verify `grep` finds no `offsets`, `ask` or `status` window message in the Netflix scripts
- [x] 2.2 Rename `netflix-bridge.js` to `netflix.js` and `netflix-page.js` to `netflix-player.js`, and update the manifest, comments and `.claude/CLAUDE.md`; verify `grep` finds neither old name under `source/` or `.claude/`
- [ ] 2.3 Build and load `extension/dist/` unpacked; on a Netflix watch page check `d`/`a`, `0`–`9`, `e`/`q`/`r`, `w`/`s` (and `s` with the skip-intro button), `n`, `c` and the popup bars, and that `d` does nothing on `/browse`
- [x] 2.4 When archiving, change `netflix-bridge.js` to `netflix.js` and `netflix-page.js` to `netflix-player.js` in the Purpose of `openspec/specs/netflix-integration/spec.md`, which a delta cannot change
