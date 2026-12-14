# Proposal

## Why

On Netflix, `C` only finds a Traditional Chinese subtitle track tagged exactly `zh-Hant`. Netflix also tags Traditional Chinese with a region, such as `zh-TW`, `zh-HK`, `zh-Hant-TW` or `zh-Hant-HK`, so on those titles `C` never reaches Traditional Chinese.

## What Changes

- `C` recognizes a subtitle track by its language and script instead of its exact tag: any Chinese track in traditional characters counts as Traditional Chinese, whatever region it names, and any English track counts as English.
- Simplified Chinese (`zh`, `zh-CN`, `zh-Hans`) and Cantonese (`yue`) do not count as Traditional Chinese.
- A tag that cannot be read as a language tag matches neither language.
- The rest of the toggle stays as it is: `C` switches to the first track in Netflix's list that is one of the two languages and not the language shown now; when several tracks of that language exist, the first one is used; with no such track the subtitles do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netflix-integration`: the caption language toggle matches Traditional Chinese and English by language and script, not by exact tag.

## Impact

- Code: `extension/src/content/netflix-player.ts` (the captions command).
- Tests: the stand-in Netflix page in `extension/tests/mock/pages/netflix-watch.html` lets a test set its subtitle tracks; new cases in `extension/tests/mock/netflix.spec.ts`.
- Netflix's player API itself is unchanged; the real Netflix needs a manual check of `C`.
- No new dependencies, permissions or stored data.
