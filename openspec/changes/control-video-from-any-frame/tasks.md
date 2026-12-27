# Tasks

## 1. Frames

- [x] 1.1 Have the background worker tell every frame of the tab when a video turns on or off, and pass on a shortcut pressed in another frame; verify every kind of key, fullscreen included, works from the page around an embedded video
- [x] 1.2 Verify a video that turned on by playing gets them too, and that "With Sound" leaves the page its keys while a muted one plays
- [x] 1.3 Have the page around an iframe that goes away ask whether the video is still there; verify the icon and the keys while the background worker is asleep
- [x] 1.4 Have an iframe check where the controlled video is once it loads, and gather what the frames tell each other about the video in `controls/active-video.ts`; verify the shortcuts work in an iframe added later that was never clicked, also while the background worker is asleep

## 2. Tests and checks

- [x] 2.1 Cover shortcuts from another frame in `tests/mock/generic.spec.ts`; verify the tests fail before the change and pass after it
- [x] 2.2 Try both settings on real sites with an embedded player; verify the icon matches what the keys do
- [x] 2.3 Update `.claude/CLAUDE.md`; verify it matches the code
- [x] 2.4 Run `openspec validate --all --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked
