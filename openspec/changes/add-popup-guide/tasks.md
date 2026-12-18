# Tasks

## 1. Guide view

- [x] 1.1 Export `loadOffsets` from `shared/offsets.ts` again; verify `npm run build` type-checks
- [x] 1.2 Add the Guide view to `popup.html` and `popup.css`: bar with Back and "Guide", the How to use steps and the General and Netflix shortcut groups, with each amount marked by its offset key; verify by rendering the built popup
- [x] 1.3 In `popup.ts`, open the Guide from `?`, return with Back, and fill the amounts from the stored offsets; verify `npm run build` type-checks

## 2. Tests and checks

- [x] 2.1 Add tests to `tests/mock/popup.spec.ts` for Guide opens from the ? button, Guide content (the steps and every key) and Guide amounts follow the offsets (defaults and stored); verify they pass
- [x] 2.2 Update the popup description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.3 Run `openspec validate add-popup-guide --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked

## Workflow follow-up

- Archive `add-auto-activation`, then `add-popup-shell`, then this change.
- Have the user check the Guide in Chrome and adjust its wording.
