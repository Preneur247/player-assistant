## MODIFIED Requirements

### Requirement: Site card

The site button SHALL open a card, never change anything by itself. The card SHALL show the site's icon and name, a switch that is on while the site is in use and off while it is excluded, and a row "Excluded sites" with their number, which opens the Excluded sites page. The switch SHALL exclude or include the site and leave the card open. A name too long for one line SHALL break after a dot where it can. The site button, Escape and a click outside the card SHALL close it without a change.

#### Scenario: Excluding

- **WHEN** the user opens the card and turns the switch off
- **THEN** the site is saved as excluded, the site button turns dark with a gray icon, and the card stays open with the new number of excluded sites

#### Scenario: Including

- **WHEN** the site is excluded, and the user opens the card and turns the switch on
- **THEN** the site is removed from the list and the card stays open

#### Scenario: Closing without a change

- **WHEN** the card is open and the user presses Escape
- **THEN** the card closes, nothing is saved, and the site button has the focus
