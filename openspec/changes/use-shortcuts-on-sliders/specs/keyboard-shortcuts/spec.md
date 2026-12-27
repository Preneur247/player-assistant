## MODIFIED Requirements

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
