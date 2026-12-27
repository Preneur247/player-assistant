---
name: dev
description: >-
  Base development rules for this repo (player-assistant, a Chrome extension).
  Use at the start of ANY development work here — new feature, bugfix, hotfix,
  refactor, review, test, or "is this ready to merge" — before planning or
  editing code.
---

# dev

Entry point for development in this repo. Run the steps in order.

```
PROJECTS_ROOT="$HOME/Library/Mobile Documents/com~apple~CloudDocs/Elliot/Preneur247/Projects"
REPO="$PROJECTS_ROOT/player-assistant"
```

(The path has spaces — always quote it.)

## Step 1 — Pick where to work

Check whether the current checkout already holds other work:

```bash
git status --short
git log --oneline origin/main..HEAD
```

It does when there are uncommitted changes, or the branch has commits that are
not merged yet. PRs are squash-merged, so a merged branch still lists its
commits: check its PR with `gh pr view` before counting them.

- **No other work, or the task continues that work:** stay in this checkout.
- **The task is something else:** do it in a new worktree from `main`, and leave
  the current checkout as it is. Do not switch its branch, or stash or commit
  its changes.

```bash
git -C "$REPO" fetch origin main
git -C "$REPO" worktree add --no-track -b <type>/<name> "$REPO/.claude/worktrees/<name>" origin/main
```

- Do everything in the worktree from then on, and tell the user its path and
  branch.
- Run `npm install` in its `extension/` before building or testing.
- Chrome loads `$REPO/extension/dist/`, not the worktree's. After a build for the
  user to load, copy it there without asking, and tell them that the next build
  in `$REPO` replaces it:

  ```bash
  rsync -a --delete "$REPO/.claude/worktrees/<name>/extension/dist/" "$REPO/extension/dist/"
  ```

- Once its PR is merged, offer to remove it with `git worktree remove`.

## Step 2 — Read the current behavior

Before planning, designing or editing anything, read the specs under
`openspec/specs/` that the change touches. They describe how the extension
behaves today and are what the change's delta specs are written against.

## Step 3 — OpenSpec flow

Run every change in this order:

```
propose → validate → apply → verify → archive
```

| Step | Run | What it does |
|---|---|---|
| propose | `/opsx:propose` | Creates the change under `openspec/changes/<name>/` with its proposal, delta specs and `tasks.md`. |
| validate | `openspec validate <name> --strict` | Checks the documents only, not the code. Run it right after propose and fix any error before writing code. |
| apply | `/opsx:apply` | Implements `tasks.md`. |
| verify | `openspec validate <name> --strict`, then the checks below | `npm test` is the automated gate; the rest is manual. |
| archive | `/opsx:archive` | Only after verify passes. Merges the delta specs into `openspec/specs/`. |

`/opsx:verify` is not installed. At the verify step:

1. Check the code against each requirement and scenario in the change's specs
   yourself, and add or update the Playwright tests in `extension/tests/` that
   cover them: `mock/` for the behavior, `real/` when it depends on how real
   sites behave.
2. Run `npm test` in `extension/`, which runs both the stand-in and the real
   sites; every test must pass. Report skipped real-site tests as not checked.
   If a real site fails, find out whether the site changed before changing the
   extension.
3. If Netflix code changed, load `extension/dist/` as an unpacked extension at
   `chrome://extensions` and try it on a `netflix.com/watch/...` page: the
   tests only use a stand-in for Netflix.
4. Tell the user what you checked and what you did not. If you could not run
   the browser check, say so; never report it as passed.

### Code style

Apply these to code you write or change; do not reformat untouched files.

1. **Keep it clean and readable.** Prefer the best-practice shape over
   stacking special cases. When a change keeps adding branches, flags or
   helper functions, step back and simplify instead.
2. **No logic only for logging.** Log with what the code already has; do not
   add a variable, branch or helper just to make a log line.
3. **Short comments about the code as it is now.** No change history,
   review or design discussion, or other detail a reader of the current
   code does not need.

   ```js
   // ✗ Switched to a timer after the YouTube double-toggle report.
   // ✓ Deferred so the site's own handler can run first.
   ```
4. **Keep object literals consistent.** When an object literal is split
   across lines, split the objects nested in it the same way, one property
   per line.

   ```js
   // ✗
   LIMITS: Object.freeze({
       speed: Object.freeze({ min: 0, max: 16 })
   })
   // ✓
   LIMITS: Object.freeze({
       speed: Object.freeze({
           min: 0,
           max: 16
       })
   })
   ```

The repo's `.claude/CLAUDE.md` adds to these rules.

## Step 4 — Dev version name

While a version is in development, `extension/src/manifest.json` has a
`"version_name"`, which `chrome://extensions` shows in place of the version, so
the user can tell which build Chrome has loaded:

```
"version_name": "<next version>.dev-<MMDDHHmm>"
```

- `<next version>` is the version being developed, as planned with the user,
  for example `2.0.0`. Ask if it is not known.
- `<MMDDHHmm>` is the local date and 24-hour time of the build:
  `date +%m%d%H%M`, for example `12181136` for 18 December, 11:36.
- Update it every time you rebuild `extension/dist/` for the user to load in
  Chrome, before the build, and tell them the new name.
- Never change `"version"` for this: Chrome accepts only numbers there, and a
  new `"version"` reaching main publishes a release. The `release` skill
  removes `"version_name"`.

## Step 5 — Commits and PRs

Use the `commit` and `create-pr` skills, and the `release` skill to publish a version.
