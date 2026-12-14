## MODIFIED Requirements

### Requirement: Jump to start, end and percentage
`Home` SHALL seek to 0 and `End` SHALL seek to the duration, both preventing the default page scroll and stopping propagation. The number keys `0`–`9` SHALL seek to 0%–90% of the duration. A number key is recognized by its position, on the top row or on the numeric keypad, so it works whatever character the keyboard layout gives it.

#### Scenario: Jump to 30%
- **WHEN** the video is 10 minutes long and the user presses `3`
- **THEN** the video seeks to 03:00

#### Scenario: Numeric keypad
- **WHEN** the video is 10 minutes long and the user presses `7` on the numeric keypad
- **THEN** the video seeks to 07:00

#### Scenario: Layout where the top row types symbols
- **WHEN** the video is 10 minutes long and, on a French AZERTY keyboard, the user presses the top-row key marked `3` without Shift, which types `"`
- **THEN** the video seeks to 03:00

#### Scenario: Home does not scroll the page
- **WHEN** the user presses `Home`
- **THEN** the video seeks to the beginning and the page does not scroll to the top
