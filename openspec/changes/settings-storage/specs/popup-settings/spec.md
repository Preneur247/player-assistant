## MODIFIED Requirements

### Requirement: Shortcut step storage
The shortcut steps SHALL be stored in `shortcut.steps` of the settings as `time` (seconds, default 5), `speed` (default 0.25) and `volume` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored
- **THEN** the shortcuts step by 5 seconds, 0.25x and 10%

### Requirement: Setting groups
All settings SHALL be stored in `chrome.storage.sync` together, under the one key `settings`, in three groups:

- `shortcut`: `steps` (Shortcut steps), with `time`, `speed` and `volume`.
- `activation`: `turn_on_when` (Turn on when), with `click_video` and `video_playing`; `turn_off_when` (Turn off when), with `click_outside_video` and `video_out_of_view`; and `excluded_sites` (Excluded sites), their names in the order they were added.
- `display`: `theme` (Theme).

Saving a setting SHALL save all of them. A setting that is not stored, such as one a newer version adds, SHALL have its default. A change made before the popup has read the stored settings SHALL NOT be saved, since it would replace them with the defaults.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `settings` is stored with a time step of 12 and the default of every other setting, and no other key is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `activation.turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is off, its default

#### Scenario: Site excluded
- **WHEN** nothing is stored and the user excludes video.test
- **THEN** `activation.excluded_sites` is stored holding `video.test`

#### Scenario: Changed before the settings are read
- **WHEN** a time step of 8 is stored, and the user turns on "Video out of view" before the popup has read the settings
- **THEN** the switch is off again, and the time step is still 8

### Requirement: Clicking a video always turns it on
`activation.turn_on_when` SHALL hold `click_video`, for "You click a video", which is always true. The popup SHALL NOT let the user change it.

#### Scenario: Another setting of its group saved
- **WHEN** nothing is stored and the user chooses With Sound for "Video playing"
- **THEN** `activation.turn_on_when` is stored with `click_video` true and `video_playing` `sound`, and "You click a video" stays on and cannot be changed

### Requirement: Moving the settings of older versions
When the extension is updated or installed, every setting an older version stored SHALL move to its place in `settings` in `chrome.storage.sync`, and its old key SHALL be removed. Versions 2.0.1 and 2.0.2 stored them in `chrome.storage.sync` in the groups `steps`, `turn_on_when` and `turn_off_when`. Version 2.0.0 stored each under a key of its own there: `time_step`, `speed_step`, `volume_step`, `auto_activation`, `off_click_outside` and `off_out_of_view`. Versions before it stored the steps in `chrome.storage.local`, as `time_offset`, `speed_offset` and `volume_offset`.

#### Scenario: Update from 2.0.2
- **WHEN** sync storage has `steps` with a `time` of 15 and `turn_on_when` with a `video_playing` of `off`, and the extension is updated
- **THEN** `settings` has a time step of 15 and "Video playing" off, and the old keys are gone

#### Scenario: Update from 2.0.0
- **WHEN** sync storage has `time_step` 8 and `off_out_of_view` true, and the extension is updated
- **THEN** `settings` has a time step of 8 and "Video out of view" on, and the old keys are gone

#### Scenario: Update from before 2.0.0
- **WHEN** the local `time_offset` is 8 and `volume_offset` is 20, and the extension is updated
- **THEN** `settings` in sync storage has a time step of 8 and a volume step of 20, and local storage is empty

#### Scenario: New computer
- **WHEN** the extension is installed on a new computer, to which Chrome has synced a `time_step` of 8 from one with 2.0.0
- **THEN** `settings` has a time step of 8, and `time_step` is gone

### Requirement: Which older setting is kept
A setting `settings` already holds, as saved on another computer, SHALL be kept; otherwise the one stored by the latest version SHALL be. A `volume_offset` below 1 SHALL be treated as a fraction saved by an even older version and dropped, so the default applies.

#### Scenario: Old volume fraction
- **WHEN** the local `volume_offset` is 0.05 and the extension is updated
- **THEN** no volume step is stored, and the volume steps by the default 10%

#### Scenario: Setting already in its group
- **WHEN** `settings` in sync storage has a time step of 15, an old `steps` has a `time` of 8, and the extension is updated
- **THEN** the time step stays 15

### Requirement: Theme
Settings SHALL have "Theme", a menu button like that of "Video playing", showing the chosen option among Light and Dark, Light by default. Choosing one SHALL give the whole popup that look at once and save it as `display.theme`. The popup SHALL open in the look it last had, without showing the other one first. The header SHALL be red in both looks.

#### Scenario: Nothing chosen
- **WHEN** nothing is stored and the system is dark
- **THEN** the popup is light, with Light chosen

#### Scenario: Choosing a look
- **WHEN** nothing is stored and the user chooses Dark
- **THEN** the popup turns dark at once, `display.theme` is stored as `dark`, and the popup is dark when opened again

#### Scenario: Not stored
- **WHEN** Chrome refuses to store the chosen theme
- **THEN** the popup has the stored theme again
