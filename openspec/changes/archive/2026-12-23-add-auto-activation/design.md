# Design

## Context

`generic.ts` runs in every frame of a regular page and keeps its own `active` video; frames do not know about each other. A click on a video calls `activateVideo`, which registers the keydown and `progress` listeners on an `AbortController` and reports `action: on` to the background worker after 300 ms. `clicked_outside_video` starts `true` and gates the shortcuts until the user clicks a video. The background worker only sets each tab's icon and popup from the on/off reports; it keeps no state. Offsets live in `shared/offsets.ts`, read from `chrome.storage.local` and kept up to date through `storage.onChanged`. The stand-in browser in the tests already runs with `--autoplay-policy=no-user-gesture-required`.

## Goals / Non-Goals

**Goals:**
- Reuse `activateVideo` for both triggers, so a video turned on by itself behaves exactly like a clicked one.
- Keep the background worker stateless.
- No setting yet: auto activation is always on until the popup redesign adds one.

- Netflix and regular sites share one activation; each site script only supplies its player and its key handler.

**Non-Goals:**
- Sending keys from the focused frame to a video in another frame.
- Videos inside shadow roots, which neither trigger sees today.

## Decisions

### Decision 1: A video turns on when it is seen playing and was not before: `playing`, `timeupdate`, `pause` and `emptied` on the window, muted or not

Media events do not bubble, but a capture listener on `window` still receives them, so these listeners cover every video in the frame, including ones added later. A `WeakSet` holds the videos seen playing:

- `playing`, or `timeupdate` with the video not paused: if the video is not in the set, it is added, and activated unless it is already the active one. `playing` sees the start at once; `timeupdate` covers the videos whose `playing` the script cannot see.
- `pause`, which also fires when a video ends: the video leaves the set.
- `emptied`, which fires when the page replaces a loaded video's media, such as the next item in a playlist without ending the current one: the video leaves the set.

So a video turns on once each time it starts playing, and never while it keeps playing. A click outside therefore stays off while the video plays on, also through a buffering stall, whose end fires `playing` again while the video is still in the set. `timeupdate` reaches a video whose start the script could not see: an event fired while the video was not in the document does not reach the window, and Netflix starts the episode before adding its `<video>`; and a video that began playing before the script ran, so no scan at start is needed. It fires a few times a second while a video plays, and the check is a lookup in the set; only those videos turn on up to a quarter of a second late.

Muted playback counts. Chrome lets a site autoplay with sound only after the user has interacted with it, so many sites start muted, Instagram stories among them; requiring sound left those without auto activation. The popup redesign may add a setting to skip muted videos; the check would go in `shared/activation.ts`.

Alternatives: `playing` alone, which misses a video started outside the document; `timeupdate` alone, which turns on up to a quarter of a second late; either without the set, which would hand control back and forth every quarter second between two playing videos; a `MutationObserver` that finds videos, which works on every DOM change.

### Decision 2: Other frames release their video through a broadcast from the background worker

Each content script picks a random id for its frame at start and sends it with `action: on`. On an `on` that carries an id, the background worker sends `{ msg: 'release', keep: <id> }` to the whole tab with `chrome.tabs.sendMessage`, which reaches every frame. A frame whose id differs releases its video: it aborts its listeners and clears `active` without reporting `off`, so the icon stays on for the frame that took over. Netflix runs only in the top frame, so the broadcast finds no other frame.

The release message is typed in `background.ts`, its fixed end, next to the on/off report.

Alternatives: the worker remembers each tab's active frame from `sender.frameId` and messages only that one; rejected, since a service worker can be stopped at any time and would need `chrome.storage.session` to remember it. Messaging frames by id through `chrome.webNavigation`; rejected, since it needs a new permission.

### Decision 3: A `ResizeObserver` on the active video notices when it is removed or hidden

