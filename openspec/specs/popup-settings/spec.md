# popup-settings Specification

## Purpose
Toolbar popup, opened on every tab: a header, the Status, Settings and Support tabs and a footer with the version; the status the content scripts answer it with; and the settings, kept in `chrome.storage.sync`. Implemented by `extension/src/popup/` (`popup.html`, `popup.css`, `popup.ts`, a file for the header and each tab in `sections/`, and what they share in `utils/`), `extension/src/shared/settings.ts` (the settings), `extension/src/content/controls/status.ts` (the status) and `extension/src/background/background.ts` (moving the settings of older versions).

## Requirements

### Requirement: Popup on every tab
Clicking the toolbar icon SHALL open the popup on every tab, whether or not Player Assistant is on there.

#### Scenario: Tab where Player Assistant is off
- **WHEN** no video is on in the current tab and the user clicks the toolbar icon
- **THEN** the popup opens

#### Scenario: Tab where Player Assistant is on
- **WHEN** a video is on in the current tab and the user clicks the toolbar icon
- **THEN** the popup opens

### Requirement: Popup layout
The popup SHALL show, from top to bottom: a header with the extension's logo and the name "Player Assistant"; a row of three tabs of equal width, labeled Status, Settings and Support; the main area of the selected tab; and a footer with the version, as `v` followed by the manifest version, on the left and a `?` button on the right.

#### Scenario: Popup opened
- **WHEN** the user opens the popup of version 2.0.0
- **THEN** it shows the header with the logo and "Player Assistant", the Status, Settings and Support tabs, and a footer with `v2.0.0` on the left and a `?` button on the right

### Requirement: Tab selection
Exactly one tab SHALL be selected at a time, and only the selected tab's main area SHALL be shown. Status SHALL be selected when the popup opens. Clicking a tab SHALL select it.

#### Scenario: Popup opens on Status
- **WHEN** the user opens the popup
- **THEN** the Status tab is selected and its main area is shown

#### Scenario: Clicking another tab
- **WHEN** the popup shows Status and the user clicks Settings
- **THEN** Settings is selected and its main area is shown, and Status is no longer selected and its main area is hidden

### Requirement: Status answer
A content script SHALL answer a status request (`get_status`) sent to its tab with its controlled video's playback (current time, duration, speed, volume, whether it is muted and whether it is paused) and details (see Video site and title, and Video cover, in the status answer). Only a frame with a controlled video SHALL answer.

#### Scenario: Frame with the controlled video
- **WHEN** a status request is sent to a tab whose controlled video is in an iframe, at 12 seconds of 60
- **THEN** that frame answers with a time of 12 and a duration of 60

#### Scenario: Frame without a controlled video
- **WHEN** the active tab has an iframe in which no video is on
- **THEN** that frame does not answer the status request

#### Scenario: Netflix without www
- **WHEN** a status request is sent to a tab on `https://netflix.com/watch/...` whose video is on
- **THEN** the Netflix content script answers with that video's status

### Requirement: Guide opens from the ? button
Clicking the `?` button SHALL show the Guide in place of the tabs and their main areas, keeping the header and the footer, and clicking it again SHALL hide the Guide. The Guide SHALL have a "Back" button and the title "Guide"; clicking Back SHALL also hide it. Hiding the Guide SHALL show the tabs again, with the tab that was selected before still selected. While the Guide is shown, the `?` button SHALL look pressed and be marked pressed (`aria-pressed`).

#### Scenario: Opening the Guide
- **WHEN** the user clicks `?`
- **THEN** the Guide with the title "Guide" is shown, the tabs are hidden, and `?` is pressed

#### Scenario: Back to the tab selected before
- **WHEN** the user selects Settings, clicks `?`, then clicks Back
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

#### Scenario: Closing the Guide with ?
- **WHEN** the user selects Settings, clicks `?`, then clicks `?` again
- **THEN** the tabs are shown again with Settings selected, and `?` is not pressed

### Requirement: Guide content
The Guide SHALL have two sections. "How to use" SHALL give three numbered steps: "Pin to toolbar", saying the toolbar icon is red while on and gray while off; "Turn it on", saying it turns on by default when a video starts playing, that clicking a video turns it on or switches to it, and that it controls only one video at a time; and "Press any shortcut". "Shortcuts" SHALL list every shortcut with its keys, in the groups General and Netflix.

