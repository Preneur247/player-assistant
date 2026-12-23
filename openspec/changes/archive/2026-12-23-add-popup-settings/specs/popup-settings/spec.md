## ADDED Requirements

### Requirement: Settings layout
The Settings tab SHALL show three sections: "Shortcut steps", "Turn on" and "Turn off". "Shortcut steps" SHALL have Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and a "Reset to defaults" button.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, the menu showing Any Video, and "When it scrolls out of view" off

### Requirement: Turn on and Turn off controls
"Turn on" SHALL have "Click a video", a switch that is on and cannot be changed, and "When a video starts playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off" SHALL have "Click outside the video" and "When it scrolls out of view", switches that turn on and off when clicked and show the stored setting.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "Click a video", "Click outside the video" and "When it scrolls out of view"
- **THEN** "Click a video" stays on, "Click outside the video" is saved as off and "When it scrolls out of view" as on

### Requirement: Shortcut step fields
The shortcut step fields SHALL show the stored shortcut steps, or the defaults for those not stored. The popup SHALL save a field's value when the user presses Enter in it or leaves it, with the checks of Shortcut step checks, and then show the saved value; input that fails the checks SHALL put the current value back and save nothing. Content scripts SHALL pick up a saved shortcut step from the storage change, and the Guide's amounts SHALL show it.

#### Scenario: Typed shortcut step
- **WHEN** the user types `12` in the Time field and presses Enter
- **THEN** the time step is saved as 12, and D seeks 12 seconds in every tab with a video turned on

#### Scenario: Leaving the field
- **WHEN** the user types `0.5` in the Speed field and moves to another control
- **THEN** the speed step is saved as 0.5

### Requirement: Shortcut step checks
A shortcut step SHALL be read as a number. A volume step SHALL be rounded to a whole percent. A number whose text is longer than 5 characters, or that is not above 0, SHALL be rejected; a number above the maximum (time 99999, speed 16, volume 100) SHALL be saved as the maximum.

#### Scenario: Above the maximum
- **WHEN** the user enters `17` for Speed
- **THEN** the field shows `16` and the speed step is saved as 16

#### Scenario: Fractional volume
- **WHEN** the user enters `5.5` for Volume
- **THEN** the field shows `6` and the volume step is saved as 6

#### Scenario: Unusable input
- **WHEN** the stored time step is 7 and the user enters `0`, `-1`, `abc`, nothing, or `123456` for Time
- **THEN** the field shows `7` again and nothing is saved

### Requirement: Shortcut step buttons
The − and + buttons SHALL lower and raise a shortcut step by 5 seconds, 0.25x or 5%, and save it with the checks of Shortcut step checks; a step that would reach 0 SHALL save nothing.

#### Scenario: Plus and minus
- **WHEN** the shortcut steps are the defaults and the user clicks + for Time, + for Speed and − for Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Smallest step
- **WHEN** the Volume step is 5 and the user clicks −
- **THEN** it stays 5 and nothing is saved

### Requirement: Reset to defaults
"Reset to defaults" SHALL save the default shortcut steps, 5 seconds, 0.25x and 10%, and show them.

#### Scenario: Reset
- **WHEN** the stored shortcut steps are 12, 0.5 and 25 and the user clicks "Reset to defaults"
- **THEN** the fields show 5, 0.25 and 10, and those are stored

### Requirement: Settings menu
Clicking the menu button of "When a video starts playing" SHALL open a menu of Off, Any Video and With Sound, with a check mark on the chosen one. The button SHALL show the stored option. Choosing an option SHALL save it, close the menu and show it on the button; Escape, a click outside the menu or moving the focus out of it SHALL close it without a change. Choosing an option or Escape SHALL return focus to the menu button.

#### Scenario: Choosing With Sound
- **WHEN** the user opens the menu and clicks With Sound
- **THEN** the menu closes, the button shows With Sound, and With Sound is saved

#### Scenario: Marked for screen readers
- **WHEN** the user opens the menu
- **THEN** the button is marked as opening a menu, and as expanded until the menu closes

#### Scenario: Escape
- **WHEN** the user opens the menu and presses Escape
- **THEN** the menu closes and the button still shows Any Video

### Requirement: Shortcut step storage
The shortcut steps SHALL be stored in `chrome.storage.local` as `time_step` (seconds, default 5), `speed_step` (default 0.25) and `volume_step` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored
- **THEN** the shortcuts step by 5 seconds, 0.25x and 10%

### Requirement: Moving stored steps on update
When the extension is updated, a value an older version stored as `time_offset`, `speed_offset` or `volume_offset` SHALL be moved to `time_step`, `speed_step` or `volume_step`, and the old key removed. A stored `volume_offset` below 1 SHALL be treated as a fraction saved by an even older version and dropped, so the default applies.

#### Scenario: Update from an older version
- **WHEN** the stored `time_offset` is 8 and `volume_offset` is 20, and the extension is updated
- **THEN** `time_step` is 8, `volume_step` is 20, and the old keys are gone

#### Scenario: Old volume fraction
- **WHEN** the stored `volume_offset` is 0.05 and the extension is updated
- **THEN** it is removed, no `volume_step` is stored, and the volume steps by the default 10%

## RENAMED Requirements

- FROM: `### Requirement: Guide amounts follow the offsets`
- TO: `### Requirement: Guide amounts follow the shortcut steps`

## MODIFIED Requirements

### Requirement: Guide amounts follow the shortcut steps
The amounts the Guide gives for seeking, speed and volume SHALL be the stored shortcut steps, or the defaults for any step not stored.

#### Scenario: Defaults
- **WHEN** no step is stored and the user opens the Guide
- **THEN** it gives 5 seconds, 0.25x and 10%

#### Scenario: Stored amounts
- **WHEN** the stored steps are 10 seconds, 0.5 and 20% and the user opens the Guide
- **THEN** it gives 10 seconds, 0.5x and 20%

## REMOVED Requirements

### Requirement: Offset defaults and persistence
**Reason**: The offsets are now called shortcut steps and stored under new keys; see Shortcut step storage.
**Migration**: Stored values move to the new keys on update; see Moving stored steps on update.

### Requirement: Resetting an old stored volume offset on update
**Reason**: Folded into Moving stored steps on update, which drops the same old fraction while moving the keys.
**Migration**: None.
