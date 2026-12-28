# Spec Delta

## Purpose

Lets the user keep Player Assistant off on the sites they choose, excluding and including them from the popup, while it goes on working everywhere else.

## ADDED Requirements

### Requirement: Excluded site stays off
On an excluded site, no video SHALL turn on, neither by a click nor by playing, and every key SHALL reach the site as if Player Assistant were not there. The toolbar icon SHALL stay off.

#### Scenario: Clicking and playing
- **WHEN** the site is excluded and the user clicks a video, or a video starts playing
- **THEN** no video turns on and the toolbar icon stays off

#### Scenario: Keys
- **WHEN** the site is excluded, a video was clicked and the user presses D
- **THEN** the site gets the key, and the video does not seek

#### Scenario: Netflix
- **WHEN** netflix.com is excluded and the user clicks the video of a watch page
- **THEN** no video turns on

### Requirement: Pages a site covers
A site SHALL be the host name of the tab's page, without a leading `www.`; a page without one, such as a local file, has no site. The tab's page SHALL decide for all its iframes, whatever site they are from. Another subdomain SHALL count as another site.

#### Scenario: Iframe of another site
- **WHEN** blog.test is excluded and a page on it has a video from video.test in an iframe
- **THEN** that video does not turn on

#### Scenario: Excluded site inside another site's page
- **WHEN** video.test is excluded and a page on blog.test has a video from video.test in an iframe
- **THEN** that video turns on as usual

#### Scenario: Subdomain
- **WHEN** youtube.com is excluded
- **THEN** www.youtube.com is excluded too, and music.youtube.com is not

### Requirement: Excluding takes effect at once
Excluding a site SHALL turn off its controlled video in every open tab at once, without reloading. Including it SHALL let videos turn on again at once, also one that is playing, as the "Video playing" setting allows. A page the browser shows again on going back SHALL follow the current list.

#### Scenario: Excluded while a video is on
- **WHEN** a video is on and the user excludes the site
- **THEN** the video turns off, the toolbar icon turns off, and the keys go to the site

#### Scenario: Included while a video plays
- **WHEN** the site is excluded, a video plays there and the user includes the site
- **THEN** that video turns on within about a second

#### Scenario: Clicks outside a video while excluded
- **WHEN** "You click outside the video" is on, the user clicks outside a playing video on an excluded site, and then includes the site
- **THEN** the video turns on

#### Scenario: Going back to a page
- **WHEN** a video is on, the user goes to another site, excludes the first site, and goes back
- **THEN** no video is on there

### Requirement: Site button
The popup's header SHALL have a button with the icon of the current tab's site, or its first letter when the icon does not load, on every tab and page of the popup. It SHALL have an arrow, since it opens a card. It SHALL be lighter than the header while the site is in use, and darker with a gray icon while it is excluded. It SHALL be hidden on a page without a site and one Player Assistant does not run on.

#### Scenario: Site in use
- **WHEN** the user opens the popup on a site that is not excluded
- **THEN** the header has the site's button, lighter than the header

#### Scenario: Chrome's own page
- **WHEN** the user opens the popup on `chrome://version`
- **THEN** the header has no site button

#### Scenario: Tab goes to another site
- **WHEN** the tab loads a page of another site while the popup is open
- **THEN** the button shows the new site within a second

### Requirement: Site card
The site button SHALL open a card, never change anything by itself. The card SHALL show the site's icon and name, "Player Assistant is on" or "Player Assistant is off", a button "Exclude this site" or "Include this site", and a row "Excluded sites" with their number, which opens the Excluded sites page. Excluding or including SHALL close the card. The site button, Escape and a click outside the card SHALL close it without a change.

#### Scenario: Excluding
- **WHEN** the user opens the card and clicks "Exclude this site"
- **THEN** the site is saved as excluded, the card closes and the site button turns dark with a gray icon

#### Scenario: Including
- **WHEN** the site is excluded and the user opens the card
- **THEN** it says "Player Assistant is off", and "Include this site" removes the site from the list and closes the card

#### Scenario: Closing without a change
- **WHEN** the card is open and the user presses Escape
- **THEN** the card closes, nothing is saved, and the site button has the focus

### Requirement: Status on an excluded site
On an excluded site, the Status tab SHALL show, in its middle, a gray icon, "<site> is excluded", the line "Player Assistant still works on other sites." and an "Include this site" button. Clicking the icon or the button SHALL include the site.

#### Scenario: Excluded
- **WHEN** video.test is excluded and the user opens the popup there
- **THEN** Status shows "video.test is excluded", and not "No video turned on"

#### Scenario: Including from Status
- **WHEN** the user clicks the icon or "Include this site" there and no video plays
- **THEN** the site is removed from the list and Status shows "No video turned on"

### Requirement: Excluded sites page
The "Excluded sites" page SHALL show the line "Player Assistant stays off on these sites, and every key is left to the site.", the excluded sites in the order they were added, each with a ✕ that includes it again, and last a row "Add a site". The current tab's site SHALL be marked "This site".

#### Scenario: List
- **WHEN** two sites are excluded, one of them the current one, and the user opens the page
- **THEN** it lists both in the order they were added, and only the current one is marked "This site"

#### Scenario: Removing
- **WHEN** the user clicks the ✕ of the current site
- **THEN** it leaves the list and the site button is light again

### Requirement: Adding a site
Clicking "Add a site" SHALL turn that row into a focused field with an "Add" button. The field SHALL hold the current site, selected, unless it is excluded already or there is none; it is then empty, with `example.com` as a hint. Add or Enter SHALL add the site at the end of the list and bring the row back. Escape, or leaving the field and its button, SHALL bring the row back without adding.

#### Scenario: Current site
- **WHEN** the current site is not excluded and the user clicks "Add a site", then "Add"
- **THEN** the current site is last in the list and marked "This site", and the site button is dark with a gray icon

#### Scenario: Current site already excluded
- **WHEN** the current site is excluded and the user clicks "Add a site"
- **THEN** the field is empty

#### Scenario: Escape
- **WHEN** the user types in the field and presses Escape
- **THEN** "Add a site" is back and nothing is saved

### Requirement: Checking an added site
A typed site SHALL be reduced to its site name, also from a whole address. Text that is not `localhost`, a host name with a dot or the current site SHALL be refused: the field shakes in red, keeps the text and shows "Enter a site, such as example.com" until the text changes. A site already in the list SHALL not be added again; its row SHALL be highlighted for a moment instead. A site Chrome refuses to save SHALL be refused the same way, without the line.

#### Scenario: Whole address
- **WHEN** the user enters `https://www.Example.com/watch?v=1`
- **THEN** `example.com` is added

#### Scenario: Not a site
- **WHEN** the user enters `not a site`, `youtube` or nothing
- **THEN** the field shows the line, keeps the text and nothing is saved

#### Scenario: Already in the list
- **WHEN** the user enters a site that is in the list
- **THEN** its row is highlighted and the list stays as it is
