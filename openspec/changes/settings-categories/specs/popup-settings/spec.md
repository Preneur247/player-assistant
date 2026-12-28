## MODIFIED Requirements

### Requirement: Settings layout
The Settings tab SHALL have a row of two categories, "General" and "Activation", and below it the settings of the selected one, General when the popup opens. Selecting another tab or opening the Guide SHALL keep the selected category. In each category, the settings SHALL be in boxes, each with its title above it:

- General: "Shortcut steps", with Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and as its last row a "Reset to defaults" button; and "Display", with "Theme".
- Activation: "Turn on when", "Turn off when" and "Excluded sites".

With no site excluded, each category SHALL fit the popup without scrolling.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** General is selected and shows the shortcut steps 5, 0.25 and 10, and the theme Light

#### Scenario: Another category
- **WHEN** the user selects Activation
- **THEN** "Turn on when", "Turn off when" and "Excluded sites" are shown in place of the shortcut steps and the theme

#### Scenario: Back from another tab
- **WHEN** the user selects Activation, then Status, then Settings
- **THEN** Activation is still selected

### Requirement: Turn on and Turn off controls
"Turn on when" SHALL have "You click a video", a switch that is on and cannot be changed, and "Video playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off when" SHALL have "You click outside the video" and "Video out of view", switches that turn on and off when clicked and show the stored setting.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "You click a video", "You click outside the video" and "Video out of view"
- **THEN** "You click a video" stays on, "You click outside the video" and "Video out of view" are saved as on

### Requirement: Guide opens from the ? button
Clicking the `?` button SHALL show the Guide in place of the tabs and their main areas, keeping the header and the footer, and clicking it again SHALL hide the Guide. The Guide SHALL have a "Back" button and the title "Guide"; clicking Back SHALL also hide it. Hiding the Guide SHALL show the tabs as they were, with the same tab and category selected. While the Guide is shown, the `?` button SHALL look pressed and be marked pressed (`aria-pressed`).

#### Scenario: Opening the Guide
- **WHEN** the user clicks `?`
- **THEN** the Guide with the title "Guide" is shown, the tabs are hidden, and `?` is pressed

#### Scenario: Back to the tab selected before
- **WHEN** the user selects Settings, clicks `?`, then clicks Back
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Closing the Guide with ?
- **WHEN** the user selects Settings, clicks `?`, then clicks `?` again
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Opened from a category
- **WHEN** the user selects Activation in Settings, clicks `?`, then clicks Back
- **THEN** Activation is shown again

### Requirement: Theme
Settings SHALL have "Theme", a menu button like that of "Video playing", showing the chosen option among Light and Dark, Light by default. Choosing one SHALL give the whole popup that look at once and save it as `theme` in the group `appearance`. The popup SHALL open in the look it last had, without showing the other one first. The header SHALL be red in both looks.

#### Scenario: Nothing chosen
- **WHEN** nothing is stored and the system is dark
- **THEN** the popup is light, with Light chosen

#### Scenario: Choosing a look
- **WHEN** nothing is stored and the user chooses Dark
- **THEN** the popup turns dark at once, `appearance` is stored with `theme` `dark`, and the popup is dark when opened again

#### Scenario: Not stored
- **WHEN** Chrome refuses to store the chosen theme
- **THEN** the popup has the stored theme again

### Requirement: Hover feedback

Every button and link of the popup SHALL change its look while the pointer is over it, the same way for each kind: a red button turns darker, a white one with red text gets a light red background, a row that can be clicked as a whole gets a background to the sides of its box, and a small control such as a switch or a step button gets a darker or tinted background. A disabled control and the selected tab or category SHALL stay the same.

#### Scenario: Pointer over a button

- **WHEN** the user moves the pointer over any enabled button or link other than the selected tab and category
- **THEN** its look changes, and changes back once the pointer leaves

#### Scenario: Pointer over a row

- **WHEN** the user moves the pointer over "Add a site" in the Settings tab
- **THEN** the whole row gets a light red background, which ends at the rounded corners of its box

#### Scenario: Pointer over the switch that is always on

- **WHEN** the user moves the pointer over the switch of "You click a video"
- **THEN** it stays the same

## REMOVED Requirements

### Requirement: Pages of the Settings tab
**Reason**: The settings are in the tab itself, in categories.
**Migration**: None; the settings stay as they are.

### Requirement: Values of the General rows
**Reason**: There are no rows that open a page; each control shows its own value.
**Migration**: None.
