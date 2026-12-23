# Spec Delta

## ADDED Requirements

### Requirement: Start before the page's own scripts
The content scripts SHALL start at `document_start`, on regular sites and on Netflix, so that their listeners on `window` receive each key and click before any of the page's.

#### Scenario: Site stops keys from its first script on
- **WHEN** a video is active and the page's first script added a capture listener on `window` that stops every key
- **THEN** the shortcuts still work

#### Scenario: Video playing while the page still loads
- **WHEN** a video starts playing before the page has finished loading
- **THEN** that video is activated without waiting for the page

### Requirement: Video playing while hidden
A video that plays while the page hides it, so it is not rendered, SHALL NOT be activated until it is shown. A video scrolled out of view is not hidden.

#### Scenario: Shown after it started playing
- **WHEN** a page hides its video while loading, the video starts playing, and the page then shows it
- **THEN** that video is activated once it is shown

## MODIFIED Requirements

### Requirement: Activate by clicking a video
From its start, while the page still loads, the content script SHALL listen for clicks (capture phase); clicks a page script makes, which the user did not, SHALL be ignored. On click it SHALL inspect the elements under the pointer and select a video when an element is a `<video>`, or contains exactly one `<video>` descendant, and the click coordinates fall inside that video's bounding rectangle. Selecting a different video than the current one SHALL deactivate the current one and activate the new one.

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
