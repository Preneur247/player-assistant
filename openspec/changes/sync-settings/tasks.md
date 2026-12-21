# Tasks

## 1. Sync storage

- [x] 1.1 Read, save and follow every setting in `chrome.storage.sync` in `shared/steps.ts`, `shared/activation.ts` and `popup/popup.ts`; verify `npm run build` type-checks and no `storage.local` is left but the update migration
- [x] 1.2 On update, move local settings to sync storage in `background/background.ts`, renaming the old offset keys and keeping settings already synced; verify with `tests/mock/background.spec.ts`
- [x] 1.3 Point the test helpers in `tests/fixtures.ts` at sync storage; verify the mock tests pass
- [x] 1.4 Update the storage descriptions in `.claude/CLAUDE.md`; verify they match the code
- [x] 1.5 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
