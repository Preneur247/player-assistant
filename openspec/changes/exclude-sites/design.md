# Design

## Context

See proposal.md for the motivation. Every way to turn a video on ends in `activateVideo` in `content/controls/active-video.ts`, and the content scripts already read the settings again on each change. The popup has only the `storage` permission, so it cannot read a tab's address.

## Goals / Non-Goals

**Goals:**
- One place in the content scripts decides whether a video may turn on.
- No new permission, which would ask every user to accept it on updating.

**Non-Goals:**
- Keeping the content scripts from loading on excluded sites: Chrome would need the `scripting` permission, and including a site would then need a reload.

## Decisions

- **`activateVideo` turns nothing on while the site is excluded.** This covers clicks, playing and scrolling back. Keys need nothing: without a controlled video in the tab they already go to the site. When the settings change, a frame on an excluded site turns its video off the way it does for a removed one, so the toolbar icon and the other frames follow.
- **The list is a group of its own, `sites.excluded`,** an array of names. A group is an object, as the others are, so loading fills in a missing list. The array is replaced, never changed in place, since the default is shared.
- **Each frame judges by the tab's page,** which it reads from `location.ancestorOrigins`. This already gives the Status its site; both now use `content/controls/site.ts`.
- **The popup asks the tab's top frame for the site** with a new message, `get_site`, answered with the name and icon. Asking only the top frame keeps an iframe from answering first. `activeTab` would also give the address, but is one more permission.
- **The popup asks for the site before each status request,** so the Status never shows "No video turned on" on an excluded site first.
- **The popup's parts that show the site or the list register with `popup/utils/site.ts`,** which has them show it again on each change: the header, the Status, the Settings row and the page change together.
- **The Guide and the pages of Settings share `popup/utils/views.ts`,** which remembers the order they were opened in, so Back returns to where the user came from.

## Risks / Trade-offs

- [A page the browser keeps for going back may miss settings saved meanwhile] → Chrome delivers the change once the page is shown again; a test covers it.
- [Before the settings are read, a click on an excluded site turns the video on for a moment] → reading them turns it off again.
- [Chrome keeps at most 8 KB in a group, some 300 sites] → a site that does not fit is refused, as any save Chrome refuses.
- [An older version of the extension on another computer ignores the list] → it works there as before.
