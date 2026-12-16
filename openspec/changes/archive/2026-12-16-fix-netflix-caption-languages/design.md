# Design

## Context

The captions command lives in `netflix-player.ts` (main world), section "Commands". It reads the current track with `getTextTrack()`, lists tracks with `getTextTrackList()` and switches with `setTextTrack()`; each track's `bcp47` is its language tag (see `openspec/specs/netflix-integration/player-api.md`). Today the wanted languages are the strings `['zh-Hant', 'en']`, compared with `includes`. Commands already run inside a `try` that drops any error from Netflix's API.

## Goals / Non-Goals

**Goals:**
- Read each tag for language and script, so regional tags of the same language match.
- Keep the toggle's order and fallbacks as the spec describes them.

**Non-Goals:**
- Choosing between several tracks of the same language (for example preferring Taiwan); the first one Netflix lists is used.
- Using other player functions, such as subtitle visibility, or Netflix's forced-narrative tracks.
- Letting the user pick the two languages.

## Decisions

### Decision 1: Read tags with `Intl.Locale(...).maximize()`

`new Intl.Locale(tag).maximize()` fills in the parts a tag leaves out from the browser's locale data: `zh-TW` and `zh-HK` become `zh-Hant-TW` and `zh-Hant-HK`, `zh-Hant` becomes `zh-Hant-TW`, `zh` and `zh-CN` become `zh-Hans-CN`, `yue` becomes `yue-Hant-HK`, `en-GB` becomes `en-Latn-GB` (checked in Node). Its `language` and `script` are then compared with the wanted ones.

Alternative: match by prefix or a hand-written list of tags (`zh-Hant*`, `zh-TW`, `zh-HK`, `zh-MO`). Rejected: it has to guess every region Netflix might use, while the locale data already knows which regions write in traditional characters. `Intl.Locale` is built into Chrome since well before the extension's minimum version, so no dependency is added.

### Decision 2: The wanted languages stay tags, read the same way as the tracks'

`CAPTION_LANGUAGES` stays `['zh-Hant', 'en']`. Both the wanted tags and each track's tag are filled in and reduced to language and script, then compared: `zh-Hant`, `zh-TW` and `zh-Hant-HK` all read as `zh-Hant`, `en` and `en-GB` as `en-Latn`. Following BCP 47, `zh-Hant` is then any Traditional Chinese whatever its region, and nothing else: Simplified Chinese reads as `zh-Hans`, and Cantonese (`yue`) reads as `yue-Hant`, a different language.

Alternative: a list of `{ language, script? }` pairs, with no script for English. Rejected: it needs a special case for a missing script and no longer reads as the tags it stands for, while every English tag already fills in to the same `Latn` script.

### Decision 3: Same toggle rule, applied to languages instead of tags

The command finds which wanted language the current track is in, if any, then picks the first track in Netflix's list that is in one of the wanted languages other than that one. This is today's rule ("in the list and not the current code") with "code" replaced by "language", so switching from Japanese or from no subtitles still goes to whichever of the two Netflix lists first, and two Traditional Chinese tracks never switch to each other.

### Decision 4: An unreadable tag matches nothing

`Intl.Locale` throws a `RangeError` for a tag it cannot read. The check catches it per tag and treats the tag as no match, so one odd track does not stop the toggle, which the command-wide `try` would otherwise do.

## Risks / Trade-offs

- [Netflix may use a tag the locale data reads differently than expected] → The stand-in tests cover the tags seen so far; the real Netflix is checked by hand, and the console snippet in the player API reference lists an episode's tags if one is missed.
- [A title with only Simplified Chinese no longer switches to Chinese] → Intended: Simplified Chinese was never matched before either, since its tags are not `zh-Hant`.
