# Tasks

## 1. Fit

- [x] 1.1 In `popup.css`, give the popup the height Chrome leaves it when that is less than its own, and the Status and Support rows a least height; verify in the real popup at 100%, 125%, 150% and 175% default zoom that the footer is in sight and that 100% looks as before

## 2. Tests and checks

- [x] 2.1 In `tests/mock/popup.spec.ts`, cover the footer in sight and the scrolling areas at the heights of 125% and 150% zoom; verify the tests fail without the change and pass with it
- [x] 2.2 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