The observer fires when the video's box changes, which includes dropping to 0 once it is removed or put under a `display: none` ancestor; the callback releases it if `isConnected` or `checkVisibility()` is false. YouTube keeps its `<video>` in the page when going home and hides it 0.5 to 2 seconds after the URL changes, so this has to follow the video, not the URL. The observer is disconnected with the video's other listeners. Sites that swap the `<video>` for the next one usually start the new one playing, which turns it on anyway.

Alternatives: a check on the next key, which leaves the icon on after the video is gone; a check shortly after each in-page navigation, which runs before YouTube has hidden its player; a `MutationObserver` on the whole document, which runs on every DOM change of every page; an `IntersectionObserver`, which also reports a video scrolled out of view, still the one the user watches.

### Decision 4: The whole activation lives in `shared/activation.ts`, used by both site scripts

It holds the active video and everything that turns it on or off, in separate sections: the active video, which both ways of turning on go through, with its release once gone; click activation, with the click listener and the release after a click outside; auto activation, with the media listeners and the set of videos seen playing; and the messages: the frame id, the reports to the background worker, and the answers to the popup's `ask` and the background's `release`. Each way of turning on has its own start function, which `startActivation` calls. A site script starts it in Init with a function that makes its player for a video; it reads the active player with `getActivePlayer()` from its own `keydown` listener, which it registers once at start, in its own phase. The setting that turns auto activation off, which comes with the popup redesign, then only decides whether auto activation starts.

The click listener is registered at the page's `load`, or at start when the page has already loaded, since a content script can start after `load`. Clicks with `isTrusted` false are ignored: a page script clicking its own button, such as Netflix's next-episode button pressed through N, must not turn Player Assistant off.

### Decision 5: Netflix keeps only its own player and key handler

`netflix.ts` supplies the player that goes through Netflix's player API, since setting `currentTime` breaks Netflix's playback, and its key handler, in the bubble phase without stopping propagation. Every Netflix page uses the shared activation unchanged, so a browse-page trailer turns on like any video that starts playing; `netflix-player.js` still runs a command only while an episode is watched, so keys on a trailer leave Netflix's player alone. The URL check and the `MutationObserver` it used to decide on/off go away: leaving the watch page removes or hides the player, which the shared activation already turns off. Netflix replaces the `<video>` between episodes, so the icon turns off with the old one and on again once the new one plays.

On Netflix a click on the video also pauses or plays it, Netflix's own behavior; the click turns Player Assistant on all the same.

### Decision 6: A click outside any video turns off

Before, a click outside only paused the shortcuts while the video stayed on, so the icon stayed on while the keys did nothing. Now the frame releases its video and reports `off`, the same as when the video is gone, and the `clicked_outside_video` flag goes away. Getting the keys back works as before: click the video or play one. Only the frame that receives the click turns off; a video in another frame stays on, which matches keys reaching only the focused frame.

## Risks / Trade-offs

- [Browsing Netflix turns the icon on whenever a trailer plays] → The shortcuts that need Netflix's player do nothing there; clicking outside the trailer turns it off.

- [On Netflix the icon turns off for a moment between episodes] → It turns on again as soon as the next episode plays.

- [A click on a page's own buttons, such as like or subscribe, turns Player Assistant off] → Clicking the video or its control bar, or playing a video, turns it on again; the popup cannot be opened while it is off.
- [A click on the top page leaves a video in an iframe on, though the keys now go to the top page] → The same limit as keys reaching only the focused frame.

- [An ad, or a muted preview or feed video that autoplays, takes over from the video the user clicked] → The user can click their video again; the popup redesign adds a setting to turn auto activation off, and may make it skip muted videos. This is the rule chosen for now: any video that starts playing wins.
- [On YouTube, hovering a thumbnail plays a preview, which turns on] → Same as above; the watch page's own video takes over again when it plays.
- [A video turned on in an iframe gets no keys until the user clicks into that frame, since keys go to the focused frame] → The icon and popup still show the video, and a click on it gives it the keys.
- [Between a frame's activation and the release the background worker sends the other frames, two frames hold a video] → Only the focused frame receives keys, so the overlap changes nothing the user can see.
