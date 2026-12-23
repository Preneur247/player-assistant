# Spec Delta

## MODIFIED Requirements

### Requirement: Shortcut step buttons
The + button SHALL raise a shortcut step to the next multiple of 5 seconds, 0.25x or 5% above it, and the − button SHALL lower it to the next one below it, and save it with the checks of Shortcut step checks; a step that would reach 0 SHALL save nothing.

#### Scenario: Plus and minus
- **WHEN** the shortcut steps are the defaults and the user clicks + for Time, + for Speed and − for Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Plus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks + for each
- **THEN** they become 10, 0.5 and 15, and are saved

#### Scenario: Minus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks − for each
- **THEN** they become 5, 0.25 and 10, and are saved

#### Scenario: Smallest step
- **WHEN** the Volume step is 5, or 3, and the user clicks −
- **THEN** it stays as it is and nothing is saved

### Requirement: Saving a scrolled shortcut step
The field and the Guide's amounts SHALL show a scrolled step at once. It SHALL be saved once the scroll has stopped for 200 ms, or when the popup closes before that; a scroll that changes nothing SHALL save nothing. A value being typed in a field SHALL be saved before the scroll changes a step.

#### Scenario: Saved once
- **WHEN** the user scrolls Volume from 10 to 40 without stopping
- **THEN** the field shows every step on the way, and only 40 is saved

#### Scenario: Popup closed right after scrolling
- **WHEN** the user scrolls Time to 10 and closes the popup at once
- **THEN** the saved time step is 10

#### Scenario: Typed value not saved yet
- **WHEN** the user types `12` in the Time field and scrolls up one notch over it
- **THEN** it becomes 15
