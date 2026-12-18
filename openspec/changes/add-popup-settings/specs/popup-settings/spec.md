## ADDED Requirements

### Requirement: Settings layout
The Settings tab SHALL show three sections: "Shortcut steps", "Turn on" and "Turn off". "Shortcut steps" SHALL have Seek, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and a "Reset to defaults" button.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, the menu showing Any Video, and "When it scrolls out of view" off

### Requirement: Turn on and Turn off controls
"Turn on" SHALL have "Click a video", a switch that is on and cannot be changed, and "When a video starts playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off" SHALL have "Click outside the video", a switch that is on and cannot be changed, and "When it scrolls out of view", a switch that turns on and off when clicked.

#### Scenario: Switches
- **WHEN** the user clicks "Click a video", "Click outside the video" and "When it scrolls out of view"
- **THEN** the first two stay on, and "When it scrolls out of view" turns on

### Requirement: Shortcut step fields
The shortcut step fields SHALL show the stored offsets, or the defaults for those not stored. The popup SHALL save a field's value when the user presses Enter in it or leaves it, with the checks of Shortcut step checks, and then show the saved value; input that fails the checks SHALL put the current value back and save nothing. Content scripts SHALL pick up a saved offset from the storage change, and the Guide's amounts SHALL show it.

#### Scenario: Typed shortcut step
- **WHEN** the user types `12` in the Seek field and presses Enter
- **THEN** `time_offset` becomes 12, and D seeks 12 seconds in every tab with a video turned on

#### Scenario: Leaving the field
- **WHEN** the user types `0.5` in the Speed field and moves to another control
- **THEN** `speed_offset` becomes 0.5

### Requirement: Shortcut step checks
A shortcut step SHALL be read as a number. A volume step SHALL be rounded to a whole percent. A number whose text is longer than 5 characters, or that is not above 0, SHALL be rejected; a number above the maximum (time 99999, speed 16, volume 100) SHALL be saved as the maximum.

#### Scenario: Above the maximum
- **WHEN** the user enters `17` for Speed
- **THEN** the field shows `16` and `speed_offset` becomes 16

#### Scenario: Fractional volume
- **WHEN** the user enters `5.5` for Volume
- **THEN** the field shows `6` and `volume_offset` becomes 6

#### Scenario: Unusable input
- **WHEN** the stored time step is 7 and the user enters `0`, `-1`, `abc`, nothing, or `123456` for Seek
- **THEN** the field shows `7` again and nothing is saved

### Requirement: Shortcut step buttons
The − and + buttons SHALL lower and raise a shortcut step by 5 seconds, 0.25x or 5%, and save it with the checks of Shortcut step checks; a step that would reach 0 SHALL save nothing.

#### Scenario: Plus and minus
- **WHEN** the shortcut steps are the defaults and the user clicks + for Seek, + for Speed and − for Volume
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
- **THEN** the menu closes, the button shows With Sound, and `auto_activation` becomes `sound`

#### Scenario: Marked for screen readers
- **WHEN** the user opens the menu
- **THEN** the button is marked as opening a menu, and as expanded until the menu closes

#### Scenario: Escape
- **WHEN** the user opens the menu and presses Escape
- **THEN** the menu closes and the button still shows Any Video
