# Spec Delta

## ADDED Requirements

### Requirement: Popup on every tab
Clicking the toolbar icon SHALL open the popup on every tab, whether or not Player Assistant is on there.

#### Scenario: Tab where Player Assistant is off
- **WHEN** no video is on in the current tab and the user clicks the toolbar icon
- **THEN** the popup opens

#### Scenario: Tab where Player Assistant is on
- **WHEN** a video is on in the current tab and the user clicks the toolbar icon
- **THEN** the popup opens

### Requirement: Popup layout
The popup SHALL show, from top to bottom: a header with the extension's logo and the name "Player Assistant"; a row of three tabs of equal width, labeled Status, Settings and Support; the main area of the selected tab; and a footer with the version, as `v` followed by the manifest version, on the left and a `?` button on the right.

#### Scenario: Popup opened
- **WHEN** the user opens the popup of version 2.0.0
- **THEN** it shows the header with the logo and "Player Assistant", the Status, Settings and Support tabs, and a footer with `v2.0.0` on the left and a `?` button on the right

### Requirement: Tab selection
Exactly one tab SHALL be selected at a time, and only the selected tab's main area SHALL be shown. Status SHALL be selected when the popup opens. Clicking a tab SHALL select it.

#### Scenario: Popup opens on Status
- **WHEN** the user opens the popup
- **THEN** the Status tab is selected and its main area is shown

#### Scenario: Clicking another tab
- **WHEN** the popup shows Status and the user clicks Settings
- **THEN** Settings is selected and its main area is shown, and Status is no longer selected and its main area is hidden

### Requirement: Status answer
A content script SHALL answer a status request (`ask`) sent to its tab with its controlled video's current time, duration, speed, maximum speed, volume and maximum volume. Only a frame with a controlled video SHALL answer.

#### Scenario: Frame with the controlled video
- **WHEN** a status request is sent to a tab whose controlled video is in an iframe, at 12 seconds of 60
- **THEN** that frame answers with a time of 12 and a duration of 60

#### Scenario: Frame without a controlled video
- **WHEN** the active tab has an iframe in which no video is on
- **THEN** that frame does not answer the status request

#### Scenario: Netflix without www
- **WHEN** a status request is sent to a tab on `https://netflix.com/watch/...` whose video is on
- **THEN** the Netflix content script answers with that video's status

## MODIFIED Requirements

### Requirement: Offset defaults and persistence
Offsets SHALL be stored in `chrome.storage.local` as `time_offset` (seconds, default 5), `speed_offset` (default 0.25) and `volume_offset` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored and the user presses `d`, `e` and `w` on a controlled video at 00:10, 1x and 50%
- **THEN** the video is at 00:15, 1.25x and 60%

## REMOVED Requirements

### Requirement: Popup only on activated tabs
**Reason**: The popup now opens on every tab; see Popup on every tab.
**Migration**: None. The toolbar icon still shows whether Player Assistant is on.

### Requirement: Status bars
**Reason**: Removed until the Status tab is redesigned in phase 3 of the popup redesign. The content scripts' side is kept; see Status answer.
**Migration**: None. The popup shows no status until phase 3.

### Requirement: Offset validation
**Reason**: The offset buttons are removed until the Settings tab is redesigned in phase 4 of the popup redesign.
**Migration**: Offsets already stored are kept and still used by the shortcuts; they cannot be changed from the popup until phase 4.

### Requirement: Applying a new offset
**Reason**: The offset buttons are removed until the Settings tab is redesigned in phase 4 of the popup redesign.
**Migration**: The content scripts still follow changes to the stored offsets; see the `keyboard-shortcuts` requirement Offsets follow storage.
