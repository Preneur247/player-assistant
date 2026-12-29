# Tasks

## 1. Title and cover

- [x] 1.1 In `extension/tests/mock/popup.spec.ts`, cover a renamed page, a picture after a black frame, and a thumbnail kept while the picture changes; verify the first two fail before the change
- [x] 1.2 In `extension/src/content/controls/status.ts`, read the site and title on every request and keep only a cover that is a thumbnail; verify the tests of 1.1 and the one for a new source pass
- [x] 1.3 In `extension/tests/mock/popup-fonts.spec.ts`, drop the source change that only made the title be read again; verify its tests pass
- [x] 1.4 Update the description of `status.ts` in `.claude/CLAUDE.md`; verify it matches the code

## 2. Checks

- [x] 2.1 Run `openspec validate refresh-popup-details --strict`, `openspec validate --all` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
