## ADDED Requirements

### Requirement: Menu of Video playing
Clicking the menu button of "Video playing" SHALL open a menu of Off, Any Video and With Sound, its first option over the button, with a check mark on the chosen one, which is in red until the pointer moves to another. The button SHALL show the stored option. Choosing an option SHALL save it, close the menu and show it on the button; Escape, a click outside the menu or moving the focus out of it SHALL close it without a change. Choosing an option or Escape SHALL return focus to the menu button.

#### Scenario: Choosing With Sound
- **WHEN** the user opens the menu and clicks With Sound
- **THEN** the menu closes, the button shows With Sound, and With Sound is saved

#### Scenario: Another option chosen
- **WHEN** With Sound is chosen in place of Off and the user opens the menu
- **THEN** the menu is in the same place, and With Sound is in red

#### Scenario: Escape
- **WHEN** the user opens the menu and presses Escape
- **THEN** the menu closes and the button still shows Any Video

## REMOVED Requirements

### Requirement: Settings menu
**Reason**: It had the button marked for screen readers, which the popup no longer supports.
**Migration**: None; "Menu of Video playing" has the rest of it.
