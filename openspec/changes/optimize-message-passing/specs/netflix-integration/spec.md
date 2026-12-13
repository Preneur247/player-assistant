# Spec Delta

## MODIFIED Requirements

### Requirement: Automatic activation on watch pages
The content script SHALL treat Player Assistant as on while the URL matches `https://(www.)netflix.com/watch/...` and the page has a `<video>`, and off otherwise. It SHALL check again when the DOM changes, at most once every 100 ms, and report `action: on`/`off` to the background worker only when the state changes. The page script SHALL NOT wrap `history` functions. No click on the video is required on Netflix.

#### Scenario: Opening an episode from the browse page
- **WHEN** the user navigates from `/browse` to `/watch/12345` without a full page reload
- **THEN** the toolbar icon turns on once the video element appears

#### Scenario: Leaving the watch page
- **WHEN** the user navigates from `/watch/...` back to `/browse`
- **THEN** the toolbar icon turns off

#### Scenario: Trailer on the browse page
- **WHEN** the user leaves a watch page before its video appears and a trailer `<video>` then plays on `/browse`
- **THEN** the toolbar icon stays off

#### Scenario: Next episode
- **WHEN** playback moves from `/watch/1` to `/watch/2` and a `<video>` stays on the page
- **THEN** the toolbar icon stays on and no new `action` is sent

### Requirement: Message relay
The content script SHALL relay messages between the page script (`window.postMessage`) and the extension (`chrome.runtime`): `init` (stored offsets, sent on start, on request and whenever `chrome.storage.local` changes), `init` and `ask` (playback status, answered in reply to the popup's request once the page script reports it). It SHALL report `action` to the background worker itself (see Automatic activation on watch pages).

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
