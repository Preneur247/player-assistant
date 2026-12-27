# Tasks

## 1. Click activation

- [x] 1.1 In the manifest, run in iframes without an address of their own and require Chrome 119, also as the build target; verify a video in a `srcdoc`, `blob:` and `data:` iframe turns on
- [x] 1.2 In `activation.ts`, look for the video at the clicked point, then pass the click to the frames around it and the iframes at that point; verify a video under an iframe, and one in an iframe under another element, turn on
- [x] 1.3 Leave the focus where the user clicked; verify typing in a clicked text field still goes there
- [x] 1.4 Tell every iframe about a click no video was at; verify a click outside turns the video off in any frame with the setting on

## 2. Tests and checks

- [x] 2.1 Cover each case in `tests/mock/generic.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 Click videos on real sites: in the page, a shadow root and an iframe; verify the shortcuts work
- [x] 2.3 Update `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.4 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
