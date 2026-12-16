# Tasks

## 1. Stand-in tracks

- [x] 1.1 In `extension/tests/mock/pages/netflix-watch.html`, keep the subtitle tracks on `window` so a test can replace them before pressing `C`, with today's `en`, `ja`, `zh-Hant` as the default. Verify: the existing test "C switches the captions between Traditional Chinese and English" in `extension/tests/mock/netflix.spec.ts` still passes.

## 2. Language matching

- [x] 2.1 In `extension/src/content/netflix-player.ts`, keep `CAPTION_LANGUAGES` as `['zh-Hant', 'en']`, read the wanted tags and each track's tag for language and script with `Intl.Locale(...).maximize()`, treating an unreadable tag as no match, and have `toggleCaptions` pick the first track in a wanted language other than the current track's. Verify: `npm run typecheck` passes.
- [x] 2.2 Add stand-in tests in `extension/tests/mock/netflix.spec.ts` for the spec's scenarios: a `zh-TW` or `zh-HK` track is reached from English and back; `zh-CN` and `yue` listed first are skipped; with `zh-Hant-TW` and `zh-Hant-HK` the first listed is used; an unreadable tag is never chosen. Verify: `npm run test:mock` passes.

## 3. Verification

- [x] 3.1 Run `npm test` in `extension/` and `openspec validate fix-netflix-caption-languages --strict`. Verify: every test passes, skipped real-site tests are reported as not checked, and validation succeeds.
- [ ] 3.2 Load `extension/dist/` in Chrome and press `C` on a `netflix.com/watch/...` title whose Traditional Chinese track is not tagged exactly `zh-Hant`, then on one that is. Verify: `C` switches between Traditional Chinese and English on both (manual, by the user).

## Workflow follow-up

- Archive the change with `/opsx:archive` after it is merged.
