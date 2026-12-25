# Proposal

## Why

A page that was open before the extension was installed or updated runs no content script until it is reloaded, and Chrome's own pages never run one. On both, the Status tab says "Play or click a video to turn it on.", which does nothing there, so the extension looks broken, often right after installing it.

## What Changes

- On a page Player Assistant does not run on, the Status tab says "Not available on this page" and "Try loading this page again.", with a reload icon and a "Reload page" button. Clicking either reloads the tab, which needs no permission.
- One message covers every such page, whatever the reason: the popup can tell that no content script runs there, not why, without another permission.
- A page that runs the content scripts and has no video turned on keeps "No video turned on".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: what the Status tab shows on a page Player Assistant does not run on.

## Impact

- `extension/src/popup/popup.html`, `popup.ts`: the new message, when it is shown, and reloading the tab.
- `extension/tests/mock/popup.spec.ts`: the Status tests.
- Out of scope: running the content scripts in pages already open at install, which needs the `scripting` permission.
