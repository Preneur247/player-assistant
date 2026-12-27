## ADDED Requirements

### Requirement: Popup in less height than its own
When Chrome gives the popup less height than its own 540 pixels, as with a default zoom of 125% or more, the popup SHALL take the height there is, down to 300 pixels: the header, the tabs and the footer SHALL stay in sight, and the main area or the Guide SHALL scroll between them, down to its end. The rows of Status and Support SHALL keep a readable height instead of being squeezed.

#### Scenario: Default zoom of 125% or 150%
- **WHEN** Chrome's default zoom is 125% or 150% and the user opens the popup
- **THEN** the footer with the version and the `?` button is in sight on every tab and in the Guide

#### Scenario: Scrolling to the end
- **WHEN** Chrome's default zoom is 150% and the user scrolls down Settings, Support or the Guide
- **THEN** its last row comes into sight above the footer

#### Scenario: Default zoom of 100%
- **WHEN** Chrome's default zoom is 100% and the user opens the popup
- **THEN** the popup is 540 pixels high
