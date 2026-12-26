## ADDED Requirements

### Requirement: Playing a video inside a shadow root
A `<video>` that plays inside an open shadow root SHALL turn on by the same rules as one in the page, in any frame, including when shadow roots are nested or the page adds one later. The content script SHALL be told of a new shadow root when a video in it plays, and SHALL NOT look through the page for new ones at intervals. What the page itself gets from the functions that make a shadow root SHALL NOT change.

#### Scenario: Video in a web component
- **WHEN** no video is active and a video inside a web component's shadow root starts playing, as on Reddit
- **THEN** that video becomes the controlled video and the toolbar icon turns on

#### Scenario: Nested shadow roots
- **WHEN** a video plays inside a shadow root within another
- **THEN** that video becomes the controlled video

#### Scenario: Added later
- **WHEN** the page adds a shadow root, to a new or an existing element, after it has loaded, and a video in it plays
- **THEN** that video becomes the controlled video

#### Scenario: Put in the page while it plays
- **WHEN** a video plays inside a shadow root of an element that is not in the page yet, and the page then adds the element
- **THEN** that video becomes the controlled video

#### Scenario: Declared in HTML
- **WHEN** the page's HTML declares a shadow root with a video that plays by itself, or the page adds such HTML later with `setHTMLUnsafe`
- **THEN** that video becomes the controlled video

#### Scenario: Shadow root inside an iframe
- **WHEN** a video plays inside a shadow root of a page in an iframe
- **THEN** that video becomes the controlled video

#### Scenario: Still playing after a click outside
- **WHEN** "You click outside the video" is on, a video inside a shadow root plays and the user clicks outside it
- **THEN** it stays off while it keeps playing, and turns on once it is paused and played again

#### Scenario: Setting changed while it plays
- **WHEN** the setting is Off, a video inside a shadow root plays, and the user changes the setting to Any Video
- **THEN** that video becomes the controlled video
