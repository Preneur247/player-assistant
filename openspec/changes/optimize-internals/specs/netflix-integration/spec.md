# Spec Delta

## MODIFIED Requirements

### Requirement: Message relay
The content script SHALL relay messages between the page script (`window.postMessage`) and the extension (`chrome.runtime`): `init` (stored offsets), `ask` (playback status for the popup), `change offset` (from the popup) and `action` (icon state for the background worker).

#### Scenario: Offsets loaded on start
- **WHEN** the page script starts
- **THEN** it requests `init`, and the content script answers with the stored offsets or the defaults (5 s, 0.25, 10%)

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time offset (converted to milliseconds) through the player API. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed offset (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the player volume by the volume offset in whole percent (clamped 0–100%). `Home`/`End` SHALL seek to start/end and `0`–`9` SHALL seek to 0%–90% of the duration.

#### Scenario: Seek on Netflix
- **WHEN** the time offset is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

#### Scenario: Volume up on Netflix
- **WHEN** the player volume is 0.5, the volume offset is 10 and the user presses `w`
- **THEN** the player volume is set to 0.6 through `videoPlayer.setVolume`
