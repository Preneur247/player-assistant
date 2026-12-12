# Spec Delta

## MODIFIED Requirements

### Requirement: Volume control
`W` SHALL increase and `S` SHALL decrease the volume by the volume offset (whole percent, default 10). The current volume SHALL be taken in whole percent, and the result clamped to 0–100%. If the video is muted, adjusting volume SHALL unmute it first. Both SHALL stop further propagation.

#### Scenario: Volume up while muted
- **WHEN** the video is muted at volume 0.5 and the user presses `w`
- **THEN** the video is unmuted and the volume becomes 0.6

#### Scenario: Volume clamped at the maximum
- **WHEN** the volume is 0.95, the volume offset is 10 and the user presses `w`
- **THEN** the volume becomes 1.0
