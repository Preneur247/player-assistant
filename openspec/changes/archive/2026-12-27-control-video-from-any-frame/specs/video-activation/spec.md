## ADDED Requirements

### Requirement: Controlled video gone with its iframe
When the iframe of the controlled video is removed, hidden so it is not rendered, or shows another page, the toolbar icon SHALL turn off and the keys SHALL reach the other frames again, also when Chrome had stopped the background worker. This SHALL also be so for an iframe inside an open shadow root. An iframe that goes away without the controlled video SHALL leave that video on.

#### Scenario: Pop-up video closed after a while
- **WHEN** a video in a pop-up's iframe is on, the background worker has gone to sleep and the user closes the pop-up with Escape
- **THEN** the toolbar icon turns off, and the next key the user presses reaches the page

#### Scenario: Iframe shows another page
- **WHEN** the iframe of the controlled video loads a page without a video while the background worker is asleep
- **THEN** the toolbar icon turns off

#### Scenario: Iframe hidden
- **WHEN** the page hides the iframe of the controlled video, and maybe removes it later
- **THEN** the video is released and the toolbar icon turns off

#### Scenario: Another iframe removed
- **WHEN** a video in one iframe is on and the page removes another iframe, such as an ad
- **THEN** the video stays on and the shortcuts still act on it
