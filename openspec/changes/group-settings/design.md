# Design

## Context

Version 2.0.0, in the Chrome Web Store, keeps six settings in `chrome.storage.sync`, each under its own key. Versions before it kept the three steps in `chrome.storage.local` under `*_offset` keys. More settings are planned.

## Goals / Non-Goals

**Goals:**
- One shape for the settings in the code and in storage.
- Adding a setting means adding its type and default, without another move of what is stored.
- Users keep their settings when updating from any version.

**Non-Goals:**
- Changing what the settings do.

## Decisions

- **Each group is one storage item.** Alternative: groups in the code over flat keys in storage; rejected, since the names would have to be translated on every read and save.
- **A stored group is laid over the defaults, setting by setting.** `chrome.storage` fills in defaults for whole items only, so a setting added to a group later would otherwise be missing for everyone who has saved that group.
- **Saving writes the whole group at once, without reading it first**, so a scroll that ends as the popup closes is still saved.
- **The old keys are removed once moved**, as the earlier move did, so storage holds each setting once.

## Risks / Trade-offs

- [Two computers change different settings of one group before Chrome has synced the first change] → the later save wins for the group. The popup reads the settings each time it opens, so this is rare.
- [Chrome syncs settings from 2.0.0 only after the extension is installed on a new computer] → the defaults apply there until the next update moves them.
- [A computer still on 2.0.0 finds its keys gone] → it uses the defaults until Chrome updates it, and then reads the groups.
