# Tasks

## 1. Keys

- [x] 1.1 In `shared/shortcuts.ts`, split the keys into standard keys and assistant keys, without `C` and `N`; verify `npm run build` type-checks
- [x] 1.2 In `generic.ts`, stop the assistant keys, the number keys included; cover with a mock test
- [x] 1.3 In `netflix.ts`, define `C`, `S` while the skip-intro button shows, and `N` as Netflix keys, stop them and the assistant keys, find the skip-intro button by its current names, and keep `Space`, `Home` and `End` from scrolling the page; cover with mock tests
- [x] 1.4 In `generic.ts` and `netflix.ts`, prevent the default of the keys that are stopped, so the site gets no `keypress`; cover with mock tests

## 2. Checks

- [x] 2.1 Run `openspec validate --all --strict` and `npm test`; verify everything passes
- [x] 2.2 On the real Netflix in Chrome, which the tests cannot reach, try every shortcut, and `S` during an intro: it skips and leaves the volume