#### Scenario: How to use
- **WHEN** the user opens the Guide
- **THEN** it shows the steps "Pin to toolbar", "Turn it on" and "Press any shortcut", numbered 1 to 3
- **AND** "Turn it on" says "By default, it turns on when a video starts playing."

#### Scenario: Every shortcut listed
- **WHEN** the user opens the Guide
- **THEN** it shows the keys Space, A, D, Home, End, 0 to 9, Q, E, R, S, W, M, F, N and C

### Requirement: Guide amounts follow the shortcut steps
The amounts the Guide gives for seeking, speed and volume SHALL be the stored shortcut steps, or the defaults for any step not stored.

#### Scenario: Defaults
- **WHEN** no step is stored and the user opens the Guide
- **THEN** it gives 5 seconds, 0.25x and 10%

#### Scenario: Stored amounts
- **WHEN** the stored steps are 10 seconds, 0.5 and 20% and the user opens the Guide
- **THEN** it gives 10 seconds, 0.5x and 20%

### Requirement: Status of the controlled video
When a video is turned on in the tab, the Status tab SHALL show its cover, title and site, whether it is playing or paused, and three rows: Time, as the current and the total time, Speed, and Volume. Each row SHALL have a bar filled by the value's share of the duration, the highest speed or the highest volume. A time the video does not know yet, or a live stream's total time, SHALL show as `--:--`. The speed SHALL show with four decimals at most.

#### Scenario: Video turned on
- **WHEN** a paused video at 0:12 of 1:00, at speed 1.5 and volume 40% is turned on, and the user opens the popup
- **THEN** Status shows the video's title and site, "Paused", Time `0:12 / 1:00`, Speed `1.5x` and Volume `40%`

#### Scenario: Playing
- **WHEN** the controlled video plays
- **THEN** Status shows "Playing"

#### Scenario: Speed with a long decimal
- **WHEN** the site sets the video's speed to 0.7000000000000001
- **THEN** Speed shows `0.7x`

### Requirement: Status layout
The cover SHALL fill a 16:9 box as wide as the tab, with the title and site over its bottom on a dark shade, and whether it is playing or paused at its top right. The site's icon SHALL take the same box, centered on gray, or the site's first letter when the icon does not load. The three rows SHALL share the height left below the cover, each with its label and value on one line and its bar below them, as wide as the row whatever the length of the value.

#### Scenario: Site icon in place of a thumbnail
- **WHEN** the controlled video's cover is the site's icon
- **THEN** the icon is in the box a thumbnail would fill, and the title and site are where they are over a thumbnail

#### Scenario: Video of many hours
- **WHEN** the controlled video is at 23:00:00 of 23:59:59
- **THEN** the three bars are as wide as for a video of one minute

### Requirement: Status updates while open
While the popup is open, the Status tab SHALL ask the tab for its status every 0.5 seconds and show the latest answer.

#### Scenario: Values follow the video
- **WHEN** the popup shows Status and the video's speed changes to 2
- **THEN** Speed shows `2x` within a second

### Requirement: Status without a controlled video
When the tab runs a content script and no video is turned on in it, the Status tab SHALL show, in its middle, "No video turned on", the line "Play or click a video to turn it on.", and a "How to use" button. Clicking the button SHALL open the Guide.

#### Scenario: No video turned on
- **WHEN** no video is turned on in the tab and the user opens the popup
- **THEN** Status shows "No video turned on" and the "How to use" button

#### Scenario: Page without a video
- **WHEN** the user opens the popup on a regular page that has no video
- **THEN** Status shows "No video turned on"

#### Scenario: How to use
- **WHEN** the user clicks "How to use"
- **THEN** the Guide is shown

### Requirement: Video site and title in the status answer
The status a content script answers with SHALL include whether the video is paused, its site and its title. The site SHALL be the host name of the tab's page without a leading `www.`, the top page's for a video in an iframe. The title SHALL be the title the page gives the browser's media controls, else the frame's document title, else the site.

#### Scenario: Media controls title
- **WHEN** the page gives the browser's media controls the title "Sunset" and its video is turned on
- **THEN** the status gives the title "Sunset"

