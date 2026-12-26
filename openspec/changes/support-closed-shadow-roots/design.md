# Design

## Context

`element.shadowRoot` is null for a closed shadow root. Chrome gives extensions `chrome.dom.openOrClosedShadowRoot(element)`, since version 88, which returns both kinds.

## Decisions

- **Every look into a shadow root goes through `getShadowRoot`** in `shadow-roots.ts`, so playing, clicks, iframes and typing reach the same places. `shadow-root-events.ts` only tells where to look.
- **Only elements that can have a shadow root are asked**: custom elements and the 18 tags the DOM standard allows. The call into Chrome costs much more than reading a property.
- **Typing is judged by the focused element, followed into each shadow root**, since a key event names only the element holding a closed one.

## Risks / Trade-offs

- [A look costs more than reading `shadowRoot`] → about 5 ms on a YouTube video page and 22 ms on a Wikipedia page of 49,000 elements, up from 1 and 9 ms. The whole page is looked through once, when it has been read, and otherwise only to find its iframes, for a click no video was at or a video in another frame; for a video that plays in a new shadow root, only the element around it is.
- [After an update of the extension, the script left in an open page can no longer call Chrome] → it reads `shadowRoot` instead, so the shortcuts go on working there and closed shadow roots are found again once the page reloads.
