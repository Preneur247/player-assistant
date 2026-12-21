# Spec Delta

## MODIFIED Requirements

### Requirement: Message relay
The content script SHALL read the shortcut steps from `chrome.storage.sync` on start and whenever it changes, with defaults for anything not stored, and SHALL answer a status request (`ask`) itself from the `<video>`. It SHALL report `action` to the background worker itself (see Activation as on regular sites). It SHALL send the page script only player commands: `seek` (milliseconds), `setVolume` (0–1) and `toggleCaptions`. The page script SHALL NOT post messages.

#### Scenario: Offsets loaded on start
- **WHEN** a Netflix page loads with a stored time step of 10
- **THEN** `d` seeks 10 seconds

#### Scenario: Content script starts after the page script
- **WHEN** the content script starts after the page script, with a stored time step of 10
- **THEN** `d` seeks 10 seconds, since the content script reads the shortcut steps and the page script needs none

#### Scenario: Offset saved while Netflix is open
- **WHEN** a time step of 10 is saved to storage while a Netflix tab is open
- **THEN** `d` on that tab seeks 10 seconds without reloading

#### Scenario: Status asked from the popup
- **WHEN** a status request is sent to a Netflix tab that is playing an episode
- **THEN** the content script answers with the `<video>`'s time, duration, speed and volume, without asking the page script
