# Design

## Context

The auto activation listens for `playing`, `timeupdate`, `pause` and `emptied` on `window`, in the capture phase. These events are not composed: from a video inside a shadow root they reach that root, but never the document or `window`. Clicks are composed, so the click activation is not affected. The browser announces no new shadow root.

## Decisions

- **The same listeners on the shadow root.** The handlers stay as they are: on a root's own listener, `event.target` is the video. The browser ignores a listener already there, so no list of the roots listened to is needed.
- **A main-world script tells the content script where to look.** `shadow-root-events.ts` follows the two functions that make a shadow root and sends a composed event, which reaches the content script's `window` listener; that one keeps it from the page and cancels it to answer.
  - `attachShadow`: the script listens in the new root and tells once a video in it plays, so a page of many components costs nothing. It listens for `play`, which comes before `playing`, and for `timeupdate`, which tells again until the content script has started and the root is in the page.
  - `setHTMLUnsafe`, for roots declared in HTML the page adds: it tells at once, since a script cannot reach a closed one.
- **Roots declared in the page's own HTML are looked for once**, when the page has been read.
- **The functions are wrapped in proxies**, which keep their name and look like the browser's own to a page that checks.
- **Each frame looks through its own document only**, since both scripts run in every frame.

Alternatives:

- Looking for shadow roots once a second finds every one, but goes through the whole page each time, as long as it is open, and turns a video on up to a second late.
- A `MutationObserver` misses a root attached to an element already in the page, and runs on every change of the page.

## Risks / Trade-offs

- [The script changes two functions of the page] → it only adds listeners and an event; arguments, results and errors pass through unchanged.
- [A root made in another way after the page has been read is not found: copied with a clonable root, or parsed with `parseHTMLUnsafe`] → rare for a video; a click still turns it on.
