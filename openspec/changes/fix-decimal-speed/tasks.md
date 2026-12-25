# Tasks

- [x] 1.1 In `tests/mock/generic.spec.ts`, cover a step of 0.1 down to 0 and back, and speeds Chrome refuses; verify the tests fail before the change
- [x] 1.2 In `shortcuts.ts` and `limits.ts`, give the exact decimal speed and pass over those Chrome refuses; verify the tests pass
- [x] 1.3 Round speeds to four decimals, in the popup too; cover a long speed set by the site in `tests/mock/popup.spec.ts`
- [x] 1.4 Take only digits and a decimal point in the step fields, and no step below the minimum; cover both in `tests/mock/popup.spec.ts`
- [x] 1.5 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
