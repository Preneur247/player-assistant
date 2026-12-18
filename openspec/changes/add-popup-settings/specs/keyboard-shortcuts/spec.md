## ADDED Requirements

### Requirement: Shortcut steps follow storage
The content script SHALL read the time, speed and volume shortcut steps from `chrome.storage.local` when it starts and again whenever that storage changes, using the default for any step that is not stored (5 s, 0.25, 10%).

#### Scenario: Step saved in the popup
- **WHEN** the user saves a speed step of 0.5 while a video tab is open
- **THEN** `e` on that tab raises `playbackRate` by 0.5 without reloading the page

#### Scenario: Stored step removed
- **WHEN** a stored `volume_step` is removed
- **THEN** `w`/`s` change the volume by the default 10%

## REMOVED Requirements

### Requirement: Offsets follow storage
**Reason**: The offsets are now called shortcut steps and stored under new keys; see Shortcut steps follow storage.
**Migration**: Stored values move to the new keys on update; see the `popup-settings` requirement Moving stored steps on update.
