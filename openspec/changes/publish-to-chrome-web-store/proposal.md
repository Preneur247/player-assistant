# Proposal

## Why

Merging a release PR already tags the version and attaches the extension's zip to a GitHub release, but the zip still has to be uploaded to the Chrome Web Store by hand. Publishing from the same workflow would make a merged release reach users with no manual step.

## What Changes

- After the Release workflow attaches the zip, it uploads the same zip to the Chrome Web Store item (`igdagoipdgdcidbkflnildofndcbnfff`) through the Chrome Web Store API and submits it for review.
- The workflow signs in with credentials kept as GitHub Actions secrets; none are stored in the repo.
- A failed upload or submission fails the workflow run, with the GitHub release left as it is so the zip can still be uploaded by hand.
- The `release` skill and `.claude/CLAUDE.md` stop telling the user to upload the zip by hand.

## Capabilities

### New Capabilities

None: this is release tooling, not extension behavior.

### Modified Capabilities

None.

## Impact

- `.github/workflows/release.yml`: upload and submit steps after the GitHub release.
- GitHub repository secrets for the Chrome Web Store API, set up once by the owner of the Chrome Web Store developer account.
- `.claude/skills/release/SKILL.md`, `.claude/CLAUDE.md`.
