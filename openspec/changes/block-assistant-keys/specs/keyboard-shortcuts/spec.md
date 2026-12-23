# Spec Delta

## ADDED Requirements

### Requirement: Standard keys and assistant keys
The shortcut keys on every site SHALL form two groups. Standard keys, `Space`, `M` and `F`, are keys sites often have themselves for the same action, and SHALL always reach the site. Every other shortcut key is an assistant key, Player Assistant's own, and SHALL be kept from the site by stopping the event's propagation, except where `netflix-integration` says otherwise. A key that is a shortcut only on Netflix SHALL be no shortcut on regular sites.

#### Scenario: Assistant key
- **WHEN** a video on a regular site is active and the user presses `d` or `5`
- **THEN** the video seeks and a handler of the site added after Player Assistant's, or further in than `window`, does not receive the key

#### Scenario: Standard key
- **WHEN** a video on a regular site is active and the user presses `m`
- **THEN** the site receives the key

#### Scenario: Netflix key on a regular site
- **WHEN** a video on a regular site is active and the user presses `c`
- **THEN** Player Assistant takes no action and the site receives the key

### Requirement: No keypress for keys kept from the site
The content script SHALL prevent the default of the `keydown` of every key it keeps from the site, so that the browser sends no `keypress` for it. The site still receives the `keyup`.

#### Scenario: Site that listens to keypress
- **WHEN** a video on Vimeo, which opens its debug panel on the `keypress` of `d`, is active and the user presses `d`
- **THEN** the video seeks forward and the debug panel does not open

## MODIFIED Requirements

### Requirement: Jump to start, end and percentage
`Home` SHALL seek to 0 and `End` SHALL seek to the duration, both preventing the default page scroll and stopping propagation. The number keys `0`–`9` SHALL seek to 0%–90% of the duration and stop propagation. A number key is recognized by its position, on the top row or on the numeric keypad, so it works whatever character the keyboard layout gives it.

#### Scenario: Jump to 30%
- **WHEN** the video is 10 minutes long and the user presses `3`
- **THEN** the video seeks to 03:00

#### Scenario: Numeric keypad
- **WHEN** the video is 10 minutes long and the user presses `7` on the numeric keypad
- **THEN** the video seeks to 07:00

#### Scenario: Layout where the top row types symbols
- **WHEN** the video is 10 minutes long and, on a French AZERTY keyboard, the user presses the top-row key marked `3` without Shift, which types `"`
- **THEN** the video seeks to 03:00

#### Scenario: Home does not scroll the page
- **WHEN** the user presses `Home`
- **THEN** the video seeks to the beginning and the page does not scroll to the top
