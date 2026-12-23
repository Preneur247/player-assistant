# Spec Delta

## ADDED Requirements

### Requirement: Activation as on regular sites
The content script SHALL use the same activation as regular sites (see `video-activation`) on every Netflix page: a `<video>` turns on when it starts playing, muted or not, or when the user clicks inside it, and turns off after a click outside any video or once it is removed or hidden. The page script SHALL NOT wrap `history` functions.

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

## MODIFIED Requirements

### Requirement: Netflix shortcut gating
The content script SHALL handle `keydown` only while a video is active (see Activation as on regular sites). It SHALL listen in the bubble phase, never stop propagation, and ignore keys held with Ctrl/Alt/Shift/Meta. The page script SHALL run a command only while a player session whose id starts with `watch` exists, and SHALL swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant does not handle those keys on Netflix nor stop propagation

#### Scenario: Key on the browse page
- **WHEN** a trailer on `/browse` is active and the user presses `d`
- **THEN** the page script runs no command, since no episode is being watched

## REMOVED Requirements

### Requirement: Automatic activation on watch pages
**Reason**: Netflix now uses the same activation as regular sites, on every Netflix page; see Activation as on regular sites.
**Migration**: None.
