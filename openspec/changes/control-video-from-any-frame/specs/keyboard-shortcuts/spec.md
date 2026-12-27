## ADDED Requirements

### Requirement: Shortcuts from another frame
While a video is on, a shortcut pressed in another frame of the tab SHALL act on it as if pressed in the video's own frame, and SHALL be kept from the site the same way. This SHALL be so however the video turned on, also when its frame was never clicked or focused, and in every iframe, also one that loads after the video turned on. A key that goes to a place for entering text SHALL be left alone.

#### Scenario: Page around an embedded video
- **WHEN** the user clicks a video in an iframe, clicks the text around the iframe and presses E
- **THEN** the video speeds up

#### Scenario: Iframe beside the video
- **WHEN** the user clicks a video in the page, clicks an iframe beside it, such as comments, and presses D
- **THEN** the video jumps forward

#### Scenario: Another site's video on a Netflix page
- **WHEN** the user turns on a video in another site's iframe on a Netflix page and presses D in the Netflix page
- **THEN** that video jumps forward and Netflix's own does not

#### Scenario: Iframe loaded later
- **WHEN** an iframe is added or loads another page after the video was turned on, the keyboard focus moves into it, by a click or without one, and the user presses D
- **THEN** the video jumps forward, also when Chrome had stopped the background worker

#### Scenario: Iframe loaded after the video was turned off
- **WHEN** an iframe is added after the video was turned off, and the user presses D in it
- **THEN** the site gets the key

#### Scenario: Fullscreen
- **WHEN** the video is in an iframe allowed to go fullscreen and the user presses F in the page around it
- **THEN** the video goes fullscreen, and back on pressing F again

#### Scenario: Typing in another frame
- **WHEN** a video in an iframe is on and the user types into a text field of the page
- **THEN** the text goes into the field and the video does not change

#### Scenario: Video playing by itself
- **WHEN** "Video playing" is "Any Video", a video in an iframe the user never clicked in plays by itself and the user presses E in the page
- **THEN** the video speeds up

#### Scenario: Muted video with the setting on With Sound
- **WHEN** "Video playing" is "With Sound", a muted video in an iframe plays by itself and the user presses Space in the page
- **THEN** the page gets the key and scrolls

#### Scenario: Video turned off
- **WHEN** the video is turned off, or its iframe is removed
- **THEN** the keys pressed in the other frames reach the site again
