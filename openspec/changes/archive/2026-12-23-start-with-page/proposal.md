# Proposal

## Why

The content scripts start once the page is nearly loaded, after the page's own scripts. A site that stops keys on `window` from its first script on keeps the shortcuts from running, a video playing while the page loads is not turned on yet, and a click on a video does nothing until everything on the page has loaded.

## What Changes

- The content scripts of regular sites and of Netflix start at `document_start`, as Netflix's page script already does, so their listeners come before any of the page's.
- Clicks count from the start. The wait for the page's `load` was left over from the first version, which looked for the page's videos and iframes then.
- A video playing while the page hides it turns on once it is shown. Seen from the start of the page, it would otherwise turn on, turn off at once for being hidden, and stay off.

A page that rewrites itself with `document.open` removes every listener, Player Assistant's too. This already happened when it did so after loading, and now also happens when it does so just as its HTML has been read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `video-activation`: when the content scripts start, when clicks count, and videos playing while hidden.
- `netflix-integration`: when Netflix's content scripts start.

## Impact

- `extension/src/manifest.json`, `extension/src/shared/activation.ts`.
- `extension/tests/mock/generic.spec.ts`, `extension/tests/mock/netflix.spec.ts` and their pages: tests.