#### Scenario: Video in an iframe
- **WHEN** a video in an iframe of a page on `www.example.com` is turned on
- **THEN** the status gives the site `example.com`

### Requirement: Video cover in the status answer
The status SHALL include a cover: a thumbnail of the video, else the site's icon. The thumbnail SHALL be, in order, the largest artwork the page gives the browser's media controls, the video's poster, or the video's current frame unless the browser keeps it unreadable or it is all black, as protected videos are drawn. The site's icon SHALL be the icon the page declares, else the site's `/favicon.ico`, which a video in an iframe always uses.

#### Scenario: Media controls artwork
- **WHEN** the page gives the browser's media controls artwork in two sizes and its video is turned on
- **THEN** the status gives the larger artwork as the cover thumbnail

#### Scenario: Poster
- **WHEN** a video with a poster and no media controls artwork is turned on
- **THEN** the status gives the poster as the cover thumbnail

#### Scenario: No thumbnail
- **WHEN** a video with no artwork, no poster and no frame to capture is turned on
- **THEN** the status gives the site's icon as the cover

### Requirement: Video details read once per source
The site, title and cover SHALL be read on the first status request for a video, and again only when its source or the page's media session metadata changes, or while it has no frame yet, not on every status request.

#### Scenario: Next video of a playlist
- **WHEN** the controlled video's source changes to another video
- **THEN** the next status gives the new video's title and cover

### Requirement: Settings layout
The Settings tab SHALL show three sections: "Shortcut steps", "Turn on when" and "Turn off when". "Shortcut steps" SHALL have Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and a "Reset to defaults" button.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** it shows the shortcut steps 5, 0.25 and 10, the menu showing Any Video, and "Video out of view" off

### Requirement: Turn on and Turn off controls
"Turn on when" SHALL have "You click a video", a switch that is on and cannot be changed, and "Video playing", a menu button showing the chosen option among Off, Any Video and With Sound. "Turn off when" SHALL have "You click outside the video" and "Video out of view", switches that turn on and off when clicked and show the stored setting.

#### Scenario: Switches
- **WHEN** nothing is stored and the user clicks "You click a video", "You click outside the video" and "Video out of view"
- **THEN** "You click a video" stays on, "You click outside the video" and "Video out of view" are saved as on

### Requirement: Shortcut step fields
The shortcut step fields SHALL show the stored shortcut steps, or the defaults for those not stored. The popup SHALL save a field's value when the user presses Enter in it or leaves it, with the checks of Shortcut step checks, and then show the saved value; input that fails the checks SHALL put the current value back and save nothing. Content scripts SHALL pick up a saved shortcut step from the storage change, and the Guide's amounts SHALL show it.

#### Scenario: Typed shortcut step
- **WHEN** the user types `12` in the Time field and presses Enter
- **THEN** the time step is saved as 12, and D seeks 12 seconds in every tab with a video turned on

#### Scenario: Leaving the field
- **WHEN** the user types `0.5` in the Speed field and moves to another control
- **THEN** the speed step is saved as 0.5

### Requirement: Shortcut step checks
A shortcut step typed in a field SHALL be digits with at most one decimal point; any other text, such as `1e-7`, SHALL be rejected. A volume step SHALL be rounded to a whole percent. A number whose text is longer than 5 characters, or that is below the minimum (time 0.001, speed 0.001, volume 1), SHALL be rejected; a number above the maximum (time 99999, speed 16, volume 100) SHALL be saved as the maximum.

#### Scenario: Above the maximum
- **WHEN** the user enters `17` for Speed
- **THEN** the field shows `16` and the speed step is saved as 16

#### Scenario: Fractional volume
- **WHEN** the user enters `5.5` for Volume
- **THEN** the field shows `6` and the volume step is saved as 6

#### Scenario: Unusable input
- **WHEN** the stored time step is 7 and the user enters `0`, `-1`, `abc`, `12abc`, `1e-7`, `0.0000001`, nothing, or `123456` for Time
- **THEN** the field shows `7` again and nothing is saved

#### Scenario: Smallest step typed
- **WHEN** the user enters `0.001` for Speed
- **THEN** the speed step is saved as 0.001

