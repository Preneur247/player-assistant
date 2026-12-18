---
name: release
description: Prepare a release of the extension in this repo - a release/<version> branch from main with the version bumped by SemVer and a short CHANGELOG entry, built and tested, then a PR to main. Merging that PR runs the Test workflow on main and, when it passes, the Release workflow, which tags the version and attaches the zip to a GitHub release. Use when the user asks to release, cut or prepare a release, publish a new version, or bump the version.
---

# Release

Prepare the release on a branch and open its PR. Publishing happens when the user merges it: on main, `.github/workflows/test.yml` runs `npm test`;
when it passes, `.github/workflows/release.yml` sees the new version, zips the `extension/dist/` that Test built, tags `v<version>` and attaches the zip to the GitHub release.

## 1. Start from main

```bash
git switch main
git pull --ff-only
git status --short
```

- If there are uncommitted changes, ask the user what to do with them and stop until they answer.

## 2. What the release contains

The base is the last release:

```bash
git describe --tags --abbrev=0 --match 'v*'
```

- If there is no tag yet, the base is the commit that first set the current manifest version:
  `git log --reverse --format=%h -S'"version": "<current version>"' | head -1`.
- List the changes with `git log --format=%s <base>..HEAD` and read the diffs of any whose subject is unclear.
- If nothing since the base changes what users get (only `docs`, `test`, `ci` or `chore`), tell the user and stop.

## 3. Next version

The version is `MAJOR.MINOR.PATCH` ([SemVer](https://semver.org)), from the Conventional Commits types since the base:

| Since the base | Bump |
|---|---|
| any breaking change (`!` after the type) | MAJOR |
| otherwise any `feat` | MINOR |
| otherwise anything users get (`fix`, `perf`, `refactor`, `build`) | PATCH |

- Versions before 2.0.0 had four parts (`1.1.4.2`); bump from its first three and drop the fourth. Chrome compares versions part by part, so `1.1.5` is newer than `1.1.4.2`.
- If the user named a version, use it, as long as it is newer than the current one.

## 4. Branch, version, changelog

1. Create `release/<version>` from main, for example `release/1.2.0`.
2. Set `"version"` in `extension/src/manifest.json`. It is the only place the version is kept.
   - Remove `"version_name"` if it is there: the `dev` skill sets it to a dev build name such as `2.0.0.dev-12181136`, which a release must not show.
   - Check that `"version"` is exactly `MAJOR.MINOR.PATCH`, three whole numbers and nothing else, for example `2.0.0`; fix it before going on.
3. Add the entry at the top of `CHANGELOG.md`, in the format already there:

   ```markdown
   ## v1.2.0
   + Netflix captions find Traditional Chinese tagged with a region
   ```

   - One `+` line per change users notice, in plain words, most important first; usually 1-4 lines.
   - Combine commits that make one change. Leave out what users cannot notice, such as refactors, tests, CI and docs, unless it changes what they need (a new minimum Chrome version, for example).

## 5. Build and test

Done after the version change, so the tested build carries the new version:

```bash
cd extension && npm test
```

- `npm test` type-checks, builds `extension/dist/` and runs the stand-in and real-site tests.
- If anything fails, don't commit. Tell the user what failed and why, then stop.
- Report real-site tests that were skipped, as not checked, and tests that passed only on a retry, as flaky.

## 6. Commit and open the PR

1. Commit the manifest and the changelog with the `commit` skill, subject `chore: release v<version>`.
2. Open the PR with the `create-pr` skill, title `chore: release v<version>`. The tests in step 5 ran on this commit, so don't run them again. Background: one sentence on what the release brings. Summary: the changelog lines.
3. Report the version and why it was chosen (the commits that decided the bump), the changelog entry and the PR URL.
4. Tell the user that merging the PR runs the tests again on GitHub, in the Test workflow on main, and, if they pass, the Release workflow tags `v<version>` and attaches the zip to its GitHub release; if they fail, nothing is tagged or published and main needs a fix and a new release. Uploading the zip to the Chrome Web Store is done by hand.
