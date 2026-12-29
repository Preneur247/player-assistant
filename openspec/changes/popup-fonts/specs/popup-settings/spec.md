## ADDED Requirements

### Requirement: Fonts of the popup

The popup SHALL show its text in fonts the extension brings, whatever the system: Inter for Latin text, digits and symbols, and Noto Sans TC for Chinese. The title of the controlled video SHALL show in Inter and, for characters Inter lacks, in the system's font.

#### Scenario: Any part of the popup

- **WHEN** the user opens any tab, category, menu or card of the popup, or the Guide
- **THEN** all its text other than the video's title is in Inter or Noto Sans TC

#### Scenario: Chinese title

- **WHEN** the controlled video is titled "繁中 Trailer 101"
- **THEN** "Trailer 101" is in Inter, and "繁中" in the system's font

### Requirement: Sizes and weights of the text

The popup SHALL show each of its texts in one of four combinations of size and weight, the same in every language. Symbols, and the letter in place of a site's icon, MAY have others.

- 19 px in 700: its name, the video's title and values, and the title of an empty Status and of the tip card
- 17 px in 500: titles of a part, the site's name in its card, the categories of the Settings, and buttons outside a box, such as the one for a tip
- 17 px in 400: sentences, the shortcuts of the Guide, and the rows of a box, such as the names, values, menus and buttons of the Settings, the ways to help in Support, and Excluded sites in the site card
- 15 px in 400: secondary text, such as tabs, units and notes

#### Scenario: Any text

- **WHEN** the popup is in English or Traditional Chinese
- **THEN** each of its texts is 19 px in 700, 17 px in 500 or 400, or 15 px in 400, and has the same size and weight in the other language

#### Scenario: Buttons and titles in the Settings

- **WHEN** the Settings show Reset to defaults or Add a site
- **THEN** the button is centered in its row, with a red symbol before its text, and its text is not red, as the titles are

#### Scenario: Units of the shortcut steps

- **WHEN** the Settings show the shortcut steps, in either language
- **THEN** the units of time, speed and volume are centered on one vertical line

#### Scenario: Both scripts in one line

- **WHEN** a Chinese text has English words in it, such as "分享 Player Assistant 給朋友"
- **THEN** its Chinese characters have the size of the English words

### Requirement: Same height in any language

The height of a line of text in the popup SHALL NOT depend on the characters in it.

#### Scenario: Chinese text in place of English

- **WHEN** the labels of the Status, Settings and Support tabs and of the site card are in Chinese in place of English, each still on one line
- **THEN** every row and box has the same place and height as in English

## MODIFIED Requirements

### Requirement: Popup in less height than its own
When Chrome gives the popup less height than its own 560 pixels, as with a default zoom of 125% or more, the popup SHALL take the height there is, down to 300 pixels: the header, the tabs and the footer SHALL stay in sight, and the main area or the Guide SHALL scroll between them, down to its end. The rows of Status and Support SHALL keep a readable height instead of being squeezed.

#### Scenario: Default zoom of 125% or 150%
- **WHEN** Chrome's default zoom is 125% or 150% and the user opens the popup
- **THEN** the footer with the version and the `?` button is in sight on every tab and in the Guide

#### Scenario: Scrolling to the end
- **WHEN** Chrome's default zoom is 150% and the user scrolls down Settings, Support or the Guide
- **THEN** its last row comes into sight above the footer

#### Scenario: Default zoom of 100%
- **WHEN** Chrome's default zoom is 100% and the user opens the popup
- **THEN** the popup is 560 pixels high
