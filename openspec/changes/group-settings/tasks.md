# Tasks

## 1. Group the settings

- [x] 1.1 Group the settings, their defaults, loading and saving in `shared/settings.ts`, and use them in `content/` and `popup/`; verify `npm run build` type-checks
- [x] 1.2 Move the settings of older versions to their groups on update and install in `background/background.ts`; verify with tests in `tests/mock/background.spec.ts` for 2.0.0, before 2.0.0, both, a group already synced, and a new install
- [x] 1.3 Update the stored settings in the mock tests and add one for a setting missing from its group; verify they pass
- [x] 1.4 Name the Turn on when and Turn off when settings in `popup.html` and the feedback form as in storage; verify with `tests/mock/popup.spec.ts`
- [x] 1.5 Update the storage description in `.claude/CLAUDE.md`; verify it matches the code
- [x] 1.6 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
