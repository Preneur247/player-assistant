# popup-settings Specification

## Purpose
Toolbar popup that shows the active video's time, speed and volume, and lets the user change the seek, speed and volume offsets used by the shortcuts. Implemented by `extension/src/popup/` (`popup.html`, `popup.css`, `popup.js`), with storage in `chrome.storage.local`.

## Requirements

### Requirement: Popup only on activated tabs
The popup SHALL be available only on tabs where Player Assistant has been activated (see `video-activation` and `netflix-integration`).

#### Scenario: Clicking the icon on an inactive tab
- **WHEN** Player Assistant is not active in the current tab and the user clicks the toolbar icon
- **THEN** no popup opens

### Requirement: Status bars
On open, the popup SHALL request the current status from the active tab (directly from the content script on regular sites; relayed asynchronously through the Netflix content script on `www.netflix.com`) and render three progress bars: time as a percentage of duration, speed as a percentage of 16x, and volume as a percentage of 1.0. Hovering a bar SHALL show its label: time as `HH:MM:SS`, speed as e.g. `1.25x`, volume as e.g. `60%`.

#### Scenario: Hover the speed bar
- **WHEN** the video plays at 1.5x and the user hovers the Speed bar
- **THEN** the label `1.5x` is shown

### Requirement: Offset defaults and persistence
Offsets SHALL be stored in `chrome.storage.local` as `time_offset` (seconds, default 5), `speed_offset` (default 0.25) and `volume_offset` (fraction, default 0.10). The popup SHALL show them in editable buttons, with volume shown as a percentage (default `10`).

#### Scenario: Fresh install
- **WHEN** the user opens the popup for the first time
- **THEN** the buttons show `5`, `0.25` and `10`

### Requirement: Offset validation
When the user presses `Enter` in an offset button, the popup SHALL parse the text as a number and accept it only if it has at most 5 characters and is within range: time `0 < v < 99999`, speed `0 < v < 16`, volume `1 < v < 100` (percent). An invalid value SHALL be ignored with no feedback.

#### Scenario: Out-of-range speed offset
- **WHEN** the user types `20` in the Speed button and presses Enter
- **THEN** nothing is saved and the button does not flash

### Requirement: Applying a new offset
A valid offset SHALL be saved to storage (volume divided by 100), broadcast as `change offset` to every open tab so active content scripts use it immediately, and confirmed by flashing the button yellow for 500 ms.

#### Scenario: Valid time offset
- **WHEN** the user types `10` in the Time button and presses Enter
- **THEN** the button flashes yellow, `time_offset` becomes 10, and `d`/`a` now seek 10 seconds in every active tab

#### Scenario: Volume entered as percent
- **WHEN** the user types `5` in the Volume button and presses Enter
- **THEN** `volume_offset` is saved as 0.05
