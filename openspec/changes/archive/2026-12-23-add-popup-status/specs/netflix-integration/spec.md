## ADDED Requirements

### Requirement: Watched video in the media session
The page script SHALL set the browser's media session metadata to the watched episode's title and still, or a film's title and artwork, from the video metadata Netflix has loaded for the watched player's movie id. It SHALL check on every time update of a video, set it again when the id changes, and clear it when no episode is watched. Until Netflix has loaded the id's metadata, it SHALL leave the media session as it is.

#### Scenario: Episode
- **WHEN** an episode plays on a watch page
- **THEN** the status names the episode by its own title, without the show's, and its cover is the episode's still

#### Scenario: Next episode in the same video
- **WHEN** Netflix moves on to the next episode without replacing the video
- **THEN** the status names the next episode, with its still

#### Scenario: Film
- **WHEN** a film plays
- **THEN** the status names the film, and its cover is the film's artwork
