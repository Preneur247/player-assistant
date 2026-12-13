# Spec Delta

## MODIFIED Requirements

### Requirement: Applying a new offset
An accepted offset SHALL be shown in the button and saved to storage; the popup SHALL NOT send it to tabs, because content scripts read offsets from storage changes. Rejected input SHALL put the stored offset back in the button without saving. In both cases the button SHALL flash yellow for 500 ms.

#### Scenario: Valid time offset
- **WHEN** the user types `10` in the Time button and presses Enter
- **THEN** the button flashes yellow, `time_offset` becomes 10, and `d`/`a` now seek 10 seconds in every active tab

#### Scenario: Volume entered as percent
- **WHEN** the user types `5` in the Volume button and presses Enter
- **THEN** `volume_offset` is saved as 5
