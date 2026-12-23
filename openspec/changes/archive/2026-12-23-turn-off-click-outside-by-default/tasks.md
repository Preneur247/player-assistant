# Tasks

## 1. Click outside off by default

- [x] 1.1 Turn `click_outside_video` off in the default settings, in the switch's first state in the popup and in the feedback form's example; verify `npm run build` type-checks
- [x] 1.2 Test that a click outside leaves the video on with nothing stored, and turn the setting on in the tests of what such a click does; verify the first fails without 1.1
- [x] 1.3 Update the popup's tests to the new default; verify they pass
- [x] 1.4 Keep a preview on YouTube's home page from turning it on in the real-site test of leaving the video's page, which the click outside hid; verify it passes repeatedly
- [x] 1.5 Run `openspec validate --all --strict` and `npm test`; verify everything passes
