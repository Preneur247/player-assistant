## MODIFIED Requirements

### Requirement: Status of the controlled video
When a video is turned on in the tab, the Status tab SHALL show its cover, title and site, whether it is playing or paused, and three rows: Time, as the current and the total time, Speed, and Volume. Each row SHALL have a bar filled by the value's share of the duration, the highest speed or the highest volume. A time the video does not know yet, or a live stream's total time, SHALL show as `--:--`. The speed SHALL show with four decimals at most.

#### Scenario: Video turned on
- **WHEN** a paused video at 0:12 of 1:00, at speed 1.5 and volume 40% is turned on, and the user opens the popup
- **THEN** Status shows the video's title and site, "Paused", Time `0:12 / 1:00`, Speed `1.5x` and Volume `40%`

#### Scenario: Playing
- **WHEN** the controlled video plays
- **THEN** Status shows "Playing"

#### Scenario: Speed with a long decimal
- **WHEN** the site sets the video's speed to 0.7000000000000001
- **THEN** Speed shows `0.7x`

### Requirement: Shortcut step checks
A shortcut step typed in a field SHALL be digits with at most one decimal point; any other text, such as `1e-7`, SHALL be rejected. A volume step SHALL be rounded to a whole percent. A number whose text is longer than 5 characters, or that is below the minimum (time 0.001, speed 0.001, volume 1), SHALL be rejected; a number above the maximum (time 99999, speed 16, volume 100) SHALL be saved as the maximum.

#### Scenario: Above the maximum
- **WHEN** the user enters `17` for Speed
- **THEN** the field shows `16` and the speed step is saved as 16

#### Scenario: Fractional volume
- **WHEN** the user enters `5.5` for Volume
- **THEN** the field shows `6` and the volume step is saved as 6

#### Scenario: Unusable input
- **WHEN** the stored time step is 7 and the user enters `0`, `-1`, `abc`, `12abc`, `1e-7`, `0.0000001`, nothing, or `123456` for Time
- **THEN** the field shows `7` again and nothing is saved

#### Scenario: Smallest step typed
- **WHEN** the user enters `0.001` for Speed
- **THEN** the speed step is saved as 0.001
