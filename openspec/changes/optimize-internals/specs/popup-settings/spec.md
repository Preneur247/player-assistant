# Spec Delta

## MODIFIED Requirements

### Requirement: Status bars
On open, the popup SHALL request the current status from the active tab (directly from the content script on regular sites; relayed asynchronously through the Netflix content script on `www.netflix.com`) and render three progress bars: time as a percentage of duration, speed as a percentage of 16x, and volume as a percentage of the maximum volume. Hovering a bar SHALL show its label: time as `HH:MM:SS`, speed as e.g. `1.25x`, volume as e.g. `60%`.

#### Scenario: Hover the speed bar
- **WHEN** the video plays at 1.5x and the user hovers the Speed bar
- **THEN** the label `1.5x` is shown

#### Scenario: Hover the volume bar
- **WHEN** the video volume is 0.6 and the user hovers the Volume bar
- **THEN** the bar is 60% full and the label `60%` is shown

### Requirement: Offset defaults and persistence
Offsets SHALL be stored in `chrome.storage.local` as `time_offset` (seconds, default 5), `speed_offset` (default 0.25) and `volume_offset` (whole percent, default 10). The popup SHALL show them in editable buttons as stored.

#### Scenario: Fresh install
- **WHEN** the user opens the popup for the first time
- **THEN** the buttons show `5`, `0.25` and `10`

### Requirement: Offset validation
When the user presses `Enter` in an offset button, the popup SHALL parse the text as a number and accept it only if it has at most 5 characters and is greater than 0 and at most the maximum: time 99999, speed 16, volume 100 (percent). A volume offset SHALL also be a whole number. An invalid value SHALL be ignored with no feedback.

#### Scenario: Out-of-range speed offset
- **WHEN** the user types `20` in the Speed button and presses Enter
- **THEN** nothing is saved and the button does not flash

#### Scenario: Maximum is accepted
- **WHEN** the user types `16` in the Speed button and presses Enter
- **THEN** the button flashes yellow and `speed_offset` becomes 16

#### Scenario: Smallest volume step
- **WHEN** the user types `1` in the Volume button and presses Enter
- **THEN** the button flashes yellow and `volume_offset` becomes 1

#### Scenario: Fractional volume offset
- **WHEN** the user types `2.5` in the Volume button and presses Enter
- **THEN** nothing is saved and the button does not flash

### Requirement: Applying a new offset
A valid offset SHALL be saved to storage as entered, broadcast as `change offset` to every open tab so active content scripts use it immediately, and confirmed by flashing the button yellow for 500 ms.

#### Scenario: Valid time offset
- **WHEN** the user types `10` in the Time button and presses Enter
- **THEN** the button flashes yellow, `time_offset` becomes 10, and `d`/`a` now seek 10 seconds in every active tab

#### Scenario: Volume entered as percent
- **WHEN** the user types `5` in the Volume button and presses Enter
- **THEN** `volume_offset` is saved as 5

## ADDED Requirements

### Requirement: Resetting an old stored volume offset on update
When the extension is updated, a stored `volume_offset` below 1 SHALL be treated as a fraction saved by an older version and removed, so the default volume offset applies. Values of 1 or more SHALL be left unchanged.

#### Scenario: Update from an older version
- **WHEN** the stored `volume_offset` is 0.05 and the extension is updated
- **THEN** `volume_offset` is removed and the popup shows the default `10`

#### Scenario: Value already in percent
- **WHEN** the stored `volume_offset` is 20 and the extension is updated
- **THEN** `volume_offset` stays 20
