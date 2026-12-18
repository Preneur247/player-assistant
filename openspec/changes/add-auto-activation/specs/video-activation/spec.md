# Spec Delta

## ADDED Requirements

### Requirement: Activate a video that starts playing
The content script SHALL activate a `<video>`, muted or not, when it sees it playing for the first time, and again after the video was paused or its media was replaced. A video that keeps playing, including through a buffering stall, SHALL NOT turn on again. A video that starts playing SHALL take over from the active one, including one the user clicked. Pausing SHALL NOT deactivate a video.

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

### Requirement: One controlled video per tab
When a frame activates a video, every other frame of the tab SHALL release its active video, so at most one video per tab is controlled. A frame releasing its video this way SHALL NOT report `action: off`, since the tab is still on.

#### Scenario: Video in an iframe takes over
- **WHEN** a video in the top page is active and a video inside an iframe of the same tab is activated
- **THEN** the top page's video is released, the shortcuts in the top page no longer act on it, and the toolbar icon stays on

#### Scenario: Videos playing in the top page and an iframe
- **WHEN** a video in the top page and a video in an iframe play at the same time and the iframe's started last
- **THEN** the iframe's video stays the controlled one while both keep playing

### Requirement: Release a video that is gone
When the page removes the active video from the document, or hides it so it is not rendered, the content script SHALL release it and report `action: off` without waiting for a key. A video scrolled out of view is not hidden.

#### Scenario: Active video removed
- **WHEN** the active video is removed from the page
- **THEN** the toolbar icon turns off and the keys do nothing

#### Scenario: Leaving the video's page on a single-page site
- **WHEN** the site changes the URL without loading a new page and hides the active video, as YouTube does when going from a watch page to its home page
- **THEN** the toolbar icon turns off without a key being pressed

#### Scenario: Video still shown after a URL change
- **WHEN** the site changes the URL without loading a new page and the active video is still shown
- **THEN** it stays the controlled video

### Requirement: Turn off on a click outside any video
A click that lands outside any video SHALL release the frame's active video and report `action: off`, so the toolbar icon shows whether the shortcuts work and the keys reach the page. A click inside a video, or a video that starts playing, SHALL turn it on again. A click inside a video includes one on an element holding exactly one video, such as a player's control bar.

#### Scenario: User clicks elsewhere on the page
- **WHEN** a video is active and the user clicks outside any video
- **THEN** the toolbar icon turns off and shortcut keys are passed through to the page untouched

#### Scenario: User clicks back on the video
- **WHEN** the user then clicks inside the video again
- **THEN** it is activated and the toolbar icon turns on

#### Scenario: A video starts playing after a click elsewhere
- **WHEN** the user clicked outside any video and a video then starts playing
- **THEN** that video is activated and shortcuts work without a click

## MODIFIED Requirements

### Requirement: Toolbar icon and popup reflect activation
When a video is activated, the content script SHALL send an `action: on` message to the background worker at once, which SHALL set the per-tab toolbar icon to the colored on icon and enable `popup.html` for that tab. When a video is deactivated, it SHALL send `action: off`, and the background worker SHALL restore the gray off icon and remove the popup for that tab.

#### Scenario: Activation updates the icon
- **WHEN** a video is activated in a tab
- **THEN** that tab's toolbar icon shows the "on" image and clicking the icon opens the popup

#### Scenario: Inactive tab has no popup
- **WHEN** no video has been activated in a tab
- **THEN** the toolbar icon shows the "off" image and clicking it opens no popup

### Requirement: Activate by clicking a video
Once the page has loaded, or at start if it already has, the content script SHALL listen for clicks (capture phase); clicks a page script makes, which the user did not, SHALL be ignored. On click it SHALL inspect the elements under the pointer and select a video when an element is a `<video>`, or contains exactly one `<video>` descendant, and the click coordinates fall inside that video's bounding rectangle. Selecting a different video than the current one SHALL deactivate the current one and activate the new one.

#### Scenario: First click on a video
- **WHEN** no video is active and the user clicks inside a video's bounds
- **THEN** that video becomes the controlled video and keyboard shortcuts are attached to it

#### Scenario: Click on a container wrapping a single video
- **WHEN** the topmost element under the pointer is an overlay that contains exactly one `<video>` and the click is inside that video's bounds
- **THEN** that video becomes the controlled video

#### Scenario: Switching to another video
- **WHEN** video A is active and the user clicks inside video B
- **THEN** listeners are removed from video A, a deactivate message is sent, and video B becomes the controlled video

#### Scenario: Clicking the already active video
- **WHEN** the user clicks inside the currently active video
- **THEN** the active video is unchanged

#### Scenario: Click made by the page
- **WHEN** a video is active and a page script clicks a button outside any video
- **THEN** the active video is unchanged

## REMOVED Requirements

### Requirement: Recover from a stuck buffer
**Reason**: Both seeks run at once, so the video ends where it was and never skips to the buffered data; nothing shows it ever helped, and sites that stream through their own player handle gaps themselves.
**Migration**: None.

### Requirement: Shortcuts only while the video is selected
**Reason**: A click outside any video now turns Player Assistant off, so the icon no longer stays on while the shortcuts are paused.
**Migration**: None; click the video, or play one, to turn it on again.
