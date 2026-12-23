# keyboard-shortcuts Specification

## Purpose
Give every HTML5 video player the same set of keyboard shortcuts for its active video. Implemented by `extension/src/content/shortcuts.ts`, which reads the keys and runs their actions on every site, and `extension/src/content/generic.ts`, the player of regular (non-Netflix) sites. Where Netflix behaves differently, the `netflix-integration` spec applies instead.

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
`W` SHALL increase and `S` SHALL decrease the volume by the volume offset (whole percent, default 10). The current volume SHALL be taken in whole percent, and the result clamped to 0–100%. If the video is muted, adjusting volume SHALL unmute it first. Both SHALL stop further propagation.

#### Scenario: Volume up while muted
- **WHEN** the video is muted at volume 0.5 and the user presses `w`
- **THEN** the video is unmuted and the volume becomes 0.6

#### Scenario: Volume clamped at the maximum
- **WHEN** the volume is 0.95, the volume offset is 10 and the user presses `w`
- **THEN** the volume becomes 1.0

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
`Home` SHALL seek to 0 and `End` SHALL seek to the duration, both preventing the default page scroll and stopping propagation. The number keys `0`–`9` SHALL seek to 0%–90% of the duration. A number key is recognized by its position, on the top row or on the numeric keypad, so it works whatever character the keyboard layout gives it.

#### Scenario: Jump to 30%
- **WHEN** the video is 10 minutes long and the user presses `3`
- **THEN** the video seeks to 03:00

#### Scenario: Numeric keypad
- **WHEN** the video is 10 minutes long and the user presses `7` on the numeric keypad
- **THEN** the video seeks to 07:00

#### Scenario: Layout where the top row types symbols
- **WHEN** the video is 10 minutes long and, on a French AZERTY keyboard, the user presses the top-row key marked `3` without Shift, which types `"`
- **THEN** the video seeks to 03:00

#### Scenario: Home does not scroll the page
- **WHEN** the user presses `Home`
- **THEN** the video seeks to the beginning and the page does not scroll to the top

### Requirement: Offsets follow storage
The content script SHALL read the time, speed and volume offsets from `chrome.storage.local` when it starts and again whenever that storage changes, using the default for any offset that is not stored (5 s, 0.25, 10%).

#### Scenario: Offset saved in the popup
- **WHEN** the user saves a speed offset of 0.5 while a video tab is open
- **THEN** `e` on that tab raises `playbackRate` by 0.5 without reloading the page

#### Scenario: Stored offset removed
- **WHEN** a stored `volume_offset` is removed
- **THEN** `w`/`s` change the volume by the default 10%
