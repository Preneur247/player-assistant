## ADDED Requirements

### Requirement: Toolbar icon when a page goes away or comes back
When the page of a frame with a controlled video goes away, the content script SHALL report `action: off`. When the browser shows a page it kept in its back/forward cache and the page's video is still controlled, the content script SHALL report `action: on`.

#### Scenario: Iframe removed
- **WHEN** the controlled video is in an iframe and the page removes the iframe
- **THEN** the toolbar icon turns off

#### Scenario: Iframe loads another page
- **WHEN** the controlled video is in an iframe and the iframe loads a page without a video
- **THEN** the toolbar icon turns off

#### Scenario: Back to a kept page
- **WHEN** a video is on, the user opens another page in the tab and goes back, and the browser kept the video's page
- **THEN** the toolbar icon is on and the shortcuts act on the video
