# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Video details read once per source`
- TO: `### Requirement: Video details follow the page`

## MODIFIED Requirements

### Requirement: Video details follow the page
The site and title SHALL be read on every status request. The cover SHALL be read on every status request until the video has a frame and the cover is a thumbnail, which SHALL then be kept until the video's source or the page's media session metadata changes.

#### Scenario: Next video of a playlist
- **WHEN** the controlled video's source changes to another video
- **THEN** the next status gives the new video's title and cover

#### Scenario: Page renamed
- **WHEN** the page changes its title without changing the video's source, and gives the browser's media controls no title
- **THEN** the next status gives the new title

#### Scenario: Picture after a black frame
- **WHEN** a status gave the site's icon because the video's frame was all black, and the same video then shows a picture
- **THEN** the next status gives the picture as the cover thumbnail

#### Scenario: Thumbnail while the video plays
- **WHEN** a status gave the video's frame as the cover thumbnail, and the same video then shows another picture
- **THEN** the next status gives the same thumbnail
