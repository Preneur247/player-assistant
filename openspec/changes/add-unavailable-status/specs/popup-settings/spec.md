## ADDED Requirements

### Requirement: Status on a page Player Assistant does not run on
When no frame of the tab runs a content script, as on a page opened before the extension was installed or updated and on Chrome's own pages, the Status tab SHALL show, in its middle, a reload icon, "Not available on this page", the line "Try loading this page again.", and a "Reload page" button. Clicking the icon or the button SHALL reload the tab.

#### Scenario: Chrome's own page
- **WHEN** the user opens the popup on `chrome://version`
- **THEN** Status shows "Not available on this page" and "Try loading this page again.", and not "No video turned on"

#### Scenario: Page opened before the install, then reloaded
- **WHEN** a page was open before the extension was installed, and the user opens the popup there
- **THEN** Status shows "Not available on this page", and "No video turned on" once the page is reloaded

#### Scenario: Reload
- **WHEN** Status shows "Not available on this page" and the user clicks the reload icon or "Reload page"
- **THEN** the tab reloads

## MODIFIED Requirements

### Requirement: Status without a controlled video
When the tab runs a content script and no video is turned on in it, the Status tab SHALL show, in its middle, "No video turned on", the line "Play or click a video to turn it on.", and a "How to use" button. Clicking the button SHALL open the Guide.

#### Scenario: No video turned on
- **WHEN** no video is turned on in the tab and the user opens the popup
- **THEN** Status shows "No video turned on" and the "How to use" button

#### Scenario: Page without a video
- **WHEN** the user opens the popup on a regular page that has no video
- **THEN** Status shows "No video turned on"

#### Scenario: How to use
- **WHEN** the user clicks "How to use"
- **THEN** the Guide is shown
