# Tasks

## 1. Shadow roots

- [x] 1.1 Add `shadow-roots.ts` and use it for playing videos, clicks and iframes; verify a video in a closed shadow root turns on by playing and by a click
- [x] 1.2 Follow the focus into shadow roots in `shortcuts.ts`; verify typing in a field inside a closed one runs no shortcut

## 2. Tests and checks

- [x] 2.1 Cover each scenario in `tests/mock/generic.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 Measure a look on pages of 5,000 and 20,000 elements and on a real site; verify it does not hold up the page
- [x] 2.3 Update `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.4 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
