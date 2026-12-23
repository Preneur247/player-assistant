# Tasks

## 1. Start with the page

- [x] 1.1 In `manifest.json`, run `generic.js` and `netflix.js` at `document_start`; in `shared/activation.ts`, listen for clicks at once and leave a hidden video until it is shown; verify `npm run build` type-checks
- [x] 1.2 Add mock tests for the scenarios; verify they pass, and fail without 1.1

## 2. Checks

- [x] 2.1 Run `openspec validate --all --strict` and `npm test`; verify everything passes
- [x] 2.2 On the real Netflix in Chrome, which the tests cannot reach, try the shortcuts and turning on by playing and by clicking
