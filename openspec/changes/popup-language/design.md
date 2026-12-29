## Context

Every text of the popup is written into its page or its scripts. The fonts it brings already have a set line height, so rows are as high in both languages.

## Goals / Non-Goals

**Goals:** the whole popup in either language, changed at once, with each text kept in one place.

**Non-Goals:** other languages, the video's title and site, the README and the changelog.

## Decisions

- **Each language has a folder in `_locales/`, with a file for each part of the popup.** The popup bundles them and picks a language itself, since `chrome.i18n.getMessage` only gives Chrome's.
- **`messages.json` there has only the manifest's description.** Chrome sets its name and format, which has no groups: with groups in it, the extension does not load.
- **`popup.html` has the names of the texts, not the texts** (`data-text`, and `data-label` for screen readers). The script that fills them in runs before the popup is first drawn.
- **`display.language` is `null` until the user chooses.** Every save stores all settings, so storing Chrome's language there would fix it with the first change of any other setting.
- **The chosen language is also kept in the popup's `localStorage`**, as the theme is, so the popup opens in it before sync storage is read. Without a choice nothing is kept there.
- **The languages in the menu have their own names, "English" and "繁體中文"**, in both languages, so a user can find the way back.
- **The feedback form is filled in in English**, so all answers read alike.
- **A missing translation fails the type check**: the Chinese texts must have every name the English ones have.

## Risks / Trade-offs

- [In the Guide, two English sentences wrap and the Chinese ones do not] → what is below them is up to two lines higher in Chinese. The Guide scrolls in both.
