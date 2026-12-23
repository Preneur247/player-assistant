# Spec Delta

## MODIFIED Requirements

### Requirement: Activate a video that starts playing
As the setting for videos that start playing allows, by default muted or not, the content script SHALL activate a `<video>` when it sees it playing for the first time, and again after the video was paused or its media was replaced. A video that keeps playing, including through a buffering stall, SHALL NOT turn on again. A video that starts playing SHALL take over from the active one, including one the user clicked. Pausing SHALL NOT deactivate a video.

#### Scenario: Autoplay
- **WHEN** no video is active and a video starts playing
- **THEN** that video becomes the controlled video and the toolbar icon turns on

#### Scenario: Muted autoplay
- **WHEN** no video is active and a video starts playing muted, as Instagram stories do
- **THEN** that video becomes the controlled video and the toolbar icon turns on

#### Scenario: Another video starts playing
- **WHEN** the user clicked video A and video B then starts playing
- **THEN** video B becomes the controlled video

#### Scenario: Several videos playing at once
- **WHEN** videos A and B play at the same time on one screen and B started last
- **THEN** video B stays the controlled video while both keep playing

#### Scenario: Clicking one of several playing videos
- **WHEN** videos A and B are playing and the user clicks A
- **THEN** video A stays the controlled video while B keeps playing

#### Scenario: Several videos playing after a click outside
- **WHEN** "You click outside the video" is on, several videos are playing and the user clicks outside any video
- **THEN** the toolbar icon stays off while they keep playing

#### Scenario: Already playing at start
- **WHEN** a video is playing before the content script starts
- **THEN** that video is activated when the content script starts

#### Scenario: Added to the page already playing
- **WHEN** the page starts a video playing and only then adds it to the document
- **THEN** that video is activated once it is in the document

#### Scenario: Still playing after a click outside
- **WHEN** "You click outside the video" is on, the user clicks outside a playing video and it keeps playing, even if it stalls to buffer and goes on
- **THEN** it stays off until the user clicks it or it starts playing again

#### Scenario: Playing again after a pause
- **WHEN** the user played video A, then video B, then pauses A and plays it again
- **THEN** video A becomes the controlled video again

#### Scenario: Next item in the same player
- **WHEN** the page replaces the media of a playing `<video>` with the next item and plays it
- **THEN** that video is activated again, as one that started playing

#### Scenario: Pausing the controlled video
- **WHEN** the controlled video is paused
- **THEN** it stays the controlled video and the shortcuts still act on it

### Requirement: Turn off on a click outside any video
The "You click outside the video" setting SHALL be stored in `chrome.storage.sync` as `click_outside_video` of the `turn_off_when` group, off by default. While it is on, a click outside any video SHALL release the frame's active video and report `action: off`, so the keys reach the page. While it is off, such a click SHALL leave the video on. A click on an element holding exactly one video, such as a player's control bar, counts as inside it when it is within the video's bounds.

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

### Requirement: Video out of view setting
The "Video out of view" setting SHALL be stored in `chrome.storage.sync` as `video_out_of_view` of the `turn_off_when` group, off by default. When it is on, the controlled video SHALL turn off once no part of it is in view, and turn on again once part of it is back, whatever "Video playing" is set to. It SHALL stay off if meanwhile another video turned on, or the user clicked the page while "You click outside the video" was on. Every tab SHALL follow a change at once.

#### Scenario: Scrolled away and back
- **WHEN** the setting is on, the user clicked a video and scrolls until none of it shows, then scrolls back
- **THEN** it turns off, then on again

#### Scenario: Partly in view
- **WHEN** the setting is on and the user scrolls until only part of the controlled video shows
- **THEN** it stays on

#### Scenario: Setting off
- **WHEN** the setting is off and the user scrolls the controlled video out of view
- **THEN** it stays on

#### Scenario: Another tab
- **WHEN** the setting is on and the user switches to another tab and back
- **THEN** the controlled video stays on

#### Scenario: Click while out of view
- **WHEN** the setting and "You click outside the video" are on, the controlled video scrolled out of view, and the user clicks the page
- **THEN** it stays off once it scrolls back

#### Scenario: Turned on while out of view
- **WHEN** the controlled video is out of view and the user turns the setting on
- **THEN** it turns off

### Requirement: No focus ring on the controlled video
The controlled video SHALL show no outline, whether the browser's focus ring or one the site styles, in the page and in fullscreen. The focus SHALL stay where it is. Once the video is turned off, its outline SHALL be as the site set it.

#### Scenario: Shortcut in the page
- **WHEN** the user clicks a video that has the browser's controls and presses D
- **THEN** the video has the focus and shows no ring

#### Scenario: Fullscreen
- **WHEN** the user then presses F
- **THEN** the fullscreen video shows no ring

#### Scenario: Turned off
- **WHEN** the video is turned off
- **THEN** the video's outline is as the site set it

### Requirement: Clicking a video inside a shadow root
A click SHALL also find a `<video>` inside an open shadow root, including one nested in others, and also when the page draws an element over it from outside the shadow root. Inside a shadow root the rules for the clicked video SHALL be the same as in the page.

#### Scenario: Video in a web component
- **WHEN** no video is active and the user clicks a video inside a web component's shadow root, as on Archive.org
- **THEN** that video is activated and the shortcuts control it

#### Scenario: Nested shadow roots under a play button
- **WHEN** the video is inside a shadow root within another and the user clicks the page's play button drawn over it, as on the BBC
- **THEN** that video is activated and the shortcuts control it

#### Scenario: Click outside it
- **WHEN** "You click outside the video" is on, a video inside a shadow root is active and the user clicks outside any video
- **THEN** it is turned off
