# Spec Delta

## MODIFIED Requirements

### Requirement: Shortcut gating
The content script SHALL handle `keydown` on `window` in the capture phase only while a video is active. It SHALL ignore the key when any of Ctrl, Alt, Shift or Meta is held, or when the event target is an `<input>` or a `contenteditable="true"` element.

#### Scenario: Typing in a text field
- **WHEN** a video is active and the user types `d` into a search box
- **THEN** the video does not seek and the character is typed normally

#### Scenario: Modifier held
- **WHEN** the user presses Ctrl+D
- **THEN** Player Assistant takes no action
