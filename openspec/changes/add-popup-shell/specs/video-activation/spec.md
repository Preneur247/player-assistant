# Spec Delta

## ADDED Requirements

### Requirement: Toolbar icon reflects activation
When a video is activated, the content script SHALL send an `action: on` message to the background worker at once, which SHALL set the per-tab toolbar icon to the colored on icon. When a video is deactivated, it SHALL send `action: off`, and the background worker SHALL restore the gray off icon for that tab. The popup SHALL open whether or not a video is activated (see `popup-settings`).

#### Scenario: Activation updates the icon
- **WHEN** a video is activated in a tab
- **THEN** that tab's toolbar icon shows the "on" image

#### Scenario: Inactive tab shows the off icon
- **WHEN** no video has been activated in a tab
- **THEN** the toolbar icon shows the "off" image, and clicking it still opens the popup

## REMOVED Requirements

### Requirement: Toolbar icon and popup reflect activation
**Reason**: The popup no longer turns on and off with activation; the icon part is kept in Toolbar icon reflects activation.
**Migration**: None. The popup opens on every tab (see `popup-settings`).
