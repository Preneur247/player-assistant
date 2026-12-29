## ADDED Requirements

### Requirement: Language
Settings SHALL have "Language", a menu button like that of "Theme", with the options "English" and "繁體中文", named so in either language. Choosing one SHALL show the whole popup in it at once, also what screen readers read, and save it as `display.language`, `en` or `zh_TW`. The popup SHALL open in the chosen language without showing the other one first.

#### Scenario: Choosing a language
- **WHEN** the user chooses 繁體中文
- **THEN** the whole popup is in Traditional Chinese at once, `display.language` is stored as `zh_TW`, and the popup is in it when opened again, whatever Chrome's language

#### Scenario: Not stored
- **WHEN** Chrome refuses to store the chosen language
- **THEN** the popup is in the language it had before

### Requirement: Language until one is chosen
Until the user chooses a language, the popup SHALL be in Traditional Chinese when Chrome is in Traditional Chinese, and else in English.

#### Scenario: Chrome in Traditional Chinese
- **WHEN** no language has been chosen and Chrome is in Traditional Chinese
- **THEN** the popup is in Traditional Chinese, with 繁體中文 chosen

#### Scenario: Chrome in another language
- **WHEN** no language has been chosen and Chrome is in Japanese or Simplified Chinese
- **THEN** the popup is in English

#### Scenario: Another setting saved
- **WHEN** no language has been chosen and the user changes the theme
- **THEN** the popup still follows Chrome's language

### Requirement: Texts that stay as they are
The names Player Assistant, Netflix, Ko-fi and GitHub, the names of the keys, and the controlled video's title and site SHALL be the same in either language.

#### Scenario: Status in Chinese
- **WHEN** the popup is in Traditional Chinese and the controlled video is titled "Trailer" on video.test
- **THEN** the Status tab shows "Trailer" and "video.test" with its labels in Traditional Chinese

### Requirement: Description of the extension
Chrome SHALL show the extension's description in Traditional Chinese when Chrome is in Traditional Chinese, and else in English.

#### Scenario: Extensions page
- **WHEN** Chrome is in Traditional Chinese and the user opens `chrome://extensions`
- **THEN** the description of Player Assistant is in Traditional Chinese

### Requirement: Sentences without a full stop
The texts of the popup SHALL NOT end with a full stop, in either language, since each is on a line or in a point of its own.

#### Scenario: Status without a video
- **WHEN** no video is turned on
- **THEN** the Status tab says "Play or click a video to turn it on" in English and "播放或點擊影片就會啟用" in Traditional Chinese

## MODIFIED Requirements

### Requirement: Settings layout
The Settings tab SHALL have a row of two categories, "General" and "Activation", and below it the settings of the selected one, General when the popup opens. Selecting another tab or opening the Guide SHALL keep the selected category. In each category, the settings SHALL be in boxes, each with its title above it:

- General: "Shortcut steps", with Time, Speed and Volume, each a field with its unit (s, x, %) between a − and a + button, and as its last row a "Reset to defaults" button; and "Display", with "Theme" and "Language".
- Activation: "Turn on when", "Turn off when" and "Excluded sites".

With no site excluded, each category SHALL fit the popup without scrolling, in either language.

#### Scenario: Opening Settings
- **WHEN** the user selects the Settings tab with nothing stored
- **THEN** General is selected and shows the shortcut steps 5, 0.25 and 10, the theme Light and the language

#### Scenario: Another category
- **WHEN** the user selects Activation
- **THEN** "Turn on when", "Turn off when" and "Excluded sites" are shown in place of the shortcut steps, the theme and the language

#### Scenario: Back from another tab
- **WHEN** the user selects Activation, then Status, then Settings
- **THEN** Activation is still selected

### Requirement: Setting groups
All settings SHALL be stored in `chrome.storage.sync` together, under the one key `settings`, in three groups:

- `shortcut`: `steps` (Shortcut steps), with `time`, `speed` and `volume`.
- `activation`: `turn_on_when` (Turn on when), with `click_video` and `video_playing`; `turn_off_when` (Turn off when), with `click_outside_video` and `video_out_of_view`; and `excluded_sites` (Excluded sites), their names in the order they were added.
- `display`: `theme` (Theme) and `language` (Language), which is `null` until the user chooses one.

Saving a setting SHALL save all of them. A setting that is not stored, such as one a newer version adds, SHALL have its default. A change made before the popup has read the stored settings SHALL NOT be saved, since it would replace them with the defaults.

#### Scenario: One setting saved
- **WHEN** nothing is stored and the user sets the time step to 12
- **THEN** `settings` is stored with a time step of 12 and the default of every other setting, and no other key is stored

