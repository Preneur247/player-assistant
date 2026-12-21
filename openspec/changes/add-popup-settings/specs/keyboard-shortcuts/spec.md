## ADDED Requirements

### Requirement: Shortcut steps follow storage
The content script SHALL read the time, speed and volume shortcut steps from `chrome.storage.local` when it starts and again whenever that storage changes, using the default for any step that is not stored (5 s, 0.25, 10%).

#### Scenario: Step saved in the popup
- **WHEN** the user saves a speed step of 0.5 while a video tab is open
- **THEN** `e` on that tab raises `playbackRate` by 0.5 without reloading the page

#### Scenario: Stored step removed
- **WHEN** a stored `volume_step` is removed
- **THEN** `w`/`s` change the volume by the default 10%

## MODIFIED Requirements

### Requirement: Shortcut gating
The content scripts, on regular sites and on Netflix, SHALL handle `keydown` on `window` in the capture phase only while a video is active. They SHALL ignore the key when any of Ctrl, Alt, Shift or Meta is held, while an input method is composing text, or when the key goes to a place for entering text: an `<input>`, `<textarea>` or `<select>`, an editable element or one inside it, or an element marked as a text box, including one inside a page component's shadow tree.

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

## REMOVED Requirements

### Requirement: Offsets follow storage
**Reason**: The offsets are now called shortcut steps and stored under new keys; see Shortcut steps follow storage.
**Migration**: Stored values move to the new keys on update; see the `popup-settings` requirement Moving stored steps on update.
