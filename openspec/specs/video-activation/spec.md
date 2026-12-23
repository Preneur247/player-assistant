# video-activation Specification

## Purpose
Decide which `<video>` element on a page Player Assistant controls, on regular sites and on Netflix, and show in the toolbar icon whether it controls one. Implemented by `extension/src/content/activation.ts`, which both sites' content scripts start, and `extension/src/background/background.ts` (service worker).

## Requirements

### Requirement: Content script runs on all regular pages and frames
The extension SHALL inject the generic content script into every frame of pages matching `http://*/*`, `https://*/*` and `file:///*`, except pages under `https://*.netflix.com/*`, which use the Netflix integration instead.

#### Scenario: Video inside an iframe
- **WHEN** a page embeds a video player inside an iframe on a non-Netflix site
- **THEN** the content script is also running inside that iframe and can activate on that video

#### Scenario: Netflix page excluded
- **WHEN** the user opens any page under `https://*.netflix.com/`
- **THEN** the generic content script is not injected

### Requirement: Activate by clicking a video
After the page `load` event, the content script SHALL listen for clicks (capture phase). On click it SHALL inspect the elements under the pointer and select a video when an element is a `<video>`, or contains exactly one `<video>` descendant, and the click coordinates fall inside that video's bounding rectangle. Selecting a different video than the current one SHALL deactivate the current one and activate the new one.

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

### Requirement: Shortcuts only while the video is selected
The content script SHALL track whether the last click landed within a video. While the last click was outside any video, keyboard shortcuts SHALL be ignored, even though the previously active video stays attached.

#### Scenario: User clicks elsewhere on the page
- **WHEN** a video is active and the user clicks outside any video
- **THEN** subsequent shortcut keys are passed through to the page untouched

#### Scenario: User clicks back on the video
- **WHEN** the user then clicks inside the active video again
- **THEN** shortcuts work again

### Requirement: Toolbar icon and popup reflect activation
When a video is activated, the content script SHALL (after a 300 ms delay) send an `action: on` message to the background worker, which SHALL set the per-tab toolbar icon to `action_on.png` and enable `popup.html` for that tab. When a video is deactivated, it SHALL send `action: off`, and the background worker SHALL restore `action_off.png` and remove the popup for that tab.

#### Scenario: Activation updates the icon
- **WHEN** a video is activated in a tab
- **THEN** that tab's toolbar icon shows the "on" image and clicking the icon opens the popup

#### Scenario: Inactive tab has no popup
- **WHEN** no video has been activated in a tab
- **THEN** the toolbar icon shows the "off" image and clicking it opens no popup

### Requirement: Recover from a stuck buffer
While a video is active, on each `progress` event the content script SHALL check whether the first buffered range starts after the current playback position, and if so nudge `currentTime` to the buffered start and back to its original value to unstick playback.

#### Scenario: Playback position before buffered data
- **WHEN** a `progress` event fires and `buffered.start(0)` is greater than `currentTime`
- **THEN** the script re-assigns `currentTime` to trigger the player to resume
