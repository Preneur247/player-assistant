# keyboard-shortcuts Specification

## Purpose
Give every HTML5 video player the same set of keyboard shortcuts for its active video. Implemented by `extension/src/content/controls/`: `shortcuts.ts` reads the keys on every site, `active-video.ts` passes them to the frame that has the video, `players/player.ts` runs their actions, and `players/html5-player.ts` is the player of regular (non-Netflix) sites. Where Netflix behaves differently, the `netflix-integration` spec applies instead.

## Requirements

### Requirement: Shortcut gating
The content scripts, on regular sites and on Netflix, SHALL handle `keydown` on `window` in the capture phase only while a video is active. They SHALL ignore the key when any of Ctrl, Alt, Shift or Meta is held, while an input method is composing text, or when the key goes to a place for entering text: an `<input>` other than a slider (`type="range"`), a `<textarea>` or `<select>`, an editable element or one inside it, or an element marked as a text box, including one inside a page component's shadow tree, open or closed.

#### Scenario: Typing in a text field
- **WHEN** a video is active and the user types `d` into a search box
- **THEN** the video does not seek and the character is typed normally

#### Scenario: Typing in a comment box
- **WHEN** a video is active and the user types `d`, Space and Enter into a multi-line comment box or into text inside an editable element
- **THEN** the video does not change and the text is typed normally

#### Scenario: Typing on Netflix
- **WHEN** a Netflix video is active and the user types `s` into Netflix's search box
- **THEN** the volume does not change and the character is typed normally

#### Scenario: Modifier held
- **WHEN** the user presses Ctrl+D
- **THEN** Player Assistant takes no action

#### Scenario: Typing in a closed shadow root
- **WHEN** a video is active and the user types `d` into a text field inside a closed shadow root
- **THEN** the video does not seek and the character is typed normally

#### Scenario: Slider with the focus
- **WHEN** a video is active, the user clicks the player's progress bar, a slider input, and presses `d`
- **THEN** the video seeks forward by the time step

#### Scenario: Arrow key on a slider
- **WHEN** a video is active, a slider input has the focus and the user presses an arrow key
- **THEN** Player Assistant takes no action and the slider moves

### Requirement: Seek by the time step
`D` SHALL move `currentTime` forward by the time step and `A` SHALL move it backward by the time step (seconds, default 5). Both SHALL stop further propagation of the event.

#### Scenario: Skip forward
- **WHEN** the time step is 5 and the user presses `d` at 00:10
- **THEN** the video is at 00:15

### Requirement: Playback speed control
`E` SHALL increase and `Q` SHALL decrease `playbackRate` by the speed step (default 0.25), clamped to the range 0–16. The result SHALL be rounded to four decimals, so it is the exact decimal one, without a binary rounding error. When it lies between 0 and 0.0625, speeds Chrome refuses, `Q` SHALL set 0 and `E` 0.0625. `R` SHALL reset `playbackRate` to 1. All three SHALL stop further propagation.

#### Scenario: Speed clamped at the maximum
- **WHEN** the playback rate is 15.9, the speed step is 0.25 and the user presses `e`
- **THEN** the playback rate becomes 16

#### Scenario: Decimal speed step
- **WHEN** the playback rate is 1, the speed step is 0.1 and the user presses `q` ten times
- **THEN** the playback rate goes 0.9, 0.8, 0.7 and so on, down to 0

#### Scenario: Speed Chrome refuses
- **WHEN** the speed step is 0.05 and the user presses `q` at 0.1, then `e`
- **THEN** the playback rate becomes 0, then 0.0625

#### Scenario: Reset speed
- **WHEN** the user presses `r`
- **THEN** the playback rate becomes 1.0

### Requirement: Volume control
`W` SHALL increase and `S` SHALL decrease the volume by the volume step (whole percent, default 10). The current volume SHALL be taken in whole percent, and the result clamped to 0–100%. If the video is muted, adjusting volume SHALL unmute it first. Both SHALL stop further propagation.

#### Scenario: Volume up while muted
- **WHEN** the video is muted at volume 0.5 and the user presses `w`
- **THEN** the video is unmuted and the volume becomes 0.6

