## ADDED Requirements

### Requirement: Shortcut step feedback
When a shortcut step is saved, from its field, its buttons or a scroll over it, it SHALL show a green border and a ✓ in place of its unit for about a second; "Reset to defaults" SHALL show it on all three. When a typed value is rejected, or a button leaves the step as it is, it SHALL shake once with a red border and red digits, or only turn red when the user's system asks for reduced motion. A scroll SHALL show it once, when it ends, and nothing when it changed no step.

#### Scenario: Saved
- **WHEN** the user enters `0.5` for Speed, or clicks + for it
- **THEN** Speed shows a green border and a ✓ for a moment, then its unit again

#### Scenario: Reset
- **WHEN** the user clicks "Reset to defaults"
- **THEN** Time, Speed and Volume all show a green border and a ✓ for a moment

#### Scenario: Rejected input
- **WHEN** the user enters `1e-7` for Speed
- **THEN** Speed shakes with a red border, showing the current value

#### Scenario: Button at the smallest step
- **WHEN** the Volume step is 1 and the user clicks −
- **THEN** Volume shakes with a red border, and nothing is saved

## MODIFIED Requirements

### Requirement: Shortcut step buttons
The + button SHALL raise a shortcut step to the next multiple of 5 seconds, 0.25x or 5% above it, and the − button SHALL lower it to the next one below it. Below 5 seconds, 0.25x or 5%, they SHALL change the step's first digit other than 0 by one instead, − going from a 1 to a 9 in the next decimal place, and + going no further than that amount. The buttons SHALL save the step with the checks of Shortcut step checks; a button that leaves the step as it is SHALL save nothing.

#### Scenario: Plus and minus
- **WHEN** the shortcut steps are the defaults and the user clicks + for Time, + for Speed and − for Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Plus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks + for each
- **THEN** they become 10, 0.5 and 15, and are saved

#### Scenario: Minus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks − for each
- **THEN** they become 5, 0.25 and 10, and are saved

#### Scenario: Small steps
- **WHEN** the Speed step is 0.25 and the user clicks − three times, then + three times
- **THEN** it becomes 0.2, 0.1 and 0.09, then 0.1, 0.2 and 0.25

#### Scenario: Smallest step
- **WHEN** the Time step is 0.001, or the Volume step 1, and the user clicks −
- **THEN** it stays as it is and nothing is saved

### Requirement: Scrolling a shortcut step
Scrolling up over a shortcut step's field or its − and + buttons SHALL change that step as + does, and scrolling down as − does, with the checks of Shortcut step checks. The step SHALL change once when a scroll starts, then once for every 60 pixels scrolled, at most once per wheel event. Scrolling elsewhere in Settings SHALL change no step.

#### Scenario: Scrolling up and down
- **WHEN** the shortcut steps are the defaults and the user scrolls a mouse wheel one notch up over Time and Speed, and one notch down over Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Small movements of a trackpad
- **WHEN** the Time step is 5 and the user scrolls up in small movements without stopping
- **THEN** it becomes 10 at the first movement, and 15 once 60 more pixels are scrolled

#### Scenario: Smallest and largest step
- **WHEN** the Volume step is 1 and the user scrolls down, or it is 100 and the user scrolls up
- **THEN** it stays 1, or 100
