# Spec Delta

## ADDED Requirements

### Requirement: Support layout
The Support tab SHALL show a card with "Enjoying Player Assistant?", "It's free and open source. A small tip keeps it going." and a "Support me on Ko-fi" button with Ko-fi's cup, then "Other ways to help" with Send feedback, Share Player Assistant with Friends, Rate it on the Chrome Web Store and Star it on GitHub, in that order. The rows SHALL share the height below the card, so the tab fills the popup without scrolling.

#### Scenario: Support opened
- **WHEN** the user selects Support
- **THEN** the card and the four rows show, in that order, and the tab does not scroll

### Requirement: Support links
Rate it on the Chrome Web Store SHALL open the extension's reviews on the Chrome Web Store, Star it on GitHub its repository, and Support me on Ko-fi the Ko-fi tip panel, each in a new tab.

#### Scenario: Rate
- **WHEN** the user clicks Rate it on the Chrome Web Store
- **THEN** the extension's reviews open in a new tab

### Requirement: Sharing the store link
Share Player Assistant with Friends SHALL copy the extension's Chrome Web Store link and show "Link copied" in place of its label for two seconds.

#### Scenario: Share
- **WHEN** the user clicks Share Player Assistant with Friends
- **THEN** the store link is copied and the row reads "Link copied"

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line per Settings section in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on: When a video starts playing: Any Video" and "Turn off: Click outside the video: on · When it scrolls out of view: off".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "When a video starts playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on: When a video starts playing: With Sound" and "Turn off: Click outside the video: on · When it scrolls out of view: off"