### Requirement: Shortcut step buttons
The + button SHALL raise a shortcut step to the next multiple of 5 seconds, 0.25x or 5% above it, and the − button SHALL lower it to the next one below it. Below 5 seconds, 0.25x or 5%, they SHALL change the step's first digit other than 0 by one instead, − going from a 1 to a 9 in the next decimal place, and + going no further than that amount. The buttons SHALL save the step with the checks of Shortcut step checks; a button that leaves the step as it is SHALL save nothing.

#### Scenario: Plus and minus
- **WHEN** the shortcut steps are the defaults and the user clicks + for Time, + for Speed and − for Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Plus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks + for each
- **THEN** they become 10, 0.5 and 15, and are saved

#### Scenario: Minus between two multiples
- **WHEN** the shortcut steps are 6, 0.3 and 12 and the user clicks − for each
- **THEN** they become 5, 0.25 and 10, and are saved

#### Scenario: Small steps
- **WHEN** the Speed step is 0.25 and the user clicks − three times, then + three times
- **THEN** it becomes 0.2, 0.1 and 0.09, then 0.1, 0.2 and 0.25

#### Scenario: Smallest step
- **WHEN** the Time step is 0.001, or the Volume step 1, and the user clicks −
- **THEN** it stays as it is and nothing is saved

### Requirement: Reset to defaults
"Reset to defaults" SHALL save the default shortcut steps, 5 seconds, 0.25x and 10%, and show them.

#### Scenario: Reset
- **WHEN** the stored shortcut steps are 12, 0.5 and 25 and the user clicks "Reset to defaults"
- **THEN** the fields show 5, 0.25 and 10, and those are stored

### Requirement: Settings menu
Clicking the menu button of "Video playing" SHALL open a menu of Off, Any Video and With Sound, with a check mark on the chosen one. The button SHALL show the stored option. Choosing an option SHALL save it, close the menu and show it on the button; Escape, a click outside the menu or moving the focus out of it SHALL close it without a change. Choosing an option or Escape SHALL return focus to the menu button.

#### Scenario: Choosing With Sound
- **WHEN** the user opens the menu and clicks With Sound
- **THEN** the menu closes, the button shows With Sound, and With Sound is saved

#### Scenario: Marked for screen readers
- **WHEN** the user opens the menu
- **THEN** the button is marked as opening a menu, and as expanded until the menu closes

#### Scenario: Escape
- **WHEN** the user opens the menu and presses Escape
- **THEN** the menu closes and the button still shows Any Video

### Requirement: Shortcut step storage
The shortcut steps SHALL be stored in the `steps` group as `time` (seconds, default 5), `speed` (default 0.25) and `volume` (whole percent, default 10).

#### Scenario: Fresh install
- **WHEN** nothing is stored
- **THEN** the shortcuts step by 5 seconds, 0.25x and 10%

### Requirement: Support layout
The Support tab SHALL show a card with "Enjoying Player Assistant?", "It's free and open source. A small tip keeps it going." and a "Support me on Ko-fi" button with Ko-fi's cup, then "Other ways to help" with Send feedback, Share Player Assistant with friends, Rate it on the Chrome Web Store and Star it on GitHub, in that order. The rows SHALL share the height below the card, so the tab fills the popup without scrolling.

#### Scenario: Support opened
- **WHEN** the user selects Support
- **THEN** the card and the four rows show, in that order, and the tab does not scroll

### Requirement: Support links
Rate it on the Chrome Web Store SHALL open the extension's reviews on the Chrome Web Store, Star it on GitHub its repository, and Support me on Ko-fi the Ko-fi tip panel, each in a new tab.

#### Scenario: Rate
- **WHEN** the user clicks Rate it on the Chrome Web Store
- **THEN** the extension's reviews open in a new tab

### Requirement: Sharing the store link
Share Player Assistant with friends SHALL copy the extension's Chrome Web Store link and show "Link copied" in place of its label for two seconds.

#### Scenario: Share
- **WHEN** the user clicks Share Player Assistant with friends
- **THEN** the store link is copied and the row reads "Link copied"

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line per Settings section in the tab's words, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video" and "Turn off when: You click outside the video: off · Video out of view: off".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound" and "Turn off when: You click outside the video: off · Video out of view: off"

