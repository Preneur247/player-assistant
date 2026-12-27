# Tasks

## 1. Auto activation

- [x] 1.1 In `activation.ts`, listen for playing videos on shadow roots too; verify a video in one turns on by playing
- [x] 1.2 Add `shadow-root-events.ts`, which tells the content script about new shadow roots; verify a video turns on in one added later, declared in HTML or put in the page while it plays, and that the page sees no event of the extension

## 2. Tests and checks

- [x] 2.1 Cover each scenario in `tests/mock/generic.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 In `tests/real/sites.spec.ts`, check that Archive.org's video turns on by playing
- [x] 2.3 Play videos on several real sites, in the page, a shadow root and an iframe; verify they turn on without a click and the shortcuts work
- [x] 2.4 Update `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.5 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
