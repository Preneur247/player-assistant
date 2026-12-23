# Spec Delta

## MODIFIED Requirements

### Requirement: Turn on and Turn off controls
"Turn on when" SHALL have "You click a video", a switch that is on and cannot be changed, and "Video playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off when" SHALL have "You click outside the video" and "Video out of view", switches that turn on and off when clicked and show the stored setting.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "You click a video", "You click outside the video" and "Video out of view"
- **THEN** "You click a video" stays on, "You click outside the video" and "Video out of view" are saved as on

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line per Settings section in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video" and "Turn off when: You click outside the video: off · Video out of view: off".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound" and "Turn off when: You click outside the video: off · Video out of view: off"

### Requirement: Setting groups
The settings SHALL be stored in `chrome.storage.sync` in one group for each section of the Settings tab: `steps` (Shortcut steps), `turn_on_when` (Turn on when) and `turn_off_when` (Turn off when). Saving a setting SHALL save its whole group and leave the other groups as they are. A setting its stored group lacks, such as one a newer version adds, SHALL have its default.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `steps` is stored with a time step of 12 and the default speed and volume steps, and no other group is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is off, its default