### Requirement: Scrolling a shortcut step
Scrolling up over a shortcut step's field or its − and + buttons SHALL change that step as + does, and scrolling down as − does, with the checks of Shortcut step checks. The step SHALL change once when a scroll starts, then once for every 60 pixels scrolled, at most once per wheel event. Scrolling elsewhere in Settings SHALL change no step.

#### Scenario: Scrolling up and down
- **WHEN** the shortcut steps are the defaults and the user scrolls a mouse wheel one notch up over Time and Speed, and one notch down over Volume
- **THEN** they become 10, 0.5 and 5, and are saved

#### Scenario: Small movements of a trackpad
- **WHEN** the Time step is 5 and the user scrolls up in small movements without stopping
- **THEN** it becomes 10 at the first movement, and 15 once 60 more pixels are scrolled

#### Scenario: Smallest and largest step
- **WHEN** the Volume step is 1 and the user scrolls down, or it is 100 and the user scrolls up
- **THEN** it stays 1, or 100

### Requirement: Saving a scrolled shortcut step
The field and the Guide's amounts SHALL show a scrolled step at once. It SHALL be saved once the scroll has stopped for 200 ms, or when the popup closes before that; a scroll that changes nothing SHALL save nothing. A value being typed in a field SHALL be saved before the scroll changes a step.

#### Scenario: Saved once
- **WHEN** the user scrolls Volume from 10 to 40 without stopping
- **THEN** the field shows every step on the way, and only 40 is saved

#### Scenario: Popup closed right after scrolling
- **WHEN** the user scrolls Time to 10 and closes the popup at once
- **THEN** the saved time step is 10

#### Scenario: Typed value not saved yet
- **WHEN** the user types `12` in the Time field and scrolls up one notch over it
- **THEN** it becomes 15

### Requirement: Setting groups
The settings SHALL be stored in `chrome.storage.sync` in one group for each section of the Settings tab: `steps` (Shortcut steps), `turn_on_when` (Turn on when) and `turn_off_when` (Turn off when). Saving a setting SHALL save its whole group and leave the other groups as they are. A setting its stored group lacks, such as one a newer version adds, SHALL have its default.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `steps` is stored with a time step of 12 and the default speed and volume steps, and no other group is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is off, its default

### Requirement: Clicking a video always turns it on
The `turn_on_when` group SHALL hold `click_video`, for "You click a video", which is always true. The popup SHALL NOT let the user change it.

#### Scenario: Another setting of its group saved
- **WHEN** nothing is stored and the user chooses With Sound for "Video playing"
- **THEN** `turn_on_when` is stored with `click_video` true and `video_playing` `sound`, and "You click a video" stays on and cannot be changed

### Requirement: Moving the settings of older versions
When the extension is updated or installed, every setting an older version stored SHALL move to its group in `chrome.storage.sync`, and its old key SHALL be removed. Version 2.0.0 stored each setting under a key of its own in `chrome.storage.sync`: `time_step`, `speed_step`, `volume_step`, `auto_activation`, `off_click_outside` and `off_out_of_view`. Versions before it stored the steps in `chrome.storage.local`, as `time_offset`, `speed_offset` and `volume_offset`.

#### Scenario: Update from 2.0.0
- **WHEN** sync storage has `time_step` 8 and `off_out_of_view` true, and the extension is updated
- **THEN** `steps` has a `time` of 8, `turn_off_when` has `video_out_of_view` true, and the old keys are gone

#### Scenario: Update from before 2.0.0
- **WHEN** the local `time_offset` is 8 and `volume_offset` is 20, and the extension is updated
- **THEN** `steps` in sync storage has a `time` of 8 and a `volume` of 20, and local storage is empty

#### Scenario: New computer
- **WHEN** the extension is installed on a new computer, to which Chrome has synced a `time_step` of 8 from one with 2.0.0
- **THEN** `steps` has a `time` of 8, and `time_step` is gone

### Requirement: Which older setting is kept
A setting its group already holds, as saved on another computer, SHALL be kept, and one stored by 2.0.0 SHALL be preferred to one stored before it. A `volume_offset` below 1 SHALL be treated as a fraction saved by an even older version and dropped, so the default applies.

#### Scenario: Old volume fraction
- **WHEN** the local `volume_offset` is 0.05 and the extension is updated
- **THEN** no volume step is stored, and the volume steps by the default 10%

