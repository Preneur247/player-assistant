# netflix-integration Specification

## Purpose
Provide Player Assistant shortcuts on Netflix through Netflix's own in-page player API, while keeping Netflix's native shortcuts working. Implemented by `extension/src/content/netflix.ts` (isolated-world content script) and `extension/src/content/netflix-player.ts` (main-world content script that runs player commands).

## Requirements

### Requirement: Page-context script injection
On `https://*.netflix.com/*` the content script SHALL append a `<script>` tag that loads `js/pa4nf.js` (a web-accessible resource) into the page context, so it can reach `netflix.appContext.state.playerApp.getAPI().videoPlayer`.

#### Scenario: Netflix page load
- **WHEN** any `netflix.com` page loads
- **THEN** `pa4nf.js` runs in the page's own JavaScript context

### Requirement: Message relay
The content script SHALL relay messages between the page script (`window.postMessage`) and the extension (`chrome.runtime`): `init` (stored offsets), `ask` (playback status for the popup), `change offset` (from the popup) and `action` (icon state for the background worker).

#### Scenario: Offsets loaded on start
- **WHEN** the page script starts
- **THEN** it requests `init`, and the content script answers with the stored offsets or the defaults (5 s, 0.25, 0.10)

### Requirement: Automatic activation on watch pages
The page script SHALL detect in-app navigation by wrapping `history.pushState`/`history.replaceState` and listening for `popstate`. On every location change it SHALL first report `action: off`; if the URL matches `https://(www.)netflix.com/watch/...`, it SHALL poll every 100 ms until a `<video>` exists and then report `action: on`. No click on the video is required on Netflix.

#### Scenario: Opening an episode from the browse page
- **WHEN** the user navigates from `/browse` to `/watch/12345` without a full page reload
- **THEN** the toolbar icon turns on once the video element appears

#### Scenario: Leaving the watch page
- **WHEN** the user navigates from `/watch/...` back to `/browse`
- **THEN** the toolbar icon turns off

### Requirement: Netflix shortcut gating
The page script SHALL handle `keydown` only on watch pages that have a player session whose id starts with `watch`. It SHALL listen in the bubble phase, never stop propagation, ignore keys held with Ctrl/Alt/Shift/Meta, and swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant does not handle those keys on Netflix nor stop propagation

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time offset (converted to milliseconds) through the player API. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed offset (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the player volume by the volume offset (clamped 0–1). `Home`/`End` SHALL seek to start/end and `0`–`9` SHALL seek to 0%–90% of the duration.

#### Scenario: Seek on Netflix
- **WHEN** the time offset is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

### Requirement: S skips intro before lowering volume
When a "skip credits/intro" button (element with class `skip-credits`) is present, `S` SHALL NOT change the volume, so Netflix's native skip-intro behavior applies.

#### Scenario: Skip intro button visible
- **WHEN** the skip-intro button is on screen and the user presses `s`
- **THEN** the volume is unchanged and Netflix skips the intro

### Requirement: Next episode
`N` SHALL click the first available next-episode control among `[data-uia="control-next"]`, `[data-uia="next-episode-seamless-button"]` and `[data-uia="next-episode-seamless-button-draining"]`. If none exists, it SHALL log and do nothing.

#### Scenario: Next episode available
- **WHEN** the current title is a series with a following episode and the user presses `n`
- **THEN** playback moves to the next episode

### Requirement: Caption language toggle
`C` SHALL switch the text track to the first available track whose BCP 47 code is in `zh-Hant` or `en` and differs from the current track.

#### Scenario: Toggle from Chinese to English
- **WHEN** the current subtitle is `zh-Hant` and an `en` track exists
- **THEN** pressing `c` switches subtitles to English, and pressing it again switches back to Traditional Chinese

#### Scenario: Neither language available
- **WHEN** neither a `zh-Hant` nor an `en` text track exists other than the current one
- **THEN** the subtitle track is unchanged
