# Proposal

## Why

A key both Player Assistant and the site act on runs twice. On regular sites most keys are already kept from the site, but the number keys are not, and on Netflix none are. There is no name for the different kinds of key, so which ones reach the site has to be looked up key by key.

## What Changes

- The keys have three named groups: standard keys (`Space`, `M`, `F`), which sites often have themselves; assistant keys, Player Assistant's own on every site; and Netflix keys (`C`, `S` while the skip-intro button shows, and `N`), which exist only on Netflix.
- Assistant keys are kept from the site: the number keys now too, and on Netflix all of them. Netflix keys are kept from Netflix. This covers the `keypress` the browser sends after `keydown`, which some sites listen to, such as Vimeo for its debug panel.
- `S` skips the intro by clicking Netflix's button, instead of leaving the key to Netflix, so every key follows the same rule.
- The skip-intro button is found by the names it has now, not by the class it had in 2020.
- `Space`, `Home` and `End` do not scroll the page on Netflix either.
- Standard keys still reach the site. On regular sites `C` and `N` are not shortcuts, so they still reach the site too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: standard and assistant keys, and the number keys kept from the site.
- `netflix-integration`: Netflix keys, both they and the assistant keys kept from Netflix, and how the skip-intro button is found.

## Impact

- `extension/src/shared/shortcuts.ts`, `extension/src/content/generic.ts`, `extension/src/content/netflix.ts`.
- `extension/src/popup/popup.html`, `README.md`: the Netflix shortcuts listed in the order `C`, `S`, `N`.
- `extension/tests/mock/generic.spec.ts`, `extension/tests/mock/netflix.spec.ts`: tests.
- Builds on `netflix-key-capture`, which is archived first: a key can only be kept from Netflix when it is seen before Netflix sees it.
