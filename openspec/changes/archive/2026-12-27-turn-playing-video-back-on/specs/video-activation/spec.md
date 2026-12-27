## MODIFIED Requirements

### Requirement: Activate by clicking a video
From its start, while the page still loads, the content script SHALL listen for clicks (capture phase) and ignore those a page script makes and those the browser makes when a key presses a button or link. On a click it SHALL go through the elements under the pointer, topmost first, and select the first `<video>` that is one of them, or the only one inside one of them, and whose bounding rectangle holds the click. Selecting another video than the current one SHALL deactivate the current one and activate the new one.

#### Scenario: First click on a video
- **WHEN** no video is active and the user clicks inside a video's bounds
- **THEN** that video becomes the controlled video and keyboard shortcuts are attached to it

#### Scenario: Click on a container wrapping a single video
- **WHEN** the topmost element under the pointer is an overlay that contains exactly one `<video>` and the click is inside that video's bounds
- **THEN** that video becomes the controlled video

#### Scenario: Switching to another video
- **WHEN** video A is active and the user clicks inside video B
- **THEN** listeners are removed from video A, video B becomes the controlled video, and the tab is not reported off in between

#### Scenario: Clicking the already active video
- **WHEN** the user clicks inside the currently active video
- **THEN** the active video is unchanged

#### Scenario: Click made by the page
- **WHEN** a video is active and a page script clicks a button outside any video
- **THEN** the active video is unchanged

#### Scenario: Page still loading
- **WHEN** an image or script of the page is still loading and the user clicks inside a video's bounds
- **THEN** that video becomes the controlled video

#### Scenario: Button pressed with the keyboard
- **WHEN** "You click outside the video" is on, a video is active and the user presses a focused button with Space or Enter
- **THEN** the video stays on

#### Scenario: Button pressed with a video at the page's corner
- **WHEN** no video is active, a video is at the top-left corner of the page and the user presses a focused button elsewhere with Enter
- **THEN** no video turns on

### Requirement: Activate a video that starts playing
As the setting for videos that start playing allows, by default muted or not, the content script SHALL activate a `<video>` when it sees it playing for the first time, and again after the video was paused or its media was replaced. A video that starts playing SHALL take over from the active one, including one the user clicked. A video that keeps playing, including through a buffering stall, SHALL NOT take over again; it SHALL turn on again, within about a second, only once no video of the tab is active, unless a click outside any video turned it off since it was last active. Pausing SHALL NOT deactivate a video.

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

#### Scenario: Ad gone while the video plays on
- **WHEN** video A is playing, an ad in the page or in an iframe starts playing and takes over, and the page then removes or hides the ad while A plays on
- **THEN** video A becomes the controlled video again

#### Scenario: Hidden and shown again
- **WHEN** the page hides the controlled video, or the iframe it is in, and shows it again while it plays on
- **THEN** it is off while hidden, and becomes the controlled video again once shown

#### Scenario: Ad gone after a click outside
- **WHEN** "You click outside the video" is on, a click outside turned off a video that plays on, and another video then plays and is removed
- **THEN** the first video stays off, unless the user had clicked it in the meantime

#### Scenario: Taken out and put back
- **WHEN** the page takes a playing video out of the document, which pauses it, and later puts it back and plays it
- **THEN** that video is activated, as one that started playing, also when another video is active

### Requirement: Video out of view setting
The "Video out of view" setting SHALL be stored in `chrome.storage.sync` as `video_out_of_view` of the `turn_off_when` group, off by default. When it is on, the controlled video SHALL turn off once no part of it is in view, and turn on again once part of it is back, whatever "Video playing" is set to. While it is on, a playing video SHALL turn on by itself only while part of it is in view. It SHALL stay off if meanwhile another video turned on, or the user clicked the page while "You click outside the video" was on. Every tab SHALL follow a change at once.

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

#### Scenario: Playing out of view
- **WHEN** the setting is on, a video in view is the controlled one, and a video below the visible part of the page starts playing
- **THEN** the video in view stays the controlled one, and the other turns on once scrolled into view

#### Scenario: Another playing video still in view
- **WHEN** the setting is on, videos A and B play in view, and the controlled one, A, goes out of view
- **THEN** video B becomes the controlled video