#### Scenario: Setting already in its group
- **WHEN** `steps` in sync storage has a `time` of 15, an old `time_step` is 8, and the extension is updated
- **THEN** the time step stays 15

### Requirement: Shortcut step feedback
When a shortcut step is saved, from its field, its buttons or a scroll over it, it SHALL show a green border and a ✓ in place of its unit for about a second; "Reset to defaults" SHALL show it on all three. When a typed value is rejected, or a button leaves the step as it is, it SHALL shake once with a red border and red digits, or only turn red when the user's system asks for reduced motion. A scroll SHALL show it once, when it ends, and nothing when it changed no step.

#### Scenario: Saved
- **WHEN** the user enters `0.5` for Speed, or clicks + for it
- **THEN** Speed shows a green border and a ✓ for a moment, then its unit again

#### Scenario: Reset
- **WHEN** the user clicks "Reset to defaults"
- **THEN** Time, Speed and Volume all show a green border and a ✓ for a moment

#### Scenario: Rejected input
- **WHEN** the user enters `1e-7` for Speed
- **THEN** Speed shakes with a red border, showing the current value

#### Scenario: Button at the smallest step
- **WHEN** the Volume step is 1 and the user clicks −
- **THEN** Volume shakes with a red border, and nothing is saved

### Requirement: Status on a page Player Assistant does not run on
When no frame of the tab runs a content script, as on a page opened before the extension was installed or updated and on Chrome's own pages, the Status tab SHALL show, in its middle, a reload icon, "Not available on this page", the line "Try loading this page again.", and a "Reload page" button. Clicking the icon or the button SHALL reload the tab.

#### Scenario: Chrome's own page
- **WHEN** the user opens the popup on `chrome://version`
- **THEN** Status shows "Not available on this page" and "Try loading this page again.", and not "No video turned on"

#### Scenario: Page opened before the install, then reloaded
- **WHEN** a page was open before the extension was installed, and the user opens the popup there
- **THEN** Status shows "Not available on this page", and "No video turned on" once the page is reloaded

#### Scenario: Reload
- **WHEN** Status shows "Not available on this page" and the user clicks the reload icon or "Reload page"
- **THEN** the tab reloads

### Requirement: Refused saves
The popup SHALL show a changed setting at once, and a shortcut step as saved only once Chrome has stored it. When Chrome refuses to store a setting, the Settings tab and the Guide SHALL show the stored settings again, and the shortcut steps being saved SHALL show as refused.

#### Scenario: Step not stored
- **WHEN** the stored time step is 7, Chrome refuses to save, and the user clicks + for Time
- **THEN** Time shakes with a red border and shows `7` again

#### Scenario: Switch or menu not stored
- **WHEN** Chrome refuses to save and the user turns on "Video out of view", or chooses Off for "Video playing"
- **THEN** the switch is off again, or the menu button shows the stored option again

### Requirement: Popup in less height than its own
When Chrome gives the popup less height than its own 540 pixels, as with a default zoom of 125% or more, the popup SHALL take the height there is, down to 300 pixels: the header, the tabs and the footer SHALL stay in sight, and the main area or the Guide SHALL scroll between them, down to its end. The rows of Status and Support SHALL keep a readable height instead of being squeezed.

#### Scenario: Default zoom of 125% or 150%
- **WHEN** Chrome's default zoom is 125% or 150% and the user opens the popup
- **THEN** the footer with the version and the `?` button is in sight on every tab and in the Guide

#### Scenario: Scrolling to the end
- **WHEN** Chrome's default zoom is 150% and the user scrolls down Settings, Support or the Guide
- **THEN** its last row comes into sight above the footer

#### Scenario: Default zoom of 100%
- **WHEN** Chrome's default zoom is 100% and the user opens the popup
- **THEN** the popup is 540 pixels high

### Requirement: Volume of a muted video
While the controlled video is muted, the Status tab's Volume row SHALL show "Muted" with an empty bar in place of the video's volume.

#### Scenario: Muting and unmuting
- **WHEN** the popup shows Status, and a video at volume 40% is muted, then unmuted
- **THEN** Volume shows `Muted` with an empty bar, then `40%` again
