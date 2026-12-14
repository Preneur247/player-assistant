# Proposal

## Why

The `Player` interface only holds the time, speed and volume operations. Play/pause, mute and fullscreen are handled in `generic.ts`, the Netflix-only next episode and captions in `netflix.ts`, and leaving the toggles to Netflix is expressed only by not handling them. To see what a site supports, one has to read three places, and adding a site means repeating that routing.

## What Changes

- Every operation a shortcut can trigger becomes a method of `Player`: the existing time, speed and volume methods plus play/pause, mute, fullscreen, next episode and captions.
- Each site's player implements every method. An operation the site does not support, or leaves to the site's own shortcut, is an empty method, so one object shows what the site does.
- The shared shortcut code maps every action to a `Player` method in one complete table, so the site scripts no longer keep their own action tables.
- `shared/types.ts` is removed. Each type moves to the file that owns what it describes, and the other files import it from there as a type only: offsets to `offsets.ts`, the range type to `limits.ts`, actions, `Player` and the popup status to `shortcuts.ts`, the Netflix player commands to `netflix-player.ts`. The runtime message type is split in two: the on/off report to `background.ts`, which receives it, and the status request to `popup.ts`, which sends it.
- The popup status moves out of `shortcuts.ts` into its own `shared/status.ts`, and `shortcuts.ts` is ordered as the key is handled: keys read into actions, then actions run on the player.
- In `generic.ts` and `netflix.ts` the player and the key handler form one Shortcuts section, and the sections run Activation, Shortcuts, Messages, then Init.
- Everything about the offsets moves into one `shared/offsets.ts`, which replaces `storage.ts`: their type and defaults, reading them from storage, and checking and saving a typed offset. The limits stay with the playback limits in `constants.ts`, renamed `limits.ts` since it then holds only ranges. The popup keeps only its fields. Importing the file runs nothing: each site script calls one function from it in a last Init section to load the offsets and keep them up to date, and the popup loads them before filling its fields.
- Key event handling stays in the site scripts: which keys skip the page scroll or are kept from the site, the Netflix skip-intro rule, and the phase each script listens in.

- The number keys are recognized by their position like every other shortcut: the numeric keypad keeps working, and on layouts whose top row types symbols without Shift, such as French AZERTY, the top-row keys start working.

Other shortcut keys, what each one does on regular sites and on Netflix, and the messages between scripts stay the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: the number keys are recognized by key position, on the top row and the numeric keypad. Everything else in this change is an internal refactor.

## Impact

- Code: `extension/src/shared/shortcuts.ts`, `extension/src/shared/status.ts` (new), `extension/src/shared/offsets.ts` (new, replaces `storage.ts`), `extension/src/shared/limits.ts` (renamed from `constants.ts`), `extension/src/content/generic.ts`, `extension/src/content/netflix.ts`, `extension/src/content/netflix-player.ts`, `extension/src/background/background.ts`, `extension/src/popup/popup.ts`; `extension/src/shared/types.ts` is removed.
- Docs: the `shared/` description in `.claude/CLAUDE.md`.
- Tests: the existing Playwright tests cover the unchanged behavior; a new stand-in test covers the keypad and a layout whose top row types symbols.
- No new dependencies and no change to the manifest or stored data.
