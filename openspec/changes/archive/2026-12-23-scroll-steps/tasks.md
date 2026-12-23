# Tasks

## 1. Scrolling a shortcut step

- [x] 1.1 Add changing a step without saving it to `shared/steps.ts`, and use it in `saveStep`; verify `npm run build` type-checks
- [x] 1.2 In `popup.ts`, change a step on scrolling over its stepper, and save it when the scroll stops or the popup closes; verify `npm run build` type-checks
- [x] 1.3 Add tests to `tests/mock/popup.spec.ts` for every scenario of Scrolling a shortcut step; verify they pass
- [x] 1.4 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
