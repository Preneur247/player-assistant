## MODIFIED Requirements

### Requirement: Guide opens from the ? button
Clicking the `?` button SHALL show the Guide in place of the tabs and their main areas, keeping the header and the footer, and clicking it again SHALL hide the Guide. The Guide SHALL have a "Back" button and the title "Guide"; clicking Back SHALL also hide it. Hiding the Guide SHALL show the tabs again, with the tab that was selected before still selected. While the Guide is shown, the `?` button SHALL look pressed and be marked pressed (`aria-pressed`).

#### Scenario: Opening the Guide
- **WHEN** the user clicks `?`
- **THEN** the Guide with the title "Guide" is shown, the tabs are hidden, and `?` is pressed

#### Scenario: Back to the tab selected before
- **WHEN** the user selects Settings, clicks `?`, then clicks Back
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Closing the Guide with ?
- **WHEN** the user selects Settings, clicks `?`, then clicks `?` again
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed
