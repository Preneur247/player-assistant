## MODIFIED Requirements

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
