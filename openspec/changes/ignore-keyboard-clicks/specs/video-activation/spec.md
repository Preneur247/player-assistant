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
- **THEN** listeners are removed from video A, a deactivate message is sent, and video B becomes the controlled video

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
