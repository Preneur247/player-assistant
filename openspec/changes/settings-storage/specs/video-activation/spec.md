## MODIFIED Requirements

### Requirement: Turn off on a click outside any video
The "You click outside the video" setting SHALL be stored as `activation.turn_off_when.click_outside_video`, off by default. While it is on, a click outside any video, in any frame of the tab, SHALL release the active video and report `action: off`, so the keys reach the page. While it is off, such a click SHALL leave the video on. A click on an element holding exactly one video, such as a player's control bar, counts as inside it when it is within the video's bounds.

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

### Requirement: Video playing setting
The "Video playing" setting SHALL be stored as `activation.turn_on_when.video_playing`: `off`, `any` (Any Video, the default) or `sound` (With Sound). With `off`, a video that starts playing SHALL NOT turn on; with `sound`, only a video that is not muted and whose volume is above 0 SHALL. A video left off this way SHALL turn on once it meets the setting while still playing. Every tab SHALL follow a change at once. Clicking a video SHALL turn it on with every option.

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
The "Video out of view" setting SHALL be stored as `activation.turn_off_when.video_out_of_view`, off by default. When it is on, the controlled video SHALL turn off once no part of it is in view, and turn on again once part of it is back, whatever "Video playing" is set to. While it is on, a playing video SHALL turn on by itself only while part of it is in view. It SHALL stay off if meanwhile another video turned on, or the user clicked the page while "You click outside the video" was on. Every tab SHALL follow a change at once.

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
