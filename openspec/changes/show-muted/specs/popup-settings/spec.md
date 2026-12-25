## ADDED Requirements

### Requirement: Volume of a muted video
While the controlled video is muted, the Status tab's Volume row SHALL show "Muted" with an empty bar in place of the video's volume.

#### Scenario: Muting and unmuting
- **WHEN** the popup shows Status, and a video at volume 40% is muted, then unmuted
- **THEN** Volume shows `Muted` with an empty bar, then `40%` again

## MODIFIED Requirements

### Requirement: Status answer
A content script SHALL answer a status request (`ask`) sent to its tab with its controlled video's playback (current time, duration, speed, volume, whether it is muted and whether it is paused) and details (see Video site and title, and Video cover, in the status answer). Only a frame with a controlled video SHALL answer.

#### Scenario: Frame with the controlled video
- **WHEN** a status request is sent to a tab whose controlled video is in an iframe, at 12 seconds of 60
- **THEN** that frame answers with a time of 12 and a duration of 60

#### Scenario: Frame without a controlled video
- **WHEN** the active tab has an iframe in which no video is on
- **THEN** that frame does not answer the status request

#### Scenario: Netflix without www
- **WHEN** a status request is sent to a tab on `https://netflix.com/watch/...` whose video is on
- **THEN** the Netflix content script answers with that video's status
