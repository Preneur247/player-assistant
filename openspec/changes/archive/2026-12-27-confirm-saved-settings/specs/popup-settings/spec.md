## ADDED Requirements

### Requirement: Refused saves
The popup SHALL show a changed setting at once, and a shortcut step as saved only once Chrome has stored it. When Chrome refuses to store a setting, the Settings tab and the Guide SHALL show the stored settings again, and the shortcut steps being saved SHALL show as refused.

#### Scenario: Step not stored
- **WHEN** the stored time step is 7, Chrome refuses to save, and the user clicks + for Time
- **THEN** Time shakes with a red border and shows `7` again

#### Scenario: Switch or menu not stored
- **WHEN** Chrome refuses to save and the user turns on "Video out of view", or chooses Off for "Video playing"
- **THEN** the switch is off again, or the menu button shows the stored option again
