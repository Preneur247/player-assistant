# Spec Delta

## ADDED Requirements

### Requirement: Clicking a video inside a shadow root
A click SHALL also find a `<video>` inside an open shadow root, including one nested in others, and also when the page draws an element over it from outside the shadow root. Inside a shadow root the rules for the clicked video SHALL be the same as in the page.

#### Scenario: Video in a web component
- **WHEN** no video is active and the user clicks a video inside a web component's shadow root, as on Archive.org
- **THEN** that video is activated and the shortcuts control it

#### Scenario: Nested shadow roots under a play button
- **WHEN** the video is inside a shadow root within another and the user clicks the page's play button drawn over it, as on the BBC
- **THEN** that video is activated and the shortcuts control it

#### Scenario: Click outside it
- **WHEN** a video inside a shadow root is active and the user clicks outside any video
- **THEN** it is turned off
