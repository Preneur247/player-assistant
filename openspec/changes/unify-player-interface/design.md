# Design

## Context

See proposal.md for the motivation. Today `shared/shortcuts.ts` keeps `PLAYER_ACTIONS`, a partial table of the actions every site does the same way, and `runPlayerAction` returns `false` for the rest. `generic.ts` handles the three toggles itself (`TOGGLES`), deferring each one so the site's own handler can run first, and ignores the Netflix-only keys. `netflix.ts` handles next episode and captions itself (`NETFLIX_ACTIONS`) and leaves the toggles to Netflix by not handling them.

## Goals / Non-Goals

**Goals:**
- One object per site lists every operation and whether the site does it.
- One table maps every action to a `Player` method, checked by the type checker for completeness.

**Non-Goals:**
- Changing which keys stop propagation or prevent the default, or the Netflix skip-intro rule.
- Adding a site, or changing how YouTube's own volume is kept (a separate issue).

## Decisions

### Decision 1: `Player` keeps value primitives and adds the five other operations

`Player` keeps `getTime`, `seek`, `getDuration`, `getSpeed`, `setSpeed`, `getVolume` and `setVolume`, and adds `togglePlay`, `toggleMute`, `toggleFullscreen`, `nextEpisode` and `toggleCaptions`.

Alternative: one method per key action (`seekForward`, `speedUp`, ...). Rejected: the offset and clamping math is the same on every site and would be repeated in each implementation, or each would call shared helpers anyway. The getters are also what the popup status reads.

### Decision 2: Every method is required; an unsupported operation is an empty method

