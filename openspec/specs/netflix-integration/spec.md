# netflix-integration Specification

## Purpose
Provide Player Assistant shortcuts on Netflix through Netflix's own in-page player API, while keeping Netflix's native shortcuts working. Implemented by `extension/src/content/netflix.ts` (isolated-world content script) and `extension/src/content/netflix-player.ts` (main-world content script that runs player commands).

## Requirements

### Requirement: Page-context script injection
On `https://*.netflix.com/*` the extension SHALL run `content/netflix-player.js` as a content script in the page's main world at `document_start`, so it can reach `netflix.appContext.state.playerApp.getAPI().videoPlayer` and is listening before the isolated-world content script `content/netflix.js` starts at `document_idle`. The extension SHALL NOT expose any of its files as web-accessible resources.

#### Scenario: Netflix page load
- **WHEN** any `netflix.com` page loads
- **THEN** `netflix-player.js` runs in the page's own JavaScript context before `netflix.js` runs

#### Scenario: Extension files not reachable from pages
- **WHEN** a page requests `chrome-extension://<extension id>/content/netflix-player.js`
- **THEN** the request fails

### Requirement: Message relay
The content script SHALL read the offsets from `chrome.storage.local` on start and whenever it changes, with defaults for anything not stored, and SHALL answer the popup's `ask` itself from the `<video>`. It SHALL report `action` to the background worker itself (see Automatic activation on watch pages). It SHALL send the page script only player commands: `seek` (milliseconds), `setVolume` (0–1) and `toggleCaptions`. The page script SHALL NOT post messages.

#### Scenario: Offsets loaded on start
- **WHEN** a Netflix page loads with a stored time offset of 10
- **THEN** `d` seeks 10 seconds

#### Scenario: Content script starts after the page script
- **WHEN** the content script starts after the page script, with a stored time offset of 10
- **THEN** `d` seeks 10 seconds, since the content script reads the offsets and the page script needs none

#### Scenario: Offset saved while Netflix is open
- **WHEN** the user saves a time offset of 10 in the popup while a Netflix tab is open
- **THEN** `d` on that tab seeks 10 seconds without reloading

#### Scenario: Status asked from the popup
- **WHEN** the popup sends `ask` to a Netflix tab that is playing an episode
- **THEN** the content script answers with the `<video>`'s time, duration, speed and volume, without asking the page script

### Requirement: Automatic activation on watch pages
The content script SHALL treat Player Assistant as on while the URL matches `https://(www.)netflix.com/watch/...` and the page has a `<video>`, and off otherwise. It SHALL check again when the DOM changes, at most once every 100 ms, and report `action: on`/`off` to the background worker only when the state changes. The page script SHALL NOT wrap `history` functions. No click on the video is required on Netflix.

#### Scenario: Opening an episode from the browse page
- **WHEN** the user navigates from `/browse` to `/watch/12345` without a full page reload
- **THEN** the toolbar icon turns on once the video element appears

#### Scenario: Leaving the watch page
- **WHEN** the user navigates from `/watch/...` back to `/browse`
- **THEN** the toolbar icon turns off

#### Scenario: Trailer on the browse page
- **WHEN** the user leaves a watch page before its video appears and a trailer `<video>` then plays on `/browse`
- **THEN** the toolbar icon stays off

#### Scenario: Next episode
- **WHEN** playback moves from `/watch/1` to `/watch/2` and a `<video>` stays on the page
- **THEN** the toolbar icon stays on and no new `action` is sent

### Requirement: Netflix shortcut gating
The content script SHALL handle `keydown` only while Player Assistant is on (see Automatic activation on watch pages). It SHALL listen in the bubble phase, never stop propagation, and ignore keys held with Ctrl/Alt/Shift/Meta. The page script SHALL run a command only while a player session whose id starts with `watch` exists, and SHALL swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant does not handle those keys on Netflix nor stop propagation

#### Scenario: Key on the browse page
- **WHEN** the user presses `d` on `/browse` while a trailer plays
- **THEN** nothing is sent to the page script

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time offset from the `<video>`'s current time, through the player API in milliseconds. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed offset (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the volume by the volume offset in whole percent (clamped 0–100%), starting from the `<video>`'s volume and set through the player API.

#### Scenario: Seek on Netflix
- **WHEN** the time offset is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

#### Scenario: Volume up on Netflix
- **WHEN** the volume is 0.5, the volume offset is 10 and the user presses `w`
- **THEN** the player volume is set to 0.6 through `videoPlayer.setVolume`

### Requirement: Netflix jump shortcuts
`Home`/`End` SHALL seek to the start/end and `0`–`9` SHALL seek to 0%–90% of the `<video>`'s duration, through the player API.

#### Scenario: Number key on Netflix
- **WHEN** the episode is 1000 s long and the user presses `5`
- **THEN** the player seeks to 500000 ms through `videoPlayer.seek`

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
`C` SHALL switch the text track to the first available track that is Traditional Chinese or English and is not in the language of the current track. A track's language comes from its BCP 47 code read for language and script, whatever region it names: Traditional Chinese is Chinese in traditional characters, English is any English. A code that cannot be read matches neither language.

#### Scenario: Toggle from Chinese to English
- **WHEN** the current subtitle is `zh-Hant` and an `en` track exists
- **THEN** pressing `c` switches subtitles to English, and pressing it again switches back to Traditional Chinese

#### Scenario: Traditional Chinese tagged with a region
- **WHEN** the current subtitle is English and the only Chinese track in traditional characters is tagged `zh-TW`, `zh-HK`, `zh-Hant-TW` or `zh-Hant-HK`
- **THEN** pressing `c` switches subtitles to that track

#### Scenario: Simplified Chinese and Cantonese are skipped
- **WHEN** the current subtitle is English and Netflix lists `zh-CN` and `yue` before a `zh-HK` track
- **THEN** pressing `c` switches subtitles to the `zh-HK` track

#### Scenario: Several tracks in the same language
- **WHEN** the current subtitle is English and both `zh-Hant-TW` and `zh-Hant-HK` tracks exist
- **THEN** pressing `c` switches subtitles to whichever of them Netflix lists first

#### Scenario: Unreadable code
- **WHEN** a track's BCP 47 code cannot be read as a language tag
- **THEN** that track is never chosen by `c`

#### Scenario: Neither language available
- **WHEN** neither a Traditional Chinese nor an English text track exists other than in the current track's language
- **THEN** the subtitle track is unchanged

### Requirement: Page message channel
Messages from the content script to the page script SHALL carry a Player Assistant channel marker and SHALL be posted to the page's own origin. The page script SHALL ignore a message that comes from another window, such as an iframe, or that lacks the marker.

#### Scenario: Message from an iframe
- **WHEN** an iframe on a Netflix page posts a message shaped like Player Assistant's `seek` to the top window
- **THEN** the page script ignores it and the player does not seek

#### Scenario: Netflix's own messages
- **WHEN** Netflix's scripts post messages on the same window without the marker
- **THEN** the page script does not react to them
