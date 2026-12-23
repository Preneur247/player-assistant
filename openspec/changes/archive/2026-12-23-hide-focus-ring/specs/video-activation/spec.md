# Spec Delta

## ADDED Requirements

### Requirement: No focus ring on the controlled video
The controlled video SHALL show no outline, whether the browser's focus ring or one the site styles, in the page and in fullscreen. The focus SHALL stay where it is. Once the video is turned off, its outline SHALL be as the site set it.

#### Scenario: Shortcut in the page
- **WHEN** the user clicks a video that has the browser's controls and presses D
- **THEN** the video has the focus and shows no ring

#### Scenario: Fullscreen
- **WHEN** the user then presses F
- **THEN** the fullscreen video shows no ring

#### Scenario: Turned off
- **WHEN** the user clicks outside the video
- **THEN** the video's outline is as the site set it
