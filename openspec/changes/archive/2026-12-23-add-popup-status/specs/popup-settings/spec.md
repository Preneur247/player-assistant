# Spec Delta

## ADDED Requirements

### Requirement: Status of the controlled video
When a video is turned on in the tab, the Status tab SHALL show its cover, title and site, whether it is playing or paused, and three rows: Time, as the current and the total time, Speed, and Volume. Each row SHALL have a bar filled by the value's share of the duration, the highest speed or the highest volume. A time the video does not know yet, or a live stream's total time, SHALL show as `--:--`.

#### Scenario: Video turned on
- **WHEN** a paused video at 0:12 of 1:00, at speed 1.5 and volume 40% is turned on, and the user opens the popup
- **THEN** Status shows the video's title and site, "Paused", Time `0:12 / 1:00`, Speed `1.5x` and Volume `40%`

#### Scenario: Playing
- **WHEN** the controlled video plays
- **THEN** Status shows "Playing"

### Requirement: Status layout
The cover SHALL fill a 16:9 box as wide as the tab, with the title and site over its bottom on a dark shade, and whether it is playing or paused at its top right. The site's icon SHALL take the same box, centered on gray, or the site's first letter when the icon does not load. The three rows SHALL share the height left below the cover, each with its label, bar and value centered on one line.

#### Scenario: Site icon in place of a thumbnail
- **WHEN** the controlled video's cover is the site's icon
- **THEN** the icon is in the box a thumbnail would fill, and the title and site are where they are over a thumbnail

### Requirement: Status updates while open
While the popup is open, the Status tab SHALL ask the tab for its status every 0.5 seconds and show the latest answer.

#### Scenario: Values follow the video
- **WHEN** the popup shows Status and the video's speed changes to 2
- **THEN** Speed shows `2x` within a second

### Requirement: Status without a controlled video
When no video is turned on in the tab, or the tab's page does not answer, the Status tab SHALL show, in its middle, "No video turned on", the line "Play or click a video to turn it on.", and a "How to use" button. Clicking the button SHALL open the Guide.

#### Scenario: No video turned on
- **WHEN** no video is turned on in the tab and the user opens the popup
- **THEN** Status shows "No video turned on" and the "How to use" button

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
The site, title and cover SHALL be read when the video turns on, and again only when its source or the page's media session metadata changes, or while it has no frame yet, not on every status request.

#### Scenario: Next video of a playlist
- **WHEN** the controlled video's source changes to another video
- **THEN** the next status gives the new video's title and cover

## MODIFIED Requirements

### Requirement: Status answer
A content script SHALL answer a status request (`ask`) sent to its tab with its controlled video's playback (current time, duration, speed, volume and whether it is paused) and details (see Video site and title, and Video cover, in the status answer). Only a frame with a controlled video SHALL answer.

#### Scenario: Frame with the controlled video
- **WHEN** a status request is sent to a tab whose controlled video is in an iframe, at 12 seconds of 60
- **THEN** that frame answers with a time of 12 and a duration of 60

#### Scenario: Frame without a controlled video
- **WHEN** the active tab has an iframe in which no video is on
- **THEN** that frame does not answer the status request

#### Scenario: Netflix without www
- **WHEN** a status request is sent to a tab on `https://netflix.com/watch/...` whose video is on
- **THEN** the Netflix content script answers with that video's status
