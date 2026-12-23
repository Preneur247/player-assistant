## ADDED Requirements

### Requirement: When a video starts playing
The "When a video starts playing" setting SHALL be stored in `chrome.storage.local` as `auto_activation`: `off`, `any` (Any Video, the default) or `sound` (With Sound). With `off`, a video that starts playing SHALL NOT turn on; with `sound`, only a video that is not muted and whose volume is above 0 SHALL. A video left off this way SHALL turn on once it meets the setting while still playing. Every tab SHALL follow a change at once. Clicking a video SHALL turn it on with every option.

#### Scenario: Any Video
- **WHEN** nothing is stored and a video starts playing muted
- **THEN** it turns on

#### Scenario: Off
- **WHEN** the setting is Off and a video starts playing with sound
- **THEN** it stays off, and clicking it turns it on

#### Scenario: With Sound
- **WHEN** the setting is With Sound and a video starts playing muted or at volume 0
- **THEN** it stays off, and a video that starts playing with sound turns on

#### Scenario: Sound turned on while playing
- **WHEN** the setting is With Sound and the user unmutes a video playing muted
- **THEN** it turns on

#### Scenario: Changed while the page is open
- **WHEN** the setting is Off, a video is playing, and the user chooses Any Video in the popup
- **THEN** the playing video turns on

### Requirement: When it scrolls out of view
The "When it scrolls out of view" setting SHALL be stored in `chrome.storage.local` as `off_out_of_view`, off by default. When it is on, the controlled video SHALL turn off once no part of it is in view, and turn on again once part of it is back, whatever "When a video starts playing" is set to. It SHALL stay off if meanwhile another video turned on, or the user clicked the page while "Click outside the video" was on. Every tab SHALL follow a change at once.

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
- **WHEN** the setting is on, the controlled video scrolled out of view, and the user clicks the page
- **THEN** it stays off once it scrolls back

#### Scenario: Turned on while out of view
- **WHEN** the controlled video is out of view and the user turns the setting on
- **THEN** it turns off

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
- **WHEN** several videos are playing and the user clicks outside any video
- **THEN** the toolbar icon stays off while they keep playing

#### Scenario: Already playing at start
- **WHEN** a video is playing before the content script starts
- **THEN** that video is activated when the content script starts

#### Scenario: Added to the page already playing
- **WHEN** the page starts a video playing and only then adds it to the document
- **THEN** that video is activated once it is in the document

#### Scenario: Still playing after a click outside
- **WHEN** the user clicks outside a playing video and it keeps playing, even if it stalls to buffer and goes on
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
The "Click outside the video" setting SHALL be stored in `chrome.storage.local` as `off_click_outside`, on by default. While it is on, a click that lands outside any video SHALL release the frame's active video and report `action: off`, so the toolbar icon shows whether the shortcuts work and the keys reach the page. While it is off, such a click SHALL leave the video on. A click inside a video, or a video that starts playing, SHALL turn it on. A click inside a video includes one on an element holding exactly one video, such as a player's control bar.

#### Scenario: User clicks elsewhere on the page
- **WHEN** the setting is on, a video is active and the user clicks outside any video
- **THEN** the toolbar icon turns off and shortcut keys are passed through to the page untouched

#### Scenario: Setting off
- **WHEN** the setting is off, a video is active and the user clicks outside any video
- **THEN** it stays on, and the shortcuts still act on it

#### Scenario: User clicks back on the video
- **WHEN** the user then clicks inside the video again
- **THEN** it is activated and the toolbar icon turns on

#### Scenario: A video starts playing after a click elsewhere
- **WHEN** the user clicked outside any video and a video then starts playing
- **THEN** that video is activated and shortcuts work without a click
