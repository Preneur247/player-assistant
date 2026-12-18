# Spec Delta

## ADDED Requirements

### Requirement: Guide opens from the ? button
Clicking the `?` button SHALL show the Guide in place of the tabs and their main areas, keeping the header and the footer. The Guide SHALL have a "Back" button and the title "Guide". Clicking Back SHALL hide the Guide and show the tabs again, with the tab that was selected before still selected.

#### Scenario: Opening the Guide
- **WHEN** the user clicks `?`
- **THEN** the Guide with the title "Guide" is shown, and the tabs are hidden

#### Scenario: Back to the tab selected before
- **WHEN** the user selects Settings, clicks `?`, then clicks Back
- **THEN** the tabs are shown again with Settings selected

### Requirement: Guide content
The Guide SHALL have two sections. "How to use" SHALL give three numbered steps: "Pin to toolbar", saying the toolbar icon is red while on and gray while off; "Turn it on", saying it turns on when a video starts playing, that clicking a video turns it on or switches to it, and that it controls only one video at a time; and "Press any shortcut". "Shortcuts" SHALL list every shortcut with its keys, in the groups General and Netflix.

#### Scenario: How to use
- **WHEN** the user opens the Guide
- **THEN** it shows the steps "Pin to toolbar", "Turn it on" and "Press any shortcut", numbered 1 to 3

#### Scenario: Every shortcut listed
- **WHEN** the user opens the Guide
- **THEN** it shows the keys Space, A, D, Home, End, 0 to 9, Q, E, R, S, W, M, F, N and C

### Requirement: Guide amounts follow the offsets
The amounts the Guide gives for seeking, speed and volume SHALL be the stored offsets, or the defaults for any offset not stored.

#### Scenario: Defaults
- **WHEN** no offset is stored and the user opens the Guide
- **THEN** it gives 5 seconds, 0.25x and 10%

#### Scenario: Stored offsets
- **WHEN** the stored offsets are 10 seconds, 0.5 and 20% and the user opens the Guide
- **THEN** it gives 10 seconds, 0.5x and 20%
