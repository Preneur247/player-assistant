# Tasks

## 1. Activation order

- [x] 1.1 In `messages.ts`, add when a video turned on to the on, off and release messages, and `isOlder`, which orders two; verify the type check passes
- [x] 1.2 In `activation.ts`, stamp each activation later than any heard of, and release only an earlier video; verify two videos starting together leave one on
- [x] 1.3 In `background.ts`, keep each tab's frame that turned on last, ignore an off report from another, and change the icon one at a time; verify with reports out of order and icon changes of different length

## 2. Tests and checks

- [x] 2.1 Cover them in `tests/mock/background.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 Switch videos and start two together 10000 times each; verify no wrong icon and exactly one video on
- [x] 2.3 Update the descriptions in `.claude/CLAUDE.md`; verify they match the code
- [x] 2.4 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
