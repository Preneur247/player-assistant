# Tasks

## 1. Support tab

- [x] 1.1 Add the Support markup and styles to `popup.html` and `popup.css`; verify the tab fills the popup without scrolling
- [x] 1.2 In `popup.ts`, set the links, copy the store link from Share, and open the feedback form with the version, browser and settings filled in; verify `npm run build` type-checks
- [x] 1.3 Add tests to `tests/mock/popup.spec.ts` for the Support layout, links, sharing and the feedback answers; verify they pass
- [x] 1.4 Update the popup description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 1.5 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
- [x] 1.6 Set the feedback form's address and question ids
- [x] 1.7 Set the Ko-fi address
