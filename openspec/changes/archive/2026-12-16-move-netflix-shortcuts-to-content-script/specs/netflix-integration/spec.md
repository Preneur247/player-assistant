# Spec Delta

## MODIFIED Requirements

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

### Requirement: Netflix shortcut gating
The content script SHALL handle `keydown` only while Player Assistant is on (see Automatic activation on watch pages). It SHALL listen in the bubble phase, never stop propagation, and ignore keys held with Ctrl/Alt/Shift/Meta. The page script SHALL run a command only while a player session whose id starts with `watch` exists, and SHALL swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant does not handle those keys on Netflix nor stop propagation

#### Scenario: Key on the browse page
- **WHEN** the user presses `d` on `/browse` while a trailer plays
- **THEN** nothing is sent to the page script

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time offset from the `<video>`'s current time, through the player API in milliseconds. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed offset (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the volume by the volume offset in whole percent (clamped 0–100%), starting from the `<video>`'s volume and set through the player API. `Home`/`End` SHALL seek to start/end and `0`–`9` SHALL seek to 0%–90% of the `<video>`'s duration.

#### Scenario: Seek on Netflix
- **WHEN** the time offset is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

#### Scenario: Volume up on Netflix
- **WHEN** the volume is 0.5, the volume offset is 10 and the user presses `w`
- **THEN** the player volume is set to 0.6 through `videoPlayer.setVolume`

### Requirement: Page message channel
Messages from the content script to the page script SHALL carry a Player Assistant channel marker and SHALL be posted to the page's own origin. The page script SHALL ignore a message that comes from another window, such as an iframe, or that lacks the marker.

#### Scenario: Message from an iframe
- **WHEN** an iframe on a Netflix page posts a message shaped like Player Assistant's `seek` to the top window
- **THEN** the page script ignores it and the player does not seek

#### Scenario: Netflix's own messages
- **WHEN** Netflix's scripts post messages on the same window without the marker
- **THEN** the page script does not react to them
