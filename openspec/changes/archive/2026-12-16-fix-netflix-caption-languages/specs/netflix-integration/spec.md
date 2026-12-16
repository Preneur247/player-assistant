## MODIFIED Requirements

### Requirement: Caption language toggle
`C` SHALL switch the text track to the first available track that is Traditional Chinese or English and is not in the language of the current track. A track's language comes from its BCP 47 code read for language and script, whatever region it names: Traditional Chinese is Chinese in traditional characters, English is any English. A code that cannot be read matches neither language.

#### Scenario: Toggle from Chinese to English
- **WHEN** the current subtitle is `zh-Hant` and an `en` track exists
- **THEN** pressing `c` switches subtitles to English, and pressing it again switches back to Traditional Chinese

#### Scenario: Traditional Chinese tagged with a region
- **WHEN** the current subtitle is English and the only Chinese track in traditional characters is tagged `zh-TW`, `zh-HK`, `zh-Hant-TW` or `zh-Hant-HK`
- **THEN** pressing `c` switches subtitles to that track

#### Scenario: Simplified Chinese and Cantonese are skipped
- **WHEN** the current subtitle is English and Netflix lists `zh-CN` and `yue` before a `zh-HK` track
- **THEN** pressing `c` switches subtitles to the `zh-HK` track

#### Scenario: Several tracks in the same language
- **WHEN** the current subtitle is English and both `zh-Hant-TW` and `zh-Hant-HK` tracks exist
- **THEN** pressing `c` switches subtitles to whichever of them Netflix lists first

#### Scenario: Unreadable code
- **WHEN** a track's BCP 47 code cannot be read as a language tag
- **THEN** that track is never chosen by `c`

#### Scenario: Neither language available
- **WHEN** neither a Traditional Chinese nor an English text track exists other than in the current track's language
- **THEN** the subtitle track is unchanged
