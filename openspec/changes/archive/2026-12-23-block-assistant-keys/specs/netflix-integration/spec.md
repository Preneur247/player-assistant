# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: S skips intro before lowering volume
While Netflix's button to skip an intro, a recap or the like is present, `S` SHALL click it and SHALL NOT change the volume. Otherwise `S` SHALL lower the volume. Netflix SHALL NOT receive the key in either case. The button is an element whose `data-uia` starts with `player-skip-`, or with class `watch-video--skip-content-button`.

#### Scenario: Skip intro button visible
- **WHEN** the skip-intro button is on screen and the user presses `s`
- **THEN** the button is clicked, which skips the intro, and the volume is unchanged

#### Scenario: No skip intro button
- **WHEN** no skip-intro button is on screen and the user presses `s`
- **THEN** the volume is lowered and Netflix does not receive the key
