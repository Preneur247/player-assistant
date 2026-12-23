# Spec Delta

## ADDED Requirements

### Requirement: Setting groups
The settings SHALL be stored in `chrome.storage.sync` in one group for each section of the Settings tab: `steps` (Shortcut steps), `turn_on_when` (Turn on when) and `turn_off_when` (Turn off when). Saving a setting SHALL save its whole group and leave the other groups as they are. A setting its stored group lacks, such as one a newer version adds, SHALL have its default.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `steps` is stored with a time step of 12 and the default speed and volume steps, and no other group is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is on, its default

### Requirement: Clicking a video always turns it on
The `turn_on_when` group SHALL hold `click_video`, for "You click a video", which is always true. The popup SHALL NOT let the user change it.

#### Scenario: Another setting of its group saved
- **WHEN** nothing is stored and the user chooses With Sound for "Video playing"
- **THEN** `turn_on_when` is stored with `click_video` true and `video_playing` `sound`, and "You click a video" stays on and cannot be changed

### Requirement: Moving the settings of older versions
When the extension is updated or installed, every setting an older version stored SHALL move to its group in `chrome.storage.sync`, and its old key SHALL be removed. Version 2.0.0 stored each setting under a key of its own in `chrome.storage.sync`: `time_step`, `speed_step`, `volume_step`, `auto_activation`, `off_click_outside` and `off_out_of_view`. Versions before it stored the steps in `chrome.storage.local`, as `time_offset`, `speed_offset` and `volume_offset`.

#### Scenario: Update from 2.0.0
- **WHEN** sync storage has `time_step` 8 and `off_out_of_view` true, and the extension is updated
- **THEN** `steps` has a `time` of 8, `turn_off_when` has `video_out_of_view` true, and the old keys are gone

#### Scenario: Update from before 2.0.0
- **WHEN** the local `time_offset` is 8 and `volume_offset` is 20, and the extension is updated
- **THEN** `steps` in sync storage has a `time` of 8 and a `volume` of 20, and local storage is empty

#### Scenario: New computer
- **WHEN** the extension is installed on a new computer, to which Chrome has synced a `time_step` of 8 from one with 2.0.0
- **THEN** `steps` has a `time` of 8, and `time_step` is gone

### Requirement: Which older setting is kept
A setting its group already holds, as saved on another computer, SHALL be kept, and one stored by 2.0.0 SHALL be preferred to one stored before it. A `volume_offset` below 1 SHALL be treated as a fraction saved by an even older version and dropped, so the default applies.

#### Scenario: Old volume fraction
- **WHEN** the local `volume_offset` is 0.05 and the extension is updated
- **THEN** no volume step is stored, and the volume steps by the default 10%

#### Scenario: Setting already in its group
- **WHEN** `steps` in sync storage has a `time` of 15, an old `time_step` is 8, and the extension is updated
- **THEN** the time step stays 15

## MODIFIED Requirements

### Requirement: Settings layout
The Settings tab SHALL show three sections: "Shortcut steps", "Turn on when" and "Turn off when". "Shortcut steps" SHALL have Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and a "Reset to defaults" button.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, the menu showing Any Video, and "Video out of view" off

### Requirement: Turn on and Turn off controls
"Turn on when" SHALL have "You click a video", a switch that is on and cannot be changed, and "Video playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off when" SHALL have "You click outside the video" and "Video out of view", switches that turn on and off when clicked and show the stored setting.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "You click a video", "You click outside the video" and "Video out of view"
- **THEN** "You click a video" stays on, "You click outside the video" is saved as off and "Video out of view" as on

### Requirement: Settings menu
Clicking the menu button of "Video playing" SHALL open a menu of Off, Any Video and With Sound, with a check mark on the chosen one. The button SHALL show the stored option. Choosing an option SHALL save it, close the menu and show it on the button; Escape, a click outside the menu or moving the focus out of it SHALL close it without a change. Choosing an option or Escape SHALL return focus to the menu button.

#### Scenario: Choosing With Sound
- **WHEN** the user opens the menu and clicks With Sound
- **THEN** the menu closes, the button shows With Sound, and With Sound is saved

#### Scenario: Marked for screen readers
- **WHEN** the user opens the menu
- **THEN** the button is marked as opening a menu, and as expanded until the menu closes

#### Scenario: Escape
- **WHEN** the user opens the menu and presses Escape
- **THEN** the menu closes and the button still shows Any Video

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line per Settings section in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video" and "Turn off when: You click outside the video: on · Video out of view: off".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound" and "Turn off when: You click outside the video: on · Video out of view: off"

### Requirement: Shortcut step storage
The shortcut steps SHALL be stored in the `steps` group as `time` (seconds, default 5), `speed` (default 0.25) and `volume` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored
- **THEN** the shortcuts step by 5 seconds, 0.25x and 10%

## REMOVED Requirements

### Requirement: Moving stored steps on update
**Reason**: Every setting moves now, not only the steps, to its group and also on install.
**Migration**: See Moving the settings of older versions, and Which older setting is kept.
