# Spec Delta

## MODIFIED Requirements

### Requirement: Netflix seek, speed and volume shortcuts
`D`/`A` SHALL seek forward/backward by the time step from the `<video>`'s current time, through the player API in milliseconds. `E`/`Q` SHALL change the `<video>` element's `playbackRate` by the speed step (clamped 0–16) and `R` SHALL reset it to 1. `W`/`S` SHALL change the volume by the volume step in whole percent (clamped 0–100%), starting from the `<video>`'s volume and set through the player API.

#### Scenario: Seek on Netflix
- **WHEN** the time step is 5 and the user presses `d`
- **THEN** the player seeks 5000 ms forward through `videoPlayer.seek`

#### Scenario: Volume up on Netflix
- **WHEN** the volume is 0.5, the volume step is 10 and the user presses `w`
- **THEN** the player volume is set to 0.6 through `videoPlayer.setVolume`

### Requirement: Activation as on regular sites
The content script SHALL use the same activation as regular sites, with the same settings (see `video-activation`), on every Netflix page: by default a `<video>` turns on when it starts playing, muted or not, or when the user clicks inside it, and turns off after a click outside any video or once it is removed or hidden. The page script SHALL NOT wrap `history` functions.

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
