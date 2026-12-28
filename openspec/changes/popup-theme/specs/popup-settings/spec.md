## ADDED Requirements

### Requirement: Theme
Settings SHALL have "Theme", with System, Light and Dark, one of them chosen, Light by default. Light and Dark SHALL give the whole popup that look; System SHALL follow the system's, also when it changes while the popup is open. Choosing one SHALL change the popup at once and save it as `theme` in the group `appearance`. The popup SHALL open in the look it last had, without showing the other one first. The header SHALL be red in both looks.

#### Scenario: Following the system
- **WHEN** the user has chosen System and the system is dark
- **THEN** the popup is dark, and turns light when the system does

#### Scenario: Nothing chosen
- **WHEN** nothing is stored and the system is dark
- **THEN** the popup is light, with Light chosen

#### Scenario: Choosing a look
- **WHEN** nothing is stored and the user chooses Dark
- **THEN** the popup turns dark at once, `appearance` is stored with `theme` `dark`, and the popup is dark when opened again

#### Scenario: Not stored
- **WHEN** Chrome refuses to store the chosen theme
- **THEN** the popup has the stored theme again

### Requirement: Dark look
In the dark look, text and icons SHALL be readable: small text SHALL have a contrast of at least 4.5:1 with its background. The site card and the menus SHALL be lighter than the popup behind them.

#### Scenario: Red text in the dark
- **WHEN** the popup is dark
- **THEN** red text is a lighter red than in the light look, and filled red buttons have the same red

## MODIFIED Requirements

### Requirement: Pages of the Settings tab
A row of "General" that opens a page SHALL open its page in place of the tabs, with a "Back" button and its name as the title, keeping the header and the footer. Back SHALL show what was there before: the Settings tab, or, for a page opened from elsewhere, that place. In less height than the popup's own, a page SHALL scroll between the header and the footer.

#### Scenario: Opening and going back
- **WHEN** the user clicks "Turn off when" in Settings, then Back
- **THEN** the page "Turn off when" is shown, and then the Settings tab

#### Scenario: Opened from the site card
- **WHEN** the user opens "Excluded sites" from the site card on the Status tab, then clicks Back
- **THEN** the Status tab is shown

### Requirement: Settings layout
The Settings tab SHALL show two boxes, "Shortcut steps" and "General". "Shortcut steps" SHALL have Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and as its last row a "Reset to defaults" button. "General" SHALL have the rows "Turn on when", "Turn off when" and "Excluded sites", each with its current value below its name, which open a page each, and last "Theme", with its options in the row. All of it SHALL fit the popup without scrolling.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, and the values "You click a video · Any video plays", "Never by itself" and "None", with Light chosen for Theme

### Requirement: Setting groups
The settings SHALL be stored in `chrome.storage.sync` in groups: `steps` (Shortcut steps), `turn_on_when` (Turn on when), `turn_off_when` (Turn off when), `sites` (Excluded sites, as `excluded`, their names in the order they were added) and `appearance` (Theme). Saving a setting SHALL save its whole group and leave the other groups as they are. A setting its stored group lacks, such as one a newer version adds, SHALL have its default.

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
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line each for the shortcut steps, "Turn on when", "Turn off when", the number of excluded sites, but not their names, and the theme, in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video", "Turn off when: You click outside the video: off · Video out of view: off", "Excluded sites: 2" and "Theme: Light".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound", "Turn off when: You click outside the video: off · Video out of view: off", "Excluded sites: 0" and "Theme: Light"

## RENAMED Requirements

- FROM: `### Requirement: Values of the Activation rows`
- TO: `### Requirement: Values of the General rows`
