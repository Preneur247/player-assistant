## ADDED Requirements

### Requirement: Hover feedback

Every button and link of the popup SHALL change its look while the pointer is over it, the same way for each kind: a red button turns darker, a white one with red text gets a light red background, a row that can be clicked as a whole gets a background to the sides of its box, and a small control such as a switch or a step button gets a darker or tinted background. A disabled control and the selected tab SHALL stay the same.

#### Scenario: Pointer over a button

- **WHEN** the user moves the pointer over any enabled button or link other than the selected tab
- **THEN** its look changes, and changes back once the pointer leaves

#### Scenario: Pointer over a row

- **WHEN** the user moves the pointer over "Excluded sites" in the Settings tab
- **THEN** the whole row gets a gray background, which ends at the rounded corners of its box

#### Scenario: Pointer over the switch that is always on

- **WHEN** the user moves the pointer over the switch of "You click a video"
- **THEN** it stays the same
