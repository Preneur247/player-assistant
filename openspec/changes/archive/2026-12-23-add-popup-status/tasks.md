# Tasks

## 1. Status answer

- [x] 1.1 In `shared/status.ts`, add whether the video is paused and its details (site, title, cover), read once per video source; pass the active video from `shared/activation.ts`; verify `npm run build` type-checks

## 2. Status tab

- [x] 2.1 Add the Status markup and styles to `popup.html` and `popup.css`: the empty state with "How to use", and the video's cover with its title, site and play state over it, and the Time, Speed and Volume rows; verify by rendering the built popup
- [x] 2.2 In `popup.ts`, ask for the status every 0.5 seconds and show it, reusing the old status bars' code; open the Guide from "How to use"; verify `npm run build` type-checks

## 3. Netflix

- [x] 3.1 In `content/netflix-player.ts`, set the media session to the watched episode's title and still, or the film's title and artwork, on every time update; in `shared/status.ts`, read the details again when the media session metadata changes; verify `npm run build` type-checks
- [x] 3.2 Give the Netflix stand-in page a movie id and video metadata, and add tests to `tests/mock/netflix.spec.ts` for an episode, the next episode in the same video, a film, and metadata not loaded yet; verify they pass

## 4. Tests and checks

- [x] 4.1 Add tests to `tests/mock/popup.spec.ts` for Status of the controlled video, Status without a controlled video, and the video details (media controls, poster, no thumbnail, iframe); verify they pass
- [x] 4.2 Update the popup and Netflix and `status.ts` descriptions in `.claude/CLAUDE.md`; verify they match the code
- [x] 4.3 Run `openspec validate add-popup-status --strict` and `npm test`; verify everything passes, and report skipped real-site tests as not checked

## Workflow follow-up

- Archive `add-auto-activation`, `add-popup-shell` and `add-popup-guide` before this change.
- Have the user check Status in Chrome, including Netflix, and adjust it.
