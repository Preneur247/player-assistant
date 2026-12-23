# Spec Delta

## MODIFIED Requirements

### Requirement: Page-context script injection
On `https://*.netflix.com/*` the extension SHALL run `content/netflix-player.js` as a content script in the page's main world, so it can reach `netflix.appContext.state.playerApp.getAPI().videoPlayer`, and `content/netflix.js` as one in the isolated world, both at `document_start`. The extension SHALL NOT expose any of its files as web-accessible resources.

#### Scenario: Netflix page load
- **WHEN** any `netflix.com` page loads
- **THEN** `netflix-player.js` runs in the page's own JavaScript context and `netflix.js` in the extension's, both before the page's own scripts

#### Scenario: Extension files not reachable from pages
- **WHEN** a page requests `chrome-extension://<extension id>/content/netflix-player.js`
- **THEN** the request fails
