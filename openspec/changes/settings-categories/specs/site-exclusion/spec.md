## MODIFIED Requirements

### Requirement: Site card

The site button SHALL open a card, never change anything by itself. The card SHALL show the site's icon and name, a switch that is on while the site is in use and off while it is excluded, and a row "Excluded sites" with their number, which closes the card and shows the excluded sites in the Settings tab, also from the Guide. The switch SHALL exclude or include the site and leave the card open. A name too long for one line SHALL break after a dot where it can. The site button, Escape and a click outside the card SHALL close it without a change.

#### Scenario: Excluding

- **WHEN** the user opens the card and turns the switch off
- **THEN** the site is saved as excluded, the site button turns dark with a gray icon, and the card stays open with the new number of excluded sites

#### Scenario: Including

- **WHEN** the site is excluded, and the user opens the card and turns the switch on
- **THEN** the site is removed from the list and the card stays open

#### Scenario: Closing without a change

- **WHEN** the card is open and the user presses Escape
- **THEN** the card closes, nothing is saved, and the site button has the focus

#### Scenario: To the excluded sites

- **WHEN** the user clicks "Excluded sites" in the card on the Status tab
- **THEN** the Settings tab is selected with Activation, scrolled to "Excluded sites"

### Requirement: Excluded sites list
"Excluded sites", last in the category Activation of the Settings tab, SHALL show the excluded sites in the order they were added, each with a ✕ that includes it again, and last a row "Add a site". The current tab's site SHALL be marked "This site".

#### Scenario: List
- **WHEN** two sites are excluded, one of them the current one, and the user selects Activation
- **THEN** it lists both in the order they were added, and only the current one is marked "This site"

#### Scenario: Removing
- **WHEN** the user clicks the ✕ of the current site
- **THEN** it leaves the list and the site button is light again

## RENAMED Requirements

- FROM: `### Requirement: Excluded sites page`
- TO: `### Requirement: Excluded sites list`
