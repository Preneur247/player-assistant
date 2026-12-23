# Spec Delta

## ADDED Requirements

### Requirement: Scrolling a shortcut step
Scrolling up over a shortcut step's field or its − and + buttons SHALL change that step as + does, and scrolling down as − does, with the checks of Shortcut step checks. The step SHALL change once when a scroll starts, then once for every 60 pixels scrolled, at most once per wheel event. Scrolling elsewhere in Settings SHALL change no step.

#### Scenario: Scrolling up and down
- **WHEN** the shortcut steps are the defaults and the user scrolls a mouse wheel one notch up over Time and Speed, and one notch down over Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Small movements of a trackpad
- **WHEN** the Time step is 5 and the user scrolls up in small movements without stopping
- **THEN** it becomes 10 at the first movement, and 15 once 60 more pixels are scrolled

#### Scenario: Smallest and largest step
- **WHEN** the Volume step is 5 and the user scrolls down, or it is 100 and the user scrolls up
- **THEN** it stays 5, or 100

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
- **THEN** it becomes 17
