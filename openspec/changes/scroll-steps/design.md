# Design

## Context

Steps are kept in `chrome.storage.sync`, which accepts at most 120 writes a minute. A mouse wheel sends one large event per notch on Windows, a small one per slow notch on macOS, and a trackpad sends a stream of small ones, followed by momentum.

## Decisions

- **Once when a scroll starts, then once per 60 pixels.** The first event always counts, so a single slow notch changes the step on every system. After that the distance counts, so a trackpad does not race through the values. A fixed number of pixels alone would need several slow notches on macOS, and a change per event would jump dozens of steps on a trackpad.
- **Saved when the scroll stops.** Saving every step could pass the write limit, and the writes above it are lost. The live value changes at once, so − and + go on from it, and closing the popup saves what is left.
- **Up raises the step**, as in the browser's own number fields, following the system's scroll direction.

## Risks

- A popup closed within 200 ms of a scroll saves from its `pagehide` event; a mock test covers it.
