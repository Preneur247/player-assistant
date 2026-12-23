# Spec Delta

## MODIFIED Requirements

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
