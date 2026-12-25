## MODIFIED Requirements

### Requirement: Content script runs on all regular pages and frames
The extension SHALL inject the generic content script into every frame of pages matching `http://*/*`, `https://*/*` and `file:///*`, except pages under `https://*.netflix.com/*`, which use the Netflix integration instead. An iframe without an address of its own (`about:blank`, `srcdoc`, `blob:` or `data:`) SHALL count as a page of the site that made it. The extension SHALL require Chrome 119, the first to do so.

#### Scenario: Video inside an iframe
- **WHEN** a page embeds a video player inside an iframe on a non-Netflix site
- **THEN** the content script is also running inside that iframe and can activate on that video

#### Scenario: Netflix page excluded
- **WHEN** the user opens any page under `https://*.netflix.com/`
- **THEN** the generic content script is not injected

#### Scenario: Video inside an iframe without an address
- **WHEN** a page writes a video player into a `srcdoc`, `blob:` or `data:` iframe and the user clicks the video
- **THEN** that video becomes the controlled video and the toolbar icon turns on

### Requirement: Turn off on a click outside any video
The "You click outside the video" setting SHALL be stored in `chrome.storage.sync` as `click_outside_video` of the `turn_off_when` group, off by default. While it is on, a click outside any video, in any frame of the tab, SHALL release the active video and report `action: off`, so the keys reach the page. While it is off, such a click SHALL leave the video on. A click on an element holding exactly one video, such as a player's control bar, counts as inside it when it is within the video's bounds.

#### Scenario: User clicks elsewhere on the page
- **WHEN** the setting is on, a video is active and the user clicks outside any video
- **THEN** the toolbar icon turns off and shortcut keys are passed through to the page untouched

#### Scenario: Setting off
- **WHEN** the setting is off, as it is when nothing is stored, a video is active and the user clicks outside any video
- **THEN** it stays on, and the shortcuts still act on it

#### Scenario: User clicks back on the video
- **WHEN** such a click turned the video off and the user clicks inside it again
- **THEN** it is activated and the toolbar icon turns on

#### Scenario: A video starts playing after a click elsewhere
- **WHEN** such a click turned a video off and a video then starts playing
- **THEN** that video is activated and shortcuts work without a click

#### Scenario: Click in the page around an embedded video
- **WHEN** the setting is on, a video in an iframe is active and the user clicks the text around the iframe
- **THEN** the toolbar icon turns off

#### Scenario: Click in another iframe
- **WHEN** the setting is on, a video in one iframe is active and the user clicks in another iframe
- **THEN** the toolbar icon turns off

## ADDED Requirements

### Requirement: Clicking a video in any frame
A click SHALL turn on the video at the clicked point, whichever frame of the tab holds it and whatever is drawn over it. The clicked frame SHALL look for a video there first; without one, it SHALL pass the click to the frame around it and to the iframes at that point, each of which does the same with the point as it lies in that frame. The page's own scripts SHALL NOT receive a click passed this way.

#### Scenario: Iframe over a video
- **WHEN** an iframe without a video, such as an ad, is drawn over a video of the page and the user clicks the iframe there
- **THEN** the video beneath becomes the controlled video and the shortcuts act on it

#### Scenario: Element over an iframe
- **WHEN** a video is in an iframe, the page draws an element over the iframe, and the user clicks that element where the video is
- **THEN** the video becomes the controlled video and the shortcuts act on it

#### Scenario: Iframe over an iframe
- **WHEN** a video is in one iframe, another iframe is drawn over it, and the user clicks the upper one where the video is
- **THEN** the video becomes the controlled video and the shortcuts act on it

#### Scenario: Nested, scaled or inside a shadow root
- **WHEN** the iframe over or around the video is inside another iframe, scaled by the page, or inside an open shadow root
- **THEN** a click where the video is still turns it on

#### Scenario: Iframe beside a video
- **WHEN** the user clicks an iframe at a point where no video is
- **THEN** no video turns on
