# Proposal

## Why

The Support tab has been empty since `add-popup-shell`. This change, phase 5 of the v2.0.0 popup redesign, fills it with ways to support the project and to send feedback.

## What Changes

- Support shows a card asking for a tip, "Enjoying Player Assistant? It's free and open source. A small tip keeps it going.", with a "Support me on Ko-fi" button showing Ko-fi's cup, which opens the Ko-fi tip panel, then "Other ways to help", in this order:
  - **Send feedback**: opens a Google Form in a new tab, with the extension's version, the browser and system, and the current settings filled in;
  - **Share Player Assistant with Friends**: copies the Chrome Web Store link and says it was copied;
  - **Rate it on the Chrome Web Store**: opens the store's reviews;
  - **Star it on GitHub**: opens the repository.
- The tab fills the popup without scrolling: the four rows share the height below the card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: the Support tab.
