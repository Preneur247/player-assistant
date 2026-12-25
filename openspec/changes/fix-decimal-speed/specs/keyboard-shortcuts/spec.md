## MODIFIED Requirements

### Requirement: Playback speed control
`E` SHALL increase and `Q` SHALL decrease `playbackRate` by the speed step (default 0.25), clamped to the range 0–16. The result SHALL be rounded to four decimals, so it is the exact decimal one, without a binary rounding error. When it lies between 0 and 0.0625, speeds Chrome refuses, `Q` SHALL set 0 and `E` 0.0625. `R` SHALL reset `playbackRate` to 1. All three SHALL stop further propagation.

#### Scenario: Speed clamped at the maximum
- **WHEN** the playback rate is 15.9, the speed step is 0.25 and the user presses `e`
- **THEN** the playback rate becomes 16

#### Scenario: Decimal speed step
- **WHEN** the playback rate is 1, the speed step is 0.1 and the user presses `q` ten times
- **THEN** the playback rate goes 0.9, 0.8, 0.7 and so on, down to 0

#### Scenario: Speed Chrome refuses
- **WHEN** the speed step is 0.05 and the user presses `q` at 0.1, then `e`
- **THEN** the playback rate becomes 0, then 0.0625

#### Scenario: Reset speed
- **WHEN** the user presses `r`
- **THEN** the playback rate becomes 1.0
