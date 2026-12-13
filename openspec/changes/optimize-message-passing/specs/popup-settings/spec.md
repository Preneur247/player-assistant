# Spec Delta

## MODIFIED Requirements

### Requirement: Status bars
On open, the popup SHALL send one status request to the active tab, whatever the site, and render the reply as three progress bars: time as a percentage of duration, speed as a percentage of 16x, and volume as a percentage of the maximum volume. Only a frame with an activated video SHALL answer. Hovering a bar SHALL show its label: time as `HH:MM:SS`, speed as e.g. `1.25x`, volume as e.g. `60%`.

#### Scenario: Hover the speed bar
- **WHEN** the video plays at 1.5x and the user hovers the Speed bar
- **THEN** the label `1.5x` is shown

#### Scenario: Hover the volume bar
- **WHEN** the video volume is 0.6 and the user hovers the Volume bar
- **THEN** the bar is 60% full and the label `60%` is shown

#### Scenario: Netflix without www
- **WHEN** the user opens the popup on `https://netflix.com/watch/...`
- **THEN** the bars show the Netflix player's status

#### Scenario: Frame without an activated video
- **WHEN** the active tab has an iframe in which no video was clicked
- **THEN** that frame does not answer the status request

### Requirement: Applying a new offset
An accepted offset SHALL be shown in the button and saved to storage; the popup SHALL NOT send it to tabs, because content scripts read offsets from storage changes. Rejected input SHALL put the stored offset back in the button without saving. In both cases the button SHALL flash yellow for 500 ms.

#### Scenario: Valid time offset
- **WHEN** the user types `10` in the Time button and presses Enter
- **THEN** the button flashes yellow, `time_offset` becomes 10, and `d`/`a` now seek 10 seconds in every active tab

#### Scenario: Volume entered as percent
- **WHEN** the user types `5` in the Volume button and presses Enter
- **THEN** `volume_offset` is saved as 5