Each implementation writes out every method, with a short comment above empty ones saying why they are empty (not on this site, or left to the site's own shortcut).

Alternative: optional methods (`togglePlay?(): void`). Rejected: the type checker would not make a site decide about a newly added operation, and leaving a method out says nothing about why.

### Decision 3: One complete action table in `shortcuts.ts`

`PLAYER_ACTIONS` becomes a `Record<ActionName, PlayerAction>` covering every action, the toggles and Netflix-only actions included, each calling the matching `Player` method. `runPlayerAction` always runs the action and returns nothing. `TOGGLES` in `generic.ts` and `NETFLIX_ACTIONS` in `netflix.ts` are removed.

Alternative: keep a partial table and let each site add its own entries. Rejected: that is the current split this change removes.

### Decision 4: The deferred toggles live in `html5Player`, which takes the activated video's abort signal

`html5Player(video, signal)` implements the three toggles with the existing defer-unless-the-site-handled-it helper. `activateVideo` creates the `AbortController` first and passes its signal, so a pending toggle is still dropped when another video is activated.

### Decision 5: Key event policy stays in the site scripts

`generic.ts` still decides which actions prevent the page scroll and which are kept from the site; `netflix.ts` still skips `S` while the skip-intro button shows and listens in the bubble phase without stopping propagation. These are rules about the key event, not operations on the player.

### Decision 6: Each type lives in the file that owns it; `types.ts` goes away

A type moves next to the code that defines what it describes, and other files import it with `import type`, which the bundler drops:

- `Offsets` → `shared/offsets.ts` (Decision 9); `Limit` → `shared/limits.ts` (Decision 9), next to the limits it describes.
- `Action` and its action names, `Player` and `Status` → `shared/shortcuts.ts`, which reads keys into actions, runs them on a `Player` and builds the status. The action names are used nowhere else and stay unexported.
- `PlayerCommand` → `content/netflix-player.ts`, which runs the commands; it is taken from the command table's keys, so the command names are written once. That script is laid out Netflix's player (the API types it uses and the player being watched), Commands, Messages.
- `RuntimeMessage` is split by the one script at a fixed end of each message: the on/off report → `background/background.ts`, its only receiver; the status request → `popup/popup.ts`, its only sender. The message objects themselves stay the same.

Alternative: keep one shared types file. Rejected at the user's request: a reader finds a type next to the code it belongs to.

Alternative: one place for both runtime messages. Rejected: no single script is on an end of both; each message has exactly one fixed end.

### Decision 7: The popup status gets its own file; `shortcuts.ts` keeps one file in two sections

`Status` and `getStatus` move to `shared/status.ts`: they serve the popup, not the keys. `shortcuts.ts` is then ordered as a key is handled: section 1 reads a key into an action (the action types, the key table, `getAction`), section 2 runs it on the player (`Player`, the clamping helpers, the action table, `runPlayerAction`).

The action names are written once, in the key table: the action type takes them from the table's values, and the complete action table is keyed by every name the action type can have, so a misspelled name or a key without a handler fails the type check. The key table holds whole actions, the number keys included: `Digit0`–`Digit9` and `Numpad0`–`Numpad9` each map to a jump with its fraction, so the action type is just the table's values and reading a key is one lookup by position. The jump handler still reads the fraction from the action.

Alternative: split `shortcuts.ts` into a keys file and a player file. Rejected: both halves meet at the action type, every caller uses them together (read the key, then run it), and the file stays near a hundred lines.

### Decision 8: Site scripts run Activation, Shortcuts, Messages, Init

The site player is what the key handler runs on, so both form one Shortcuts section. Sections run in the order a reader follows the script: Activation (when Player Assistant is on), Shortcuts (what the keys do then), Messages (what it tells the other scripts). Earlier sections call later ones only from event handlers, which run after the script has finished starting, so the code that runs at start sits in a last Init section: loading the offsets (Decision 9) and, on Netflix, the first watch-page check. Like the regular-site script, which registers its key handler when a video is activated, the Netflix script registers its key handler when a watch page shows the player and removes it when it goes away, instead of keeping one listener for the page's whole life.

### Decision 9: One `offsets.ts` holds every offset rule; importing it runs nothing

`shared/offsets.ts` replaces `storage.ts` and holds the `Offsets` type, the defaults, the live `offsets` object with `loadOffsets` and `keepOffsetsUpToDate`, and `saveOffset`, which checks a typed value (whole percent for volume, at most five characters, above the minimum, capped at the maximum) and saves it. The offset limits stay next to the playback limits, keyed by storage key, in `constants.ts`, renamed `limits.ts` because ranges are all it holds; `offsets.ts` checks against them. The popup keeps only its fields: fill them once `loadOffsets` resolves, and on Enter show what `saveOffset` returns or, for an input it rejects, the current offset.

The file has no side effect on import. Its sections follow what a script does with the offsets: the offsets themselves, loading them, saving a typed one. `keepOffsetsUpToDate` loads them and registers `loadOffsets` on `storage.onChanged`; the site scripts call it in their Init section, so the rule lives with the offsets and the moment it starts stays in each script; the popup only loads once, since its own saves update the live object.

Alternative: keep loading on import, as `storage.ts` did. Rejected: the popup would then also register the storage listener, and where a script starts would be hidden in a shared file.

## Risks / Trade-offs

- [The Netflix key handler is now registered when the player appears, later than before] → If Netflix had a window keydown listener that stopped the ones after it, ours would no longer run; only the real Netflix can show this, so the manual check covers it.
- [The number keys now go by key position instead of the typed character] → The keypad is listed so it keeps working; on layouts whose top row types symbols, the top-row keys start working, which the spec delta records.

- [An empty method can hide a feature that was meant to work] → Each empty method carries a comment naming why it is empty, and the existing tests check that `N`/`C` do nothing on regular sites and that `Space`/`M`/`F` are left to Netflix.
- [Content scripts import types from the popup and background entry files] → Type-only imports, which `verbatimModuleSyntax` keeps as `import type` and esbuild removes, so no code from those files enters the content-script bundles.
- [Netflix next episode and captions now go through the player object] → The Netflix stand-in tests cover both; the real Netflix still needs a manual check.