#### Scenario: Volume clamped at the maximum
- **WHEN** the volume is 0.95, the volume step is 10 and the user presses `w`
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
`Home` SHALL seek to 0 and `End` SHALL seek to the duration, both preventing the default page scroll and stopping propagation. The number keys `0`–`9` SHALL seek to 0%–90% of the duration and stop propagation. A number key is recognized by its position, on the top row or on the numeric keypad, so it works whatever character the keyboard layout gives it.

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

### Requirement: Shortcut steps follow storage
The content script SHALL read the time, speed and volume shortcut steps from `chrome.storage.sync` when it starts and again whenever that storage changes, using the default for any step that is not stored (5 s, 0.25, 10%).

#### Scenario: Step saved in the popup
- **WHEN** the user saves a speed step of 0.5 while a video tab is open
- **THEN** `e` on that tab raises `playbackRate` by 0.5 without reloading the page

#### Scenario: Stored step removed
- **WHEN** the stored volume step is removed
- **THEN** `w`/`s` change the volume by the default 10%

### Requirement: Standard keys and assistant keys
The shortcut keys on every site SHALL form two groups. Standard keys, `Space`, `M` and `F`, are keys sites often have themselves for the same action, and SHALL always reach the site. Every other shortcut key is an assistant key, Player Assistant's own, and SHALL be kept from the site by stopping the event's propagation. A key that is a shortcut only on Netflix SHALL be no shortcut on regular sites.

#### Scenario: Assistant key
- **WHEN** a video on a regular site is active and the user presses `d` or `5`
- **THEN** the video seeks and a handler of the site added after Player Assistant's, or further in than `window`, does not receive the key

#### Scenario: Standard key
- **WHEN** a video on a regular site is active and the user presses `m`
- **THEN** the site receives the key

#### Scenario: Netflix key on a regular site
- **WHEN** a video on a regular site is active and the user presses `c`
- **THEN** Player Assistant takes no action and the site receives the key

### Requirement: No keypress for keys kept from the site
The content script SHALL prevent the default of the `keydown` of every key it keeps from the site, so that the browser sends no `keypress` for it. The site still receives the `keyup`.

#### Scenario: Site that listens to keypress
- **WHEN** a video on Vimeo, which opens its debug panel on the `keypress` of `d`, is active and the user presses `d`
- **THEN** the video seeks forward and the debug panel does not open

### Requirement: Shortcuts from another frame
While a video is on, a shortcut pressed in another frame of the tab SHALL act on it as if pressed in the video's own frame, and SHALL be kept from the site the same way. This SHALL be so however the video turned on, also when its frame was never clicked or focused, and in every iframe, also one that loads after the video turned on. A key that goes to a place for entering text SHALL be left alone.

#### Scenario: Page around an embedded video
- **WHEN** the user clicks a video in an iframe, clicks the text around the iframe and presses E
- **THEN** the video speeds up

#### Scenario: Iframe beside the video
- **WHEN** the user clicks a video in the page, clicks an iframe beside it, such as comments, and presses D
- **THEN** the video jumps forward

#### Scenario: Another site's video on a Netflix page
- **WHEN** the user turns on a video in another site's iframe on a Netflix page and presses D in the Netflix page
- **THEN** that video jumps forward and Netflix's own does not

#### Scenario: Iframe loaded later
- **WHEN** an iframe is added or loads another page after the video was turned on, the keyboard focus moves into it, by a click or without one, and the user presses D
- **THEN** the video jumps forward, also when Chrome had stopped the background worker

#### Scenario: Iframe loaded after the video was turned off
- **WHEN** an iframe is added after the video was turned off, and the user presses D in it
- **THEN** the site gets the key

#### Scenario: Fullscreen
- **WHEN** the video is in an iframe allowed to go fullscreen and the user presses F in the page around it
- **THEN** the video goes fullscreen, and back on pressing F again

#### Scenario: Typing in another frame
- **WHEN** a video in an iframe is on and the user types into a text field of the page
- **THEN** the text goes into the field and the video does not change

#### Scenario: Video playing by itself
- **WHEN** "Video playing" is "Any Video", a video in an iframe the user never clicked in plays by itself and the user presses E in the page
- **THEN** the video speeds up

#### Scenario: Muted video with the setting on With Sound
- **WHEN** "Video playing" is "With Sound", a muted video in an iframe plays by itself and the user presses Space in the page
- **THEN** the page gets the key and scrolls

#### Scenario: Video turned off
- **WHEN** the video is turned off, or its iframe is removed
- **THEN** the keys pressed in the other frames reach the site again
