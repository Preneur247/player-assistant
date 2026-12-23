# Proposal

## Why

On Netflix the shortcuts listen for keys in the bubble phase, so Netflix's own handlers run first. A handler that stops the key keeps the shortcut from running, and one that removes the skip-intro button on `S` before Player Assistant looks for it would have the volume lowered as well. Both happen on the tests' stand-in page; whether Netflix itself does either has not been seen.

## What Changes

- The shortcuts on Netflix listen in the capture phase, as on regular sites, so they see each key before Netflix does. They still never stop it, so Netflix's own keys keep working.
- Every other listener on a page's `window` uses the capture phase too, so there is one rule for all of them. These receive the same events as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netflix-integration`: the phase the keys are handled in.

## Impact

- `extension/src/content/netflix.ts`: the key listener.
- `extension/src/content/netflix-player.ts`, `extension/src/shared/activation.ts`: the `message` and `load` listeners.
- `extension/tests/mock/netflix.spec.ts`: tests.
