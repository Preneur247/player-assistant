# Tasks

## 1. Excluded sites

- [x] 1.1 Add the `sites` group to the settings and the site's name to `shared/`; verify `npm run typecheck` passes
- [x] 1.2 Turn no video on on an excluded site and turn the controlled one off when its site is excluded; verify with tests for clicking, playing, keys, iframes, Netflix and including again
- [x] 1.3 Check that a page the browser keeps follows sites excluded meanwhile; verify with a test that goes back to one
- [x] 1.4 Answer the popup's request for the site; verify with a test of the header's button

## 2. Popup

- [x] 2.1 Add the pages with Back, shared with the Guide; verify with tests that Back returns to where the page was opened from
- [x] 2.2 Arrange Settings in two boxes and move the Turn on and Turn off controls to their pages; verify the existing Settings tests pass on the pages, and that Settings does not scroll
- [x] 2.3 Add the site button, its card and the Status of an excluded site; verify with a test for each scenario
- [x] 2.4 Add the Excluded sites page with adding, removing and checking; verify with a test for each scenario
- [x] 2.5 Give the feedback form the number of excluded sites; verify its test

## 3. Checks

- [x] 3.1 Update `README.md` and `.claude/CLAUDE.md`; verify they match the code
- [x] 3.2 Compare each page of the popup with the agreed pictures, at 540 px and at 125% and 150% zoom
- [x] 3.3 Run `openspec validate --all` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
