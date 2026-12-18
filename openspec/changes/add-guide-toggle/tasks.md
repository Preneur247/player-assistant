# Tasks

## 1. Toggle

- [x] 1.1 In `popup.ts`, make `?` show the Guide when hidden and hide it when shown, and mark `?` pressed while it is shown; in `popup.css`, fill `?` red while pressed; verify `npm run build` type-checks and render the built popup

## 2. Tests and checks

- [x] 2.1 Extend the Guide test in `tests/mock/popup.spec.ts`: `?` pressed while shown, not after Back, and a second `?` closes it to the tab selected before; verify it passes
- [x] 2.2 Update the popup description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked

## Workflow follow-up

- Archive `add-popup-guide` before this change.
