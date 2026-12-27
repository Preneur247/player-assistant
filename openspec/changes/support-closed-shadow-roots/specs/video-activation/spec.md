## ADDED Requirements

### Requirement: Closed shadow roots
A `<video>` inside a closed shadow root SHALL turn on by playing and by a click, by the same rules as one inside an open shadow root, also when open and closed shadow roots are nested in each other or the page declares them in its HTML. An iframe inside a closed shadow root SHALL be treated as one elsewhere in the page.

#### Scenario: Playing in a closed shadow root
- **WHEN** no video is active and a video inside a closed shadow root starts playing
- **THEN** that video becomes the controlled video

#### Scenario: Click in a closed shadow root
- **WHEN** no video is active and the user clicks a video inside a closed shadow root, or an element drawn over it
- **THEN** that video becomes the controlled video and the shortcuts act on it

#### Scenario: Declared in HTML
- **WHEN** the page's HTML declares a closed shadow root with a video, and the video plays or the user clicks it
- **THEN** that video becomes the controlled video

#### Scenario: Iframe in a closed shadow root
- **WHEN** a video is in an iframe inside a closed shadow root, the page draws an element over the iframe, and the user clicks that element where the video is
- **THEN** that video becomes the controlled video
