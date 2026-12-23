# Spec Delta

## MODIFIED Requirements

### Requirement: Netflix shortcut gating
The content script SHALL handle `keydown` on `window` only while a video is active (see Activation as on regular sites). It SHALL listen in the capture phase, so that it sees a key before Netflix does, never stop propagation, and ignore keys held with Ctrl/Alt/Shift/Meta. The page script SHALL run a command only while a player session whose id starts with `watch` exists, and SHALL swallow errors thrown by the player API.

#### Scenario: Native Netflix shortcuts keep working
- **WHEN** the user presses a key that Netflix itself handles, such as `Space` or `F`
- **THEN** Netflix's native behavior runs, since Player Assistant does not handle those keys on Netflix nor stop propagation

#### Scenario: Netflix stops a key
- **WHEN** a video is active and Netflix's own handler stops the propagation of `d`
- **THEN** the shortcut still seeks forward

#### Scenario: Netflix skips the intro on S
- **WHEN** the skip-intro button is on screen, and Netflix removes it as it handles `s`
- **THEN** the volume is unchanged

#### Scenario: Key on the browse page
- **WHEN** a trailer on `/browse` is active and the user presses `d`
- **THEN** the page script runs no command, since no episode is being watched
