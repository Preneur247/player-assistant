# netflix-integration Specification

## Purpose
Provide Player Assistant shortcuts on Netflix through Netflix's own in-page player API, while leaving the standard keys and Netflix's other keys to Netflix. Implemented by `extension/src/content/entry/netflix.ts` (isolated-world content script), which uses `extension/src/content/controls/players/netflix-player.ts`, and `extension/src/content/controls/players/netflix-api.ts` (main-world content script that runs player commands).

## Requirements

### Requirement: Page-context script injection
On `https://*.netflix.com/*` the extension SHALL run `content/controls/players/netflix-api.js` as a content script in the page's main world, so it can reach `netflix.appContext.state.playerApp.getAPI().videoPlayer`, and `content/entry/netflix.js` as one in the isolated world, both at `document_start`. The extension SHALL NOT expose any of its files as web-accessible resources.

#### Scenario: Netflix page load
- **WHEN** any `netflix.com` page loads
- **THEN** `netflix-api.js` runs in the page's own JavaScript context and `netflix.js` in the extension's, both before the page's own scripts

#### Scenario: Extension files not reachable from pages
- **WHEN** a page requests `chrome-extension://<extension id>/content/controls/players/netflix-api.js`
- **THEN** the request fails

### Requirement: Message relay
The content script SHALL read the shortcut steps from `chrome.storage.sync` on start and whenever it changes, with defaults for anything not stored, and SHALL answer a status request (`get_status`) itself from the `<video>`. It SHALL report `action` to the background worker itself (see Activation as on regular sites). It SHALL send the page script only player commands: `seek` (milliseconds), `setVolume` (0–1) and `toggleCaptions`. The page script SHALL NOT post messages.

#### Scenario: Steps loaded on start
- **WHEN** a Netflix page loads with a stored time step of 10
- **THEN** `d` seeks 10 seconds

#### Scenario: Content script starts after the page script
- **WHEN** the content script starts after the page script, with a stored time step of 10
- **THEN** `d` seeks 10 seconds, since the content script reads the shortcut steps and the page script needs none

#### Scenario: Step saved while Netflix is open
- **WHEN** a time step of 10 is saved to storage while a Netflix tab is open
- **THEN** `d` on that tab seeks 10 seconds without reloading

#### Scenario: Status asked from the popup
- **WHEN** a status request is sent to a Netflix tab that is playing an episode
- **THEN** the content script answers with the `<video>`'s time, duration, speed and volume, without asking the page script

### Requirement: Netflix shortcut gating
The content script SHALL handle `keydown` on `window` only while a video is active (see Activation as on regular sites), in the capture phase, so that it sees a key before Netflix does, and ignore keys held with Ctrl/Alt/Shift/Meta. The page script SHALL run a command only while a player session whose id starts with `watch` exists, and SHALL swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant neither acts on those keys on Netflix nor stops their propagation

#### Scenario: Netflix stops a key
- **WHEN** a video is active and Netflix's own handler stops the propagation of `d`
- **THEN** the shortcut still seeks forward

#### Scenario: Key on the browse page
- **WHEN** a trailer on `/browse` is active and the user presses `d`
- **THEN** the page script runs no command, since no episode is being watched

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time step from the `<video>`'s current time, through the player API in milliseconds. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed step (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the volume by the volume step in whole percent (clamped 0–100%), starting from the `<video>`'s volume and set through the player API.

#### Scenario: Seek on Netflix
- **WHEN** the time step is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

#### Scenario: Volume up on Netflix
- **WHEN** the volume is 0.5, the volume step is 10 and the user presses `w`
- **THEN** the player volume is set to 0.6 through `videoPlayer.setVolume`

### Requirement: Netflix jump shortcuts
`Home`/`End` SHALL seek to the start/end and `0`–`9` SHALL seek to 0%–90% of the `<video>`'s duration, through the player API.

