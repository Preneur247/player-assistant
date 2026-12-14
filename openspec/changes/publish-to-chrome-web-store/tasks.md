# Tasks

## 1. Credentials (by the developer account owner)

- [ ] 1.1 Create a Google Cloud project with the Chrome Web Store API enabled and an OAuth client, or a service account linked to the publisher, following the current Chrome Web Store API documentation. Verify: a test call can read the item's status.
- [ ] 1.2 Add the credentials and the publisher and item IDs as GitHub Actions secrets of the repository. Verify: they are listed under the repository's Actions secrets, and nothing is committed.

## 2. Workflow

- [ ] 2.1 Add steps to `.github/workflows/release.yml`, after the GitHub release, that upload `player-assistant-v<version>.zip` to the item and submit it for review, failing the run on an error. Verify: the next release's run shows the new version as submitted in the Chrome Web Store developer dashboard.
- [ ] 2.2 Update `.claude/skills/release/SKILL.md` and `.claude/CLAUDE.md` so they no longer say the zip is uploaded by hand. Verify: neither mentions a manual upload.

## Workflow follow-up

- Archive the change with `/opsx:archive` after it is merged.
