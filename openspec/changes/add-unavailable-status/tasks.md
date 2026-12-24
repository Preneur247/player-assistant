# Tasks

## 1. Message

- [x] 1.1 In `popup.html`, add the "Not available on this page" area next to the "No video turned on" one; in `popup.ts`, show it when Chrome says the tab has no receiver for the status request, and reload the tab from its icon and button; verify `npm run build` type-checks and render the built popup

## 2. Tests and checks

- [x] 2.1 In `tests/mock/popup.spec.ts`, cover one of Chrome's own pages and reloading it, a page open before the extension runs in it and then reloaded, and a regular page without a video; verify they pass
- [x] 2.2 Update the popup description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.3 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
