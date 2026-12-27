# Tasks

## 1. Turning on again

- [x] 1.1 In `active-video.ts`, keep when each video last turned on and when the user last clicked outside, and switch videos without an off report; verify the icon changes to on only
- [x] 1.2 In `auto-activation.ts`, turn a video that plays on on again once none is on and the user did not turn it off; verify it after an ad is removed or hidden, in the page and in an iframe, and after the video or its iframe was hidden
- [x] 1.3 In `auto-activation.ts`, listen for the pause on the video itself; verify a video taken out and put back turns on when played, also over another one
- [x] 1.4 In `auto-activation.ts`, with "Video out of view" on, wait until the video is in view; verify a video starting below leaves control where it is, and one scrolled out stays off

## 2. Tests and checks

- [x] 2.1 Cover them in `tests/mock/generic.spec.ts` and `tests/mock/background.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 Update the descriptions in `.claude/CLAUDE.md`; verify they match the code
- [x] 2.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