#### Scenario: Number key on Netflix
- **WHEN** the episode is 1000 s long and the user presses `5`
- **THEN** the player seeks to 500000 ms through `videoPlayer.seek`

### Requirement: S skips intro before lowering volume
While Netflix's button to skip an intro, a recap or the like is present, `S` SHALL click it and SHALL NOT change the volume. Otherwise `S` SHALL lower the volume. Netflix SHALL NOT receive the key in either case. The button is an element whose `data-uia` starts with `player-skip-`, or with class `watch-video--skip-content-button`.

#### Scenario: Skip intro button visible
- **WHEN** the skip-intro button is on screen and the user presses `s`
- **THEN** the button is clicked, which skips the intro, and the volume is unchanged

#### Scenario: No skip intro button
- **WHEN** no skip-intro button is on screen and the user presses `s`
- **THEN** the volume is lowered and Netflix does not receive the key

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

### Requirement: Activation as on regular sites
The content script SHALL use the same activation as regular sites, with the same settings (see `video-activation`), on every Netflix page: by default a `<video>` turns on when it starts playing, muted or not, or when the user clicks inside it, and turns off once it is removed or hidden. The page script SHALL NOT wrap `history` functions.

#### Scenario: Opening an episode from the browse page
- **WHEN** the user navigates from `/browse` to `/watch/12345` without a full page reload and the episode plays
- **THEN** the toolbar icon turns on

#### Scenario: Episode playing muted
- **WHEN** an episode plays muted
- **THEN** the toolbar icon turns on

#### Scenario: Clicking an episode that is not playing
- **WHEN** a watch page shows an episode that has not started playing and the user clicks inside it
- **THEN** the toolbar icon turns on

#### Scenario: Leaving the watch page
- **WHEN** the user navigates from `/watch/...` back to `/browse` and Netflix removes or hides the player
- **THEN** the toolbar icon turns off

#### Scenario: Trailer on the browse page
- **WHEN** a trailer `<video>` plays on `/browse`
- **THEN** the toolbar icon turns on, as for any video that starts playing

#### Scenario: Next episode
- **WHEN** Netflix replaces the `<video>` for the next episode and the new one starts playing
- **THEN** the toolbar icon turns off with the old video and on again with the new one, and the shortcuts act on the new one

### Requirement: Watched video in the media session
The page script SHALL set the browser's media session metadata to the watched episode's title and still, or a film's title and artwork, from the video metadata Netflix has loaded for the watched player's movie id. It SHALL check on every time update of a video, set it again when the id changes, and clear it when no episode is watched. Until Netflix has loaded the id's metadata, it SHALL leave the media session as it is.

#### Scenario: Episode
- **WHEN** an episode plays on a watch page
- **THEN** the status names the episode by its own title, without the show's, and its cover is the episode's still

#### Scenario: Next episode in the same video
- **WHEN** Netflix moves on to the next episode without replacing the video
- **THEN** the status names the next episode, with its still

#### Scenario: Film
- **WHEN** a film plays
- **THEN** the status names the film, and its cover is the film's artwork

### Requirement: Netflix keys and keys kept from Netflix
Besides the standard and assistant keys (see Standard keys and assistant keys in `keyboard-shortcuts`), the content script SHALL handle the Netflix keys, shortcuts only on Netflix: `C`, `S` while an intro can be skipped, and `N`. It SHALL stop the propagation of every Netflix key and assistant key and prevent its default, so that no `keypress` follows, and never stop a standard key. The page SHALL NOT scroll with `Space`, `Home` and `End`.

#### Scenario: Assistant key on Netflix
- **WHEN** a video is active and the user presses `d`
- **THEN** the shortcut seeks forward and Netflix does not receive the key

#### Scenario: Netflix key
- **WHEN** a video is active and the user presses `c`
- **THEN** the captions switch and Netflix does not receive the key

#### Scenario: Scrolling keys
- **WHEN** a video is active and the user presses `Space`, `Home` or `End`
- **THEN** the page does not scroll
