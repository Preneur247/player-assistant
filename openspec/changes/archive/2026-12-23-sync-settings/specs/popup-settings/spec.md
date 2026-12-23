# Spec Delta

## MODIFIED Requirements

### Requirement: Shortcut step storage
The shortcut steps SHALL be stored in `chrome.storage.sync` as `time_step` (seconds, default 5), `speed_step` (default 0.25) and `volume_step` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored
- **THEN** the shortcuts step by 5 seconds, 0.25x and 10%

### Requirement: Moving stored steps on update
When the extension is updated, every setting an older version stored in `chrome.storage.local` SHALL move to `chrome.storage.sync` and be removed from `chrome.storage.local`. A value stored as `time_offset`, `speed_offset` or `volume_offset` SHALL move to `time_step`, `speed_step` or `volume_step`; a `volume_offset` below 1 SHALL be treated as a fraction saved by an even older version and dropped, so the default applies. A setting `chrome.storage.sync` already holds, as saved on another computer, SHALL be kept.

#### Scenario: Update from an older version
- **WHEN** the local `time_offset` is 8 and `volume_offset` is 20, and the extension is updated
- **THEN** sync storage has `time_step` 8 and `volume_step` 20, and local storage is empty

#### Scenario: Old volume fraction
- **WHEN** the local `volume_offset` is 0.05 and the extension is updated
- **THEN** no `volume_step` is stored, and the volume steps by the default 10%

#### Scenario: Setting already synced
- **WHEN** sync storage has `time_step` 15, the local `time_offset` is 8, and the extension is updated
- **THEN** `time_step` stays 15
