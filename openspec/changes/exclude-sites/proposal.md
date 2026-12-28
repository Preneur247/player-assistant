# Proposal

## Why

Some sites have player shortcuts of their own, or use the same keys for something else, and there is no way to keep Player Assistant off there: it can only be turned off for every site, in Chrome. Settings has no room for a list of sites either, since it already fills the popup.

## What Changes

- A site can be excluded. Player Assistant then turns no video on there, by a click or by playing, and leaves every key to the site. It takes effect at once, without reloading the page.
- The popup's header has a button with the current site's icon. It opens a card that excludes or includes the site and leads to the list of excluded sites.
- The Status tab says when the site is excluded, with a button to include it again.
- An "Excluded sites" page lists the excluded sites, removes them and adds others by name.
- The Settings tab has two boxes, "Shortcut steps" and "Activation". "Turn on when", "Turn off when" and "Excluded sites" are rows that show their current value and open a page each.
- The feedback form gets the number of excluded sites, not their names.

Out of scope: turning Player Assistant off on every site, excluding a site for a while, excluding one page or a whole domain with its subdomains.

## Capabilities

### New Capabilities

- `site-exclusion`: which sites are excluded, what that does there, and excluding and including them from the popup.

### Modified Capabilities

- `popup-settings`: the header's site button, the layout of the Settings tab and its pages, Back from the Guide, the stored groups and the feedback form.

## Impact

- `extension/src/shared/`: a new group of settings and the name of a site.
- `extension/src/content/controls/`: excluded sites turn no video on.
- `extension/src/popup/`: the header, the Settings tab, its pages and the Status tab.
- `extension/tests/`: the new behavior, and the Settings tests that now open a page first.
- `README.md`, `.claude/CLAUDE.md`. The store's privacy text on `storage` should name the excluded sites, and the pictures of Settings in the README and the store show the old layout.
- No new permission.
