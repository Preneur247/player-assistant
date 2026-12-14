# Tasks

## 1. Interface and shared table

- [x] 1.1 Add `togglePlay`, `toggleMute`, `toggleFullscreen`, `nextEpisode` and `toggleCaptions` to `Player` in `extension/src/shared/types.ts`, keeping the existing methods. Verify: `npm run typecheck` reports each site player as missing the new methods.
- [x] 1.2 Make `PLAYER_ACTIONS` in `extension/src/shared/shortcuts.ts` a complete `Record<ActionName, PlayerAction>` that calls the matching `Player` method for every action, and make `runPlayerAction` run the action without returning a value. Verify: removing any entry makes `npm run typecheck` fail.

## 2. Site players

- [x] 2.1 In `extension/src/content/generic.ts`, give `html5Player` the activated video's abort signal and the three deferred toggles, add empty `nextEpisode` and `toggleCaptions` with a comment, remove `TOGGLES`, and have the keydown handler run every action through `runPlayerAction` while keeping the scroll and propagation rules. Verify: `tests/mock/generic.spec.ts` passes.
- [x] 2.2 In `extension/src/content/netflix.ts`, give `netflixPlayer` next episode and captions, add empty toggles with a comment that Netflix handles them, remove `NETFLIX_ACTIONS`, and keep the skip-intro rule in the keydown handler. Verify: `tests/mock/netflix.spec.ts` and `tests/mock/messaging.spec.ts` pass.

## 3. Types next to their code

- [x] 3.1 Move `Offsets` and `Limit` to `shared/constants.ts` (later split, see 4.4); `Action` and its names, `Player` and `Status` to `shared/shortcuts.ts`; `PlayerCommand` to `content/netflix-player.ts`; split `RuntimeMessage` into the on/off report in `background/background.ts` and the status request in `popup/popup.ts`; point every import at the new place and delete `shared/types.ts`. Verify: `npm run typecheck` passes and no file mentions `types.ts`.
- [x] 3.2 Check that the bundles carry no code from the files the types came from. Verify: `dist/content/generic.js` and `dist/content/netflix.js` contain nothing from `popup.ts` or `background.ts`.

## 4. Script layout

- [x] 4.1 Move `Status` and `getStatus` from `shared/shortcuts.ts` to a new `shared/status.ts` and point the site scripts and the popup at it. Verify: `npm run typecheck` passes.
- [x] 4.2 Order `shared/shortcuts.ts` in two sections: keys to actions, then actions on the player. Verify: `npm run typecheck` passes.
- [x] 4.3 In `content/generic.ts` and `content/netflix.ts`, join the player and the key handler into one Shortcuts section and order the sections Activation, Shortcuts, Messages; move the Netflix start-up check into the Init section of 4.6 and remove the Start section. Verify: `tests/mock/generic.spec.ts`, `tests/mock/netflix.spec.ts` and `tests/mock/messaging.spec.ts` pass.

- [x] 4.4 Create `shared/offsets.ts` with the `Offsets` type, `DEFAULT_OFFSETS`, `offsets`, `loadOffsets`, `keepOffsetsUpToDate` and `saveOffset` in three sections (offsets, loading, saving), with no code run on import; key `OFFSET_LIMITS` by storage key, rename `shared/constants.ts` to `shared/limits.ts` since it holds only ranges, and delete `shared/storage.ts`. Verify: `npm run typecheck` passes.
- [x] 4.5 Reduce the popup's offset fields to filling them after `loadOffsets` and showing what `saveOffset` returns on Enter. Verify: `tests/mock/popup.spec.ts` passes.
- [x] 4.6 Add a last Init section to `content/generic.ts` and `content/netflix.ts` that calls `keepOffsetsUpToDate`, with Netflix's first watch-page check. Verify: `tests/mock/generic.spec.ts`, `tests/mock/netflix.spec.ts` and `tests/mock/messaging.spec.ts` pass.
- [x] 4.7 Take the action names in `shared/shortcuts.ts` from the key table instead of listing them again, and key the action table by every name of the action type. Verify: a misspelled name in the key table, or a key without a handler, fails `npm run typecheck`.
- [x] 4.8 Make the key table hold whole actions, with `Digit0`–`Digit9` and `Numpad0`–`Numpad9` mapped to their jumps, so the action type is the table's values and `getAction` is one lookup. Verify: a new test in `tests/mock/generic.spec.ts` passes for the keypad and for a top-row key that types a symbol.
- [x] 4.9 Register the Netflix key handler when watching starts and remove it when it stops, as the regular-site script does for an activated video. Verify: `tests/mock/netflix.spec.ts` passes.
- [x] 4.10 Lay out `content/netflix-player.ts` as Netflix's player, Commands, Messages; take `PlayerCommand` from the command table's keys and flatten the declared Netflix API type. Verify: `tests/mock/netflix.spec.ts` and `tests/mock/messaging.spec.ts` pass.

## 5. Docs and verification

- [x] 5.1 Update the `shared/` and `types.ts` descriptions in `.claude/CLAUDE.md` to say the player adapter covers every operation. Verify: the text matches the new `Player`.
- [x] 5.2 Update the layout in `.claude/CLAUDE.md` for the types that moved, the removed `types.ts` and `storage.ts`, and the new `status.ts` and `offsets.ts`. Verify: the text names where each type lives.
- [x] 5.3 Run `npm test` in `extension/` and `openspec validate unify-player-interface --strict`. Verify: every test passes and validation succeeds.
- [x] 5.4 Load `extension/dist/` in Chrome and try `N`, `C`, `Space`, `M` and `F` on a `netflix.com/watch/...` page. Verify: next episode and captions work and Netflix's own play, mute and fullscreen still work (manual, by the user).

## Workflow follow-up

- Archive the change with `/opsx:archive` after it is merged.