#### Scenario: Setting missing from its group
- **WHEN** the stored `activation.turn_off_when` has only `video_out_of_view`
- **THEN** "You click outside the video" is off, its default

#### Scenario: Site excluded
- **WHEN** nothing is stored and the user excludes video.test
- **THEN** `activation.excluded_sites` is stored holding `video.test`

#### Scenario: Changed before the settings are read
- **WHEN** a time step of 8 is stored, and the user turns on "Video out of view" before the popup has read the settings
- **THEN** the switch is off again, and the time step is still 8

### Requirement: Feedback form
Send feedback SHALL open the feedback form in a new tab with three answers filled in, in English whatever the popup's language: the extension's version (its version name when it has one), the browser and system, such as "Chrome 143 · macOS", and the current settings, one line each for the shortcut steps, "Turn on when", "Turn off when", the number of excluded sites, but not their names, the theme and the popup's language, such as "Shortcut steps: Time 5s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: Any Video", "Turn off when: You click outside the video: off · Video out of view: off", "Excluded sites: 2", "Theme: Light" and "Language: English".

#### Scenario: Feedback with changed settings
- **WHEN** the time step is 8 and "Video playing" is With Sound, and the user clicks Send feedback
- **THEN** the form opens with the settings answer's lines "Shortcut steps: Time 8s · Speed 0.25x · Volume 10%", "Turn on when: Video playing: With Sound", "Turn off when: You click outside the video: off · Video out of view: off", "Excluded sites: 0", "Theme: Light" and "Language: English"

#### Scenario: Feedback from the Chinese popup
- **WHEN** the popup is in Traditional Chinese and the user clicks Send feedback
- **THEN** the settings answer has the same lines in English, with "Language: 繁體中文"

### Requirement: Guide content
The Guide SHALL have two sections. "How to use" SHALL give three numbered steps: "Pin to toolbar", saying the toolbar icon is red while on and gray while off; "Turn it on", saying it turns on by default when a video starts playing, that clicking a video turns it on or switches to it, and that it controls only one video at a time; and "Press any shortcut". "Shortcuts" SHALL list every shortcut with its keys, in the groups General and Netflix.

#### Scenario: How to use
- **WHEN** the user opens the Guide
- **THEN** it shows the steps "Pin to toolbar", "Turn it on" and "Press any shortcut", numbered 1 to 3
- **AND** "Turn it on" says "By default, it turns on when a video starts playing"

#### Scenario: Every shortcut listed
- **WHEN** the user opens the Guide
- **THEN** it shows the keys Space, A, D, Home, End, 0 to 9, Q, E, R, S, W, M, F, N and C

### Requirement: Status without a controlled video
When the tab runs a content script and no video is turned on in it, the Status tab SHALL show, in its middle, "No video turned on", the line "Play or click a video to turn it on", and a "How to use" button. Clicking the button SHALL open the Guide.

#### Scenario: No video turned on
- **WHEN** no video is turned on in the tab and the user opens the popup
- **THEN** Status shows "No video turned on" and the "How to use" button

#### Scenario: Page without a video
- **WHEN** the user opens the popup on a regular page that has no video
- **THEN** Status shows "No video turned on"

#### Scenario: How to use
- **WHEN** the user clicks "How to use"
- **THEN** the Guide is shown

### Requirement: Support layout
The Support tab SHALL show a card with "Enjoying Player Assistant?", "It's free and open source" and "A small tip keeps it going" and a "Support me on Ko-fi" button with Ko-fi's cup, then "Other ways to help" with Send feedback, Share Player Assistant with friends, Rate it on the Chrome Web Store and Star it on GitHub, in that order. The rows SHALL share the height below the card, so the tab fills the popup without scrolling.

#### Scenario: Support opened
- **WHEN** the user selects Support
- **THEN** the card and the four rows show, in that order, and the tab does not scroll

### Requirement: Status on a page Player Assistant does not run on
When no frame of the tab runs a content script, as on a page opened before the extension was installed or updated and on Chrome's own pages, the Status tab SHALL show, in its middle, a reload icon, "Not available on this page", the line "Try loading this page again", and a "Reload page" button. Clicking the icon or the button SHALL reload the tab.

#### Scenario: Chrome's own page
- **WHEN** the user opens the popup on `chrome://version`
- **THEN** Status shows "Not available on this page" and "Try loading this page again", and not "No video turned on"

#### Scenario: Page opened before the install, then reloaded
- **WHEN** a page was open before the extension was installed, and the user opens the popup there
- **THEN** Status shows "Not available on this page", and "No video turned on" once the page is reloaded

#### Scenario: Reload
- **WHEN** Status shows "Not available on this page" and the user clicks the reload icon or "Reload page"
- **THEN** the tab reloads
