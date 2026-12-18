# Design

## Context

The popup sends the status request (`ask`) to every frame of the active tab; the frame with the controlled video answers with a `Status` (`shared/status.ts`). Before `add-popup-shell`, the popup asked once when opened and filled three bars; that code (`BARS`, `LABELS`, `askStatus` in the old `popup.ts`) is the starting point here.

## Goals / Non-Goals

**Goals:**
- Show which video is controlled and its playback, live, from the existing request.

**Non-Goals:**
- A live stream's own display (shown as `--:--` for now).
- A page Chrome keeps extensions out of, or one opened before the extension was installed: it shows the same "No video turned on".

## Decisions

### 1. Poll the existing request
- **What:** The popup sends `ask` every 0.5 seconds while open; the answer carries everything Status shows.
- **Why:** No new message type, and the popup needs nothing from the page between answers.
- **Alternative:** The page pushing changes to the popup. Rejected: it needs a connection and listeners on every video event, for values that change a few times a second anyway.

### 2. Status in two groups: playback and details
- **What:** `Status` holds `playback` (time, duration, speed, volume, paused), read on every request, and `details` (site, title, cover), read once per video source.
- **Why:** The groups follow how often each part is read, and the popup shows each in its own place.
- **Limits:** The highest speed and volume are no longer in the answer: both sites keep the same `PLAYBACK_LIMITS`, which the popup imports for its bars. They were sent when Netflix had its own limits.

### 3. Details read once per video source
- **What:** The title, site and cover are read when first asked for a video, and kept per video with the source they were read from. They are read again when the source changes, as on a playlist's next video, or while the video has no frame yet.
- **Why:** Capturing a frame costs more than the rest of the status together, and would change the cover on every answer.
- **Media session:** They are also read again when the page's media session metadata changes, since Netflix plays the next episode in the same video.

### 4. Cover: thumbnail first, site icon last
- **What:** Media Session artwork, then the poster, then a captured frame (a 640 px wide JPEG, for a cover about 330 px wide on high-density screens), then the site's icon. A captured frame is checked by sampling its pixels: unreadable (another site's video) or all black (a protected video, as on Netflix) counts as no thumbnail.
- **Why:** Artwork and posters are the site's own pictures and cost nothing to read; capturing is the general fallback; the icon still shows where the video is.
- **Kind:** The cover says whether it is a `thumbnail` or a `site-icon`, and the popup fills its box with a thumbnail or centers a site icon in it.

### 5. Netflix names its episode through the media session
- **What:** Netflix gives the media session nothing, and its video is protected, so it would show "Netflix" and its icon. The main-world script reads the watched player's movie id, finds the episode (or film) in the video metadata Netflix has loaded, and sets the media session to the episode's title and still, or the film's title and artwork, checking on every time update.
- **Why:** The content script already reads the media session first, so nothing else changes; the browser's own media controls name the episode too.
- **Title:** The episode's own title, without the show's or the episode number: enough to tell which one plays. Netflix's own label, such as "第 177 集", is not in the metadata, and the on-screen title is only there while the controls show.
- **Alternative:** Sending the details from the main world to the content script. Rejected: a new message direction for what the media session already carries.

### 6. Site from the top page
- **What:** The site is the top page's host (from `location.ancestorOrigins` in an iframe).
- **Why:** The user knows the page they are on, not the host of an embedded player.

## Risks / Trade-offs

- [Media Session metadata is set by the page's own scripts; the content script reads it from its isolated world] → A mock test sets it from the page and checks the popup shows it.
- [On Netflix the document title is only "Netflix"] → Accepted for now; check by hand whether Netflix gives media controls a title.
- [A site icon that fails to load] → The popup shows the site's first letter instead.
