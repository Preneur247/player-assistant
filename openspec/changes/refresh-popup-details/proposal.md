# Proposal

## Why

The popup keeps the title and cover it read first until the video's source or the page's media session metadata changes. A site that only changes its page title keeps the old one in the popup, and a video whose first frame was black keeps the site's icon as its cover after it has a picture.

## What Changes

- The video's site and title are read on every status request, so the popup follows the page.
- The cover is kept only once it is a thumbnail. While it is the site's icon, it is read again on the next request, until there is a thumbnail.
- A thumbnail is still kept until the source or the metadata changes, so the cover does not change while the video plays.

A video that can never be captured, such as a protected one without artwork or a poster, is tried on each request, twice a second and only while the popup is open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `popup-settings`: when the status answer's site, title and cover are read again.

## Impact

- `extension/src/content/controls/status.ts`: what is kept between requests.
- `extension/tests/mock/popup.spec.ts` and `extension/tests/mock/popup-fonts.spec.ts`: the tests that rely on the title being read once.
- `.claude/CLAUDE.md`: the description of `status.ts`.
