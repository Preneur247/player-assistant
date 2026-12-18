## ADDED Requirements

### Requirement: When a video starts playing
The "When a video starts playing" setting SHALL be stored in `chrome.storage.local` as `auto_activation`: `off`, `any` (Any Video, the default) or `sound` (With Sound). With `off`, a video that starts playing SHALL NOT turn on; with `sound`, only a video that is not muted and whose volume is above 0 SHALL. A video left off this way SHALL turn on once it meets the setting while still playing. Every tab SHALL follow a change at once. Clicking a video SHALL turn it on with every option.

#### Scenario: Any Video
- **WHEN** nothing is stored and a video starts playing muted
- **THEN** it turns on

#### Scenario: Off
- **WHEN** the setting is Off and a video starts playing with sound
- **THEN** it stays off, and clicking it turns it on

#### Scenario: With Sound
- **WHEN** the setting is With Sound and a video starts playing muted or at volume 0
- **THEN** it stays off, and a video that starts playing with sound turns on

#### Scenario: Sound turned on while playing
- **WHEN** the setting is With Sound and the user unmutes a video playing muted
- **THEN** it turns on

#### Scenario: Changed while the page is open
- **WHEN** the setting is Off, a video is playing, and the user chooses Any Video in the popup
- **THEN** the playing video turns on
