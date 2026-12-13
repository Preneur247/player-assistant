# Spec Delta

## MODIFIED Requirements

### Requirement: Message relay
The content script SHALL relay messages between the page script (`window.postMessage`) and the extension (`chrome.runtime`): `init` (stored offsets, sent on start, on request and whenever `chrome.storage.local` changes), `ask` (playback status, answered in reply to the popup's request once the page script reports it) and `action` (icon state for the background worker).

#### Scenario: Offsets loaded on start
- **WHEN** the page script starts
- **THEN** it requests `init`, and the content script answers with the stored offsets or the defaults (5 s, 0.25, 10%)

#### Scenario: Content script starts after the page script
- **WHEN** the page script's `init` request is sent before the content script is listening
- **THEN** the content script sends the stored offsets when it starts, and the page script uses them

#### Scenario: Status asked from the popup
- **WHEN** the popup sends `ask` to a Netflix tab
- **THEN** the content script forwards it to the page script and answers the popup's request with the status the page script posts back

#### Scenario: Offset saved while Netflix is open
- **WHEN** the user saves a time offset of 10 in the popup while a Netflix tab is open
- **THEN** the content script sends `init` with the new offsets, and `d` on that tab seeks 10 seconds
