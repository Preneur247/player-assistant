# Spec Delta

## ADDED Requirements

### Requirement: Pages of the Settings tab
A row of "Activation" SHALL open its page in place of the tabs, with a "Back" button and its name as the title, keeping the header and the footer. Back SHALL show what was there before: the Settings tab, or, for a page opened from elsewhere, that place. In less height than the popup's own, a page SHALL scroll between the header and the footer.

#### Scenario: Opening and going back
- **WHEN** the user clicks "Turn off when" in Settings, then Back
- **THEN** the page "Turn off when" is shown, and then the Settings tab

#### Scenario: Opened from the site card
- **WHEN** the user opens "Excluded sites" from the site card on the Status tab, then clicks Back
- **THEN** the Status tab is shown

### Requirement: Values of the Activation rows
"Turn on when" SHALL give "You click a video", followed by "Any video plays" or "A video with sound plays" unless "Video playing" is Off. "Turn off when" SHALL give the names of the switches that are on, or "Never by itself". "Excluded sites" SHALL give their number, such as "1 site" or "3 sites", or "None". They SHALL follow each change at once.

#### Scenario: Changed on the page
- **WHEN** the user turns on "Video out of view" and goes back to Settings
- **THEN** "Turn off when" gives "Video out of view"

#### Scenario: Off and one site
- **WHEN** "Video playing" is Off and one site is excluded
- **THEN** "Turn on when" gives "You click a video" and "Excluded sites" gives "1 site"

## MODIFIED Requirements

### Requirement: Popup layout
The popup SHALL show, from top to bottom: a header with the extension's logo, the name "Player Assistant" and, on its right, the button of the current site; a row of three tabs of equal width, labeled Status, Settings and Support; the main area of the selected tab; and a footer with the version, as `v` followed by the manifest version, on the left and a `?` button on the right.

#### Scenario: Popup opened
- **WHEN** the user opens the popup of version 2.0.0
- **THEN** it shows the header with the logo, "Player Assistant" and the site button, the Status, Settings and Support tabs, and a footer with `v2.0.0` on the left and a `?` button on the right

### Requirement: Guide opens from the ? button
Clicking the `?` button SHALL show the Guide in place of the tabs and their main areas, or of the page of Settings that is shown, keeping the header and the footer, and clicking it again SHALL hide the Guide. The Guide SHALL have a "Back" button and the title "Guide"; clicking Back SHALL also hide it. Hiding the Guide SHALL show what was there before: the tabs, with the same tab selected, or the page. While the Guide is shown, the `?` button SHALL look pressed and be marked pressed (`aria-pressed`).

#### Scenario: Opening the Guide
- **WHEN** the user clicks `?`
- **THEN** the Guide with the title "Guide" is shown, the tabs are hidden, and `?` is pressed

#### Scenario: Back to the tab selected before
- **WHEN** the user selects Settings, clicks `?`, then clicks Back
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Closing the Guide with ?
- **WHEN** the user selects Settings, clicks `?`, then clicks `?` again
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Opened from a page of Settings
- **WHEN** the user opens "Turn off when", clicks `?`, then clicks Back
- **THEN** "Turn off when" is shown again

### Requirement: Settings layout
The Settings tab SHALL show two boxes, "Shortcut steps" and "Activation". "Shortcut steps" SHALL have Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and as its last row a "Reset to defaults" button. "Activation" SHALL have the rows "Turn on when", "Turn off when" and "Excluded sites", each with its current value below its name, which open a page each. All of it SHALL fit the popup without scrolling.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, and the values "You click a video · Any video plays", "Never by itself" and "None"

### Requirement: Turn on and Turn off controls
The "Turn on when" page SHALL have "You click a video", a switch that is on and cannot be changed, and "Video playing", a menu button showing the chosen option among Off, Any Video and With Sound. The "Turn off when" page SHALL have "You click outside the video" and "Video out of view", switches that turn on and off when clicked and show the stored setting. Each SHALL have a line below its name saying what it does.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "You click a video", "You click outside the video" and "Video out of view"
- **THEN** "You click a video" stays on, "You click outside the video" and "Video out of view" are saved as on

### Requirement: Setting groups
The settings SHALL be stored in `chrome.storage.sync` in groups: `steps` (Shortcut steps), `turn_on_when` (Turn on when), `turn_off_when` (Turn off when) and `sites` (Excluded sites, as `excluded`, their names in the order they were added). Saving a setting SHALL save its whole group and leave the other groups as they are. A setting its stored group lacks, such as one a newer version adds, SHALL have its default.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `steps` is stored with a time step of 12 and the default speed and volume steps, and no other group is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is off, its default

#### Scenario: Site excluded
- **WHEN** nothing is stored and the user excludes video.test
- **THEN** `sites` is stored with `excluded` holding `video.test`, and no other group is stored

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line each for the shortcut steps, "Turn on when", "Turn off when" and the number of excluded sites, but not their names, in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video", "Turn off when: You click outside the video: off · Video out of view: off" and "Excluded sites: 2".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound", "Turn off when: You click outside the video: off · Video out of view: off" and "Excluded sites: 0"
