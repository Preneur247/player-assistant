# keyboard-shortcuts Specification

## Purpose
Give every HTML5 video player the same set of keyboard shortcuts. Applies to the active video on regular (non-Netflix) pages and is implemented by `extension/src/content/generic.ts`. Netflix behaves differently and is described in the `netflix-integration` spec.

## Requirements

### Requirement: Shortcut gating
The content script SHALL handle `keydown` on `window` in the capture phase only while a video is active and the last click was inside a video. It SHALL ignore the key when any of Ctrl, Alt, Shift or Meta is held, or when the event target is an `<input>` or a `contenteditable="true"` element.

#### Scenario: Typing in a text field
- **WHEN** a video is active and the user types `d` into a search box
- **THEN** the video does not seek and the character is typed normally

#### Scenario: Modifier held
- **WHEN** the user presses Ctrl+D
- **THEN** Player Assistant takes no action

### Requirement: Seek by offset
`D` SHALL move `currentTime` forward by the time offset and `A` SHALL move it backward by the time offset (seconds, default 5). Both SHALL stop further propagation of the event.

#### Scenario: Skip forward
- **WHEN** the time offset is 5 and the user presses `d` at 00:10
- **THEN** the video is at 00:15

### Requirement: Playback speed control
`E` SHALL increase and `Q` SHALL decrease `playbackRate` by the speed offset (default 0.25), clamped to the range 0–16. `R` SHALL reset `playbackRate` to 1. All three SHALL stop further propagation.

#### Scenario: Speed clamped at the maximum
- **WHEN** the playback rate is 15.9, the speed offset is 0.25 and the user presses `e`
- **THEN** the playback rate becomes 16

#### Scenario: Reset speed
- **WHEN** the user presses `r`
- **THEN** the playback rate becomes 1.0

### Requirement: Volume control
`W` SHALL increase and `S` SHALL decrease `volume` by the volume offset (default 0.10), rounded to two decimals and clamped to 0–1. If the video is muted, adjusting volume SHALL unmute it first. Both SHALL stop further propagation.

#### Scenario: Volume up while muted
- **WHEN** the video is muted at volume 0.5 and the user presses `w`
- **THEN** the video is unmuted and the volume becomes 0.6

### Requirement: Deferred toggles avoid double toggling
`Space` (play/pause), `F` (fullscreen) and `M` (mute) SHALL be performed after a 300 ms delay. If the site's own player already produced the matching state change within that delay (`play`/`pause`, `fullscreenchange`/`webkitfullscreenchange`, or `volumechange`), the pending action SHALL be cancelled. `Space` SHALL also prevent the default page scroll.

#### Scenario: Site has no native space shortcut
- **WHEN** the video is playing, the site ignores `Space`, and the user presses `Space`
- **THEN** after 300 ms the video is paused and the page does not scroll

#### Scenario: Site already handles space
- **WHEN** the site's own handler pauses the video right after `Space` is pressed
- **THEN** Player Assistant cancels its pending toggle and the video stays paused

#### Scenario: Fullscreen toggle
- **WHEN** the page is not fullscreen and the user presses `f`
- **THEN** after 300 ms the active video requests fullscreen; pressing `f` while fullscreen exits fullscreen

### Requirement: Jump to start, end and percentage
`Home` SHALL seek to 0 and `End` SHALL seek to the duration, both preventing the default page scroll and stopping propagation. Digit keys `0`–`9` SHALL seek to 0%–90% of the duration.

#### Scenario: Jump to 30%
- **WHEN** the video is 10 minutes long and the user presses `3`
- **THEN** the video seeks to 03:00

#### Scenario: Home does not scroll the page
- **WHEN** the user presses `Home`
- **THEN** the video seeks to the beginning and the page does not scroll to the top
