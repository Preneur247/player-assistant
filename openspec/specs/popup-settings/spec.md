# popup-settings Specification

## Purpose
Toolbar popup, opened on every tab: a header, the Status, Settings and Support tabs and a footer with the version; the status the content scripts answer it with; and the settings, kept in `chrome.storage.sync`. Implemented by `extension/src/popup/` (`popup.html`, `popup.css`, `popup.ts`), `extension/src/shared/settings.ts` (the settings), `extension/src/content/status.ts` (the status) and `extension/src/background/background.ts` (moving the settings of older versions).

## Requirements

### Requirement: Popup only on activated tabs
The popup SHALL be available only on tabs where Player Assistant has been activated (see `video-activation` and `netflix-integration`).

#### Scenario: Clicking the icon on an inactive tab
- **WHEN** Player Assistant is not active in the current tab and the user clicks the toolbar icon
- **THEN** no popup opens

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

### Requirement: Offset defaults and persistence
Offsets SHALL be stored in `chrome.storage.local` as `time_offset` (seconds, default 5), `speed_offset` (default 0.25) and `volume_offset` (whole percent, default 10). The popup SHALL show them in editable buttons as stored.

#### Scenario: Fresh install
- **WHEN** the user opens the popup for the first time
- **THEN** the buttons show `5`, `0.25` and `10`

### Requirement: Offset validation
When the user presses `Enter` in an offset button, the popup SHALL parse the text as a number. Text that is not a number, has more than 5 characters, or is not greater than 0 SHALL be rejected. A volume offset SHALL be rounded to a whole percent before this check. A number above the maximum (time 99999, speed 16, volume 100) SHALL be clamped to the maximum and accepted.

#### Scenario: Out-of-range speed offset
- **WHEN** the user types `17` in the Speed button and presses Enter
- **THEN** the button shows `16`, flashes yellow and `speed_offset` becomes 16

#### Scenario: Maximum is accepted
- **WHEN** the user types `16` in the Speed button and presses Enter
- **THEN** the button flashes yellow and `speed_offset` becomes 16

#### Scenario: Smallest volume step
- **WHEN** the user types `1` in the Volume button and presses Enter
- **THEN** the button flashes yellow and `volume_offset` becomes 1

#### Scenario: Fractional volume offset
- **WHEN** the user types `2.5` in the Volume button and presses Enter
- **THEN** the button shows `3`, flashes yellow and `volume_offset` becomes 3

#### Scenario: Not a number
- **WHEN** the stored speed offset is 0.25 and the user types `abc` in the Speed button and presses Enter
- **THEN** the button shows `0.25` again, flashes yellow and nothing is saved

#### Scenario: Too long
- **WHEN** the stored time offset is 5 and the user types `123456` in the Time button and presses Enter
- **THEN** the button shows `5` again, flashes yellow and nothing is saved

#### Scenario: Zero
- **WHEN** the stored volume offset is 10 and the user types `0` in the Volume button and presses Enter
- **THEN** the button shows `10` again, flashes yellow and nothing is saved

### Requirement: Applying a new offset
An accepted offset SHALL be shown in the button and saved to storage; the popup SHALL NOT send it to tabs, because content scripts read offsets from storage changes. Rejected input SHALL put the stored offset back in the button without saving. In both cases the button SHALL flash yellow for 500 ms.

#### Scenario: Valid time offset
- **WHEN** the user types `10` in the Time button and presses Enter
- **THEN** the button flashes yellow, `time_offset` becomes 10, and `d`/`a` now seek 10 seconds in every active tab

#### Scenario: Volume entered as percent
- **WHEN** the user types `5` in the Volume button and presses Enter
- **THEN** `volume_offset` is saved as 5

### Requirement: Resetting an old stored volume offset on update
When the extension is updated, a stored `volume_offset` below 1 SHALL be treated as a fraction saved by an older version and removed, so the default volume offset applies. Values of 1 or more SHALL be left unchanged.

#### Scenario: Update from an older version
- **WHEN** the stored `volume_offset` is 0.05 and the extension is updated
- **THEN** `volume_offset` is removed and the popup shows the default `10`

#### Scenario: Value already in percent
- **WHEN** the stored `volume_offset` is 20 and the extension is updated
- **THEN** `volume_offset` stays 20
