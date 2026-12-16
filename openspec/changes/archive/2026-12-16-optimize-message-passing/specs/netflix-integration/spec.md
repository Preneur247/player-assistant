# Spec Delta

## MODIFIED Requirements

### Requirement: Page-context script injection
On `https://*.netflix.com/*` the extension SHALL run `content/netflix-page.js` as a content script in the page's main world at `document_start`, so it can reach `netflix.appContext.state.playerApp.getAPI().videoPlayer` and is listening before the isolated-world content script starts at `document_idle`. The extension SHALL NOT expose any of its files as web-accessible resources.

#### Scenario: Netflix page load
- **WHEN** any `netflix.com` page loads
- **THEN** `netflix-page.js` runs in the page's own JavaScript context before `netflix-bridge.js` runs

#### Scenario: Extension files not reachable from pages
- **WHEN** a page requests `chrome-extension://<extension id>/content/netflix-page.js`
- **THEN** the request fails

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
The content script SHALL relay messages between the page script (`window.postMessage`) and the extension (`chrome.runtime`): `offsets` (stored offsets, sent to the page script when the content script starts and whenever `chrome.storage.local` changes) and `ask` (playback status, answered in reply to the popup's request once the page script reports it). It SHALL report `action` to the background worker itself (see Automatic activation on watch pages).

#### Scenario: Offsets loaded on start
- **WHEN** a Netflix page loads with a stored time offset of 10
- **THEN** the page script starts with the defaults (5 s, 0.25, 10%), and the content script sends `offsets` when it starts, after which `d` seeks 10 seconds

#### Scenario: Content script starts after the page script
- **WHEN** the page script starts before the content script is listening
- **THEN** the page script uses the defaults until the content script sends `offsets` when it starts

#### Scenario: Offset saved while Netflix is open
- **WHEN** the user saves a time offset of 10 in the popup while a Netflix tab is open
- **THEN** the content script sends `offsets` with the new values, and `d` on that tab seeks 10 seconds

#### Scenario: Status asked from the popup
- **WHEN** the popup sends `ask` to a Netflix tab
- **THEN** the content script forwards it to the page script and answers the popup's request with the status the page script posts back

## ADDED Requirements

### Requirement: Page message channel
Messages between the page script and the content script SHALL carry a Player Assistant channel marker and SHALL be posted to the page's own origin. Each side SHALL ignore a message that comes from another window, such as an iframe, or that lacks the marker.

#### Scenario: Message from an iframe
- **WHEN** an iframe on a Netflix page posts a message shaped like Player Assistant's `offsets` to the top window
- **THEN** the page script ignores it and keeps its offsets

#### Scenario: Netflix's own messages
- **WHEN** Netflix's scripts post messages on the same window without the marker
- **THEN** neither the page script nor the content script reacts to them
