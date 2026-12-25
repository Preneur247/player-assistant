# Tasks

## 1. Icon

- [x] 1.1 In `activation.ts`, report off when the page of a controlled video goes away, and on when a kept page comes back with its video on; verify with an iframe removed and with going back

## 2. Tests and checks

- [x] 2.1 In `tests/mock/background.spec.ts`, cover an iframe removed or loading another page, and going back to a kept page; verify they fail before the change and pass after it
- [x] 2.2 Update the activation description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
