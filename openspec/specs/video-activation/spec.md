# video-activation Specification

## Purpose
Decide which `<video>` element on a page Player Assistant controls, on regular sites and on Netflix, and show in the toolbar icon whether it controls one. Implemented by `extension/src/content/activation/` (turning a video on), which both sites' content scripts start, `extension/src/content/controls/active-video.ts` (the controlled video), `extension/src/content/utils/` (finding shadow roots) and `extension/src/background/background.ts` (service worker).

## Requirements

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

### Requirement: One controlled video per tab
When a frame activates a video, every other frame of the tab SHALL release a video it activated earlier, so at most one video per tab is controlled: the one activated last. Each activation SHALL carry its time, later than any the frame has heard of in the tab; of two with the same time, one SHALL always count as the later. A frame releasing its video this way SHALL NOT report `action: off`, since the tab is still on.

#### Scenario: Video in an iframe takes over
- **WHEN** a video in the top page is active and a video inside an iframe of the same tab is activated
- **THEN** the top page's video is released, the shortcuts in the top page no longer act on it, and the toolbar icon stays on

#### Scenario: Videos playing in the top page and an iframe
- **WHEN** a video in the top page and a video in an iframe play at the same time and the iframe's started last
- **THEN** the iframe's video stays the controlled one while both keep playing

#### Scenario: Videos starting together
- **WHEN** videos in two frames start playing at the same moment, each before its frame hears of the other
- **THEN** exactly one of them is the controlled video, and the toolbar icon is on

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

### Requirement: Toolbar icon reflects activation
When a video is activated, the content script SHALL send an `action: on` message to the background worker at once, which SHALL set the per-tab toolbar icon to the colored on icon. When a video is deactivated, it SHALL send `action: off`, and the background worker SHALL restore the gray off icon for that tab, unless another frame of the tab has turned on since. The background worker SHALL change a tab's icon one change at a time, starting each once Chrome has finished the one before. The popup SHALL open whether or not a video is activated (see `popup-settings`).

#### Scenario: Activation updates the icon
- **WHEN** a video is activated in a tab
- **THEN** that tab's toolbar icon shows the "on" image

#### Scenario: Inactive tab shows the off icon
- **WHEN** no video has been activated in a tab
- **THEN** the toolbar icon shows the "off" image, and clicking it still opens the popup

#### Scenario: Switching to another video on the page
- **WHEN** a video is on and the user clicks another video on the page
- **THEN** the toolbar icon ends on the "on" image, however long Chrome takes for each change

#### Scenario: Off report arriving late
- **WHEN** a video in an iframe turns on, and the off report of the page's video arrives after its on report
- **THEN** the toolbar icon stays on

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

### Requirement: Toolbar icon when a page goes away or comes back
When the page of a frame with a controlled video goes away, the content script SHALL report `action: off`. When the browser shows a page it kept in its back/forward cache and the page's video is still controlled, the content script SHALL report `action: on`.

#### Scenario: Iframe removed
- **WHEN** the controlled video is in an iframe and the page removes the iframe
- **THEN** the toolbar icon turns off

#### Scenario: Iframe loads another page
- **WHEN** the controlled video is in an iframe and the iframe loads a page without a video
- **THEN** the toolbar icon turns off

#### Scenario: Back to a kept page
- **WHEN** a video is on, the user opens another page in the tab and goes back, and the browser kept the video's page
- **THEN** the toolbar icon is on and the shortcuts act on the video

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

### Requirement: Playing a video inside a shadow root
A `<video>` that plays inside an open shadow root SHALL turn on by the same rules as one in the page, in any frame, including when shadow roots are nested or the page adds one later. The content script SHALL be told of a new shadow root once a video in it plays, or at once for one the page adds with `setHTMLUnsafe`, and SHALL NOT look through the page for new ones at intervals. What the page itself gets from the functions that make a shadow root SHALL NOT change.

#### Scenario: Video in a web component
- **WHEN** no video is active and a video inside a web component's shadow root starts playing, as on Reddit
- **THEN** that video becomes the controlled video and the toolbar icon turns on

#### Scenario: Nested shadow roots
- **WHEN** a video plays inside a shadow root within another
- **THEN** that video becomes the controlled video

#### Scenario: Added later
- **WHEN** the page adds a shadow root, to a new or an existing element, after it has loaded, and a video in it plays
- **THEN** that video becomes the controlled video

#### Scenario: Put in the page while it plays
- **WHEN** a video plays inside a shadow root of an element that is not in the page yet, and the page then adds the element
- **THEN** that video becomes the controlled video

#### Scenario: Declared in HTML
- **WHEN** the page's HTML declares a shadow root with a video that plays by itself, or the page adds such HTML later with `setHTMLUnsafe`
- **THEN** that video becomes the controlled video

#### Scenario: Shadow root inside an iframe
- **WHEN** a video plays inside a shadow root of a page in an iframe
- **THEN** that video becomes the controlled video

#### Scenario: Still playing after a click outside
- **WHEN** "You click outside the video" is on, a video inside a shadow root plays and the user clicks outside it
- **THEN** it stays off while it keeps playing, and turns on once it is paused and played again

#### Scenario: Setting changed while it plays
- **WHEN** the setting is Off, a video inside a shadow root plays, and the user changes the setting to Any Video
- **THEN** that video becomes the controlled video

### Requirement: Closed shadow roots
A `<video>` inside a closed shadow root SHALL turn on by playing and by a click, by the same rules as one inside an open shadow root, also when open and closed shadow roots are nested in each other or the page declares them in its HTML. An iframe inside a closed shadow root SHALL be treated as one elsewhere in the page.

#### Scenario: Playing in a closed shadow root
- **WHEN** no video is active and a video inside a closed shadow root starts playing
- **THEN** that video becomes the controlled video

#### Scenario: Click in a closed shadow root
- **WHEN** no video is active and the user clicks a video inside a closed shadow root, or an element drawn over it
- **THEN** that video becomes the controlled video and the shortcuts act on it

#### Scenario: Declared in HTML
- **WHEN** the page's HTML declares a closed shadow root with a video, and the video plays or the user clicks it
- **THEN** that video becomes the controlled video

#### Scenario: Iframe in a closed shadow root
- **WHEN** a video is in an iframe inside a closed shadow root, the page draws an element over the iframe, and the user clicks that element where the video is
- **THEN** that video becomes the controlled video
