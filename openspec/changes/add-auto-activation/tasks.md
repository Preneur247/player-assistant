# Tasks

## 1. Shared checks

- [x] 1.1 Add `extension/src/shared/activation.ts` with `findClickedVideo` moved from `generic.ts`, a playing check, and a function that registers the `playing` capture listener on `window` and calls back with the `<video>` that started playing. List it under `shared/` in `.claude/CLAUDE.md`. Verify: `npm run build` passes and the existing click tests in `extension/tests/mock/generic.spec.ts` still pass.

## 2. Auto activation in a frame

- [x] 2.1 In `extension/src/content/generic.ts`, replace `clicked_outside_video` with turning off: a click outside any video releases the active video and reports `off`. Update the click-outside stand-in tests in `extension/tests/mock/generic.spec.ts`: the icon turns off, the keys reach the page, and a click on the video or a video that starts playing turns it on again. Verify: `npm run test:mock` passes.
- [x] 2.2 Use the shared listener to activate a `<video>` that starts playing and is not the active one, and check the frame's videos once in Init for one already playing. Verify: `npm run build` passes.
- [x] 2.3 Release an active video that is no longer in the document and report `off`. Verify: `npm run build` passes.
- [x] 2.4 Add stand-in tests in `extension/tests/mock/generic.spec.ts` for each scenario of "Activate a video that starts playing", "Release a video that is gone" and "Turn off on a click outside any video": autoplay turns on; muted playback turns on too; a video that starts playing takes over from a clicked one; a video playing before the script starts is found; pausing keeps the shortcuts; a removed video turns the icon off. Add a stand-in page if a video must start playing before the content script runs. Verify: `npm run test:mock` passes.
- [x] 2.5 Watch the active video with a `ResizeObserver` and release it once it is removed or `checkVisibility()` is false, without waiting for a key. Add stand-in tests: a removed video turns the icon off; a `pushState` that hides the active video turns it off; one that leaves it shown keeps it on. Verify: `npm run test:mock` passes.
- [x] 2.6 Also turn on a video the first time a `timeupdate` shows it playing without the script having seen it play, remembered in a `WeakSet`, and drop the scan at start. Add stand-in tests: a video played before it is added to the page turns on; a video still playing after a click outside stays off. Verify: `npm run test:mock` passes.
- [x] 2.7 Drop the `playing` listener: turn on a video when `timeupdate` shows it playing and it is not in the set of videos seen playing; remove it from the set on `pause` and `emptied`. Add stand-in tests: after a click outside, a video paused and played again turns on; a video whose media is replaced and played turns on; A played, then B, then A paused and played again takes over. Verify: `npm run test:mock` passes.
- [x] 2.8 Turn on faster: also run the seen-playing check on `playing`, so a video turns on as soon as it starts, and report `on` at once instead of after 300 ms. Add a stand-in test: after a click outside, a `playing` at the end of a buffering stall keeps it off. Verify: `npm run test:mock` passes.
- [x] 2.9 Add stand-in tests for several videos playing at once: the last to start keeps control while all play, including a third added later and one in an iframe; a click on one of them hands it control; after a click outside none turns on. Verify: `npm run test:mock` passes.
- [x] 2.10 Add a stand-in page with three videos playing and one in an iframe, as a feed has, and a test that walks it: the last to start is controlled, then the clicked one, none after a click outside, then one paused and played again, then the iframe's once clicked. Verify: `npm run test:mock` passes.
- [x] 2.11 Remove `unstickPlayback` from `extension/src/content/generic.ts` and the "Recover from a stuck buffer" requirement. Verify: `npm run build` passes.
- [x] 2.12 Lay out `extension/src/shared/activation.ts` as Active, Click activation, Auto activation, Messages, Start, with a start function for each way of turning on. Verify: `npm test` passes.

## 3. One video per tab

- [x] 3.1 In `extension/src/background/background.ts`, add the frame id to the `on` report's type and a `release` message type; on an `on` with an id, send `{ msg: 'release', keep: id }` to the tab. In `generic.ts`, pick a random frame id at start, send it with `on`, and on a `release` for another id abort the active video's listeners and clear it without reporting `off`. Verify: `npm run build` passes.
- [x] 3.2 Add stand-in tests with `extension/tests/mock/pages/frame.html`: a video in the top page is released when a video in the iframe is activated, the icon stays on, and the popup shows the iframe's video. Verify: `npm run test:mock` passes.

## 4. Netflix

- [x] 4.1 In `extension/src/content/netflix.ts`, add the `turned_on` flag that a playback of the watch page's video or a click inside it sets, cleared when leaving the watch page; be on only while on a watch page, with a video, and turned on; check the video once when the watch page first shows it. Verify: `npm run build` passes.
- [x] 4.2 Have the existing tests turn the stand-in Netflix on with a click, and add stand-in tests in `extension/tests/mock/netflix.spec.ts` for the scenarios of "Activation as on regular sites": on when the episode plays; on when it plays muted; an episode that is not playing turns on after a click;  the next episode keeps it on. Verify: `npm run test:mock` passes.
- [x] 4.3 Move the whole activation into `extension/src/shared/activation.ts`: the active video, the click and `playing` listeners, the release once gone or after a click outside, the frame id, the reports, and the `ask` and `release` messages; register the click listener at once if the page has loaded and ignore untrusted clicks. Have `generic.ts` and `netflix.ts` start it with their player, on every page, and read the active player in their own `keydown` listener. Remove Netflix's URL check and `MutationObserver`. Update `.claude/CLAUDE.md`. Verify: `npm run build` passes.
- [x] 4.4 Update the stand-in tests in `extension/tests/mock/netflix.spec.ts`: the next episode turns on once the new video plays; a trailer on `/browse` turns on and its keys send no player command; N does not turn it off. Verify: `npm run test:mock` passes.

## 5. Real sites

- [x] 5.1 In `extension/tests/real/sites.spec.ts`, add a YouTube test that the watch page's video turns Player Assistant on without a click when it plays. Verify: `npm run test:real -- --grep YouTube` passes locally, or the reason it cannot is reported.
- [x] 5.2 In `extension/tests/real/sites.spec.ts`, add a YouTube test that going from the watch page to the home page with YouTube's logo turns Player Assistant off. Verify: `npm run test:real -- --grep YouTube` passes locally.

## 6. Verification

- [x] 6.1 Run `npm test` in `extension/` and `openspec validate add-auto-activation --strict`. Verify: every test passes, skipped real-site tests are reported as not checked, and validation succeeds.
- [ ] 6.2 Load `extension/dist/` in Chrome and try a site with an autoplaying video with sound, a muted autoplay such as Instagram stories, a page with a video in an iframe, and a Netflix episode played with sound and muted. Verify: each behaves as the specs say (manual, by the user).

## Workflow follow-up

- Archive the change with `/opsx:archive` after it is merged.
