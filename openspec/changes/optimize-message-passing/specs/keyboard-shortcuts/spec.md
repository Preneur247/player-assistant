# Spec Delta

## ADDED Requirements

### Requirement: Offsets follow storage
The content script SHALL read the time, speed and volume offsets from `chrome.storage.local` when it starts and again whenever that storage changes, using the default for any offset that is not stored (5 s, 0.25, 10%).

#### Scenario: Offset saved in the popup
- **WHEN** the user saves a speed offset of 0.5 while a video tab is open
- **THEN** `e` on that tab raises `playbackRate` by 0.5 without reloading the page

#### Scenario: Stored offset removed
- **WHEN** a stored `volume_offset` is removed
- **THEN** `w`/`s` change the volume by the default 10%
