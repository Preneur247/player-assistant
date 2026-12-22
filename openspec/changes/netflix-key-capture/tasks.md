# Tasks

## 1. Capture phase on the page

- [x] 1.1 In `netflix.ts`, `netflix-player.ts` and `shared/activation.ts`, listen on `window` in the capture phase; verify `npm run build` type-checks
- [x] 1.2 Add mock tests for the scenarios where Netflix stops a key and where it removes the skip-intro button; verify they pass, and fail without 1.1
- [x] 1.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes
- [ ] 1.4 Try the shortcuts and `S` during an intro on the real Netflix in Chrome, which the tests cannot reach
