# video-activation Specification

## Purpose
Decide which `<video>` element on a page Player Assistant controls, on regular sites and on Netflix, and show in the toolbar icon whether it controls one. Implemented by `extension/src/content/activation/` (turning a video on), which both sites' content scripts start, `extension/src/content/controls/active-video.ts` (the controlled video) and `extension/src/background/background.ts` (service worker).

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
From its start, while the page still loads, the content script SHALL listen for clicks (capture phase) and ignore those a page script makes. On a click it SHALL go through the elements under the pointer, topmost first, and select the first `<video>` that is one of them, or the only one inside one of them, and whose bounding rectangle holds the click. Selecting another video than the current one SHALL deactivate the current one and activate the new one.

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

### Requirement: Toolbar icon reflects activation
When a video is activated, the content script SHALL send an `action: on` message to the background worker at once, which SHALL set the per-tab toolbar icon to the colored on icon. When a video is deactivated, it SHALL send `action: off`, and the background worker SHALL restore the gray off icon for that tab. The popup SHALL open whether or not a video is activated (see `popup-settings`).

#### Scenario: Activation updates the icon
- **WHEN** a video is activated in a tab
- **THEN** that tab's toolbar icon shows the "on" image

#### Scenario: Inactive tab shows the off icon
- **WHEN** no video has been activated in a tab
- **THEN** the toolbar icon shows the "off" image, and clicking it still opens the popup

### Requirement: Video playing setting
The "Video playing" setting SHALL be stored in `chrome.storage.sync` as `video_playing` of the `turn_on_when` group: `off`, `any` (Any Video, the default) or `sound` (With Sound). With `off`, a video that starts playing SHALL NOT turn on; with `sound`, only a video that is not muted and whose volume is above 0 SHALL. A video left off this way SHALL turn on once it meets the setting while still playing. Every tab SHALL follow a change at once. Clicking a video SHALL turn it on with every option.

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
