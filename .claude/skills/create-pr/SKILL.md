---
name: create-pr
description: Write a pull request title and description in this repo's house style (English Conventional Commits title; English Background / Summary body), run the tests, then push and open the PR with gh without asking first. It never commits; uncommitted changes are left to the commit skill. Use when the user asks to open, create or draft a PR, or to write a PR title or description.
---

# Create PR

Write the PR, run the tests, then push and open it without asking the user first; show what was opened afterwards.
This skill never commits. The PR covers the commits already on the branch; uncommitted changes are committed with the `commit` skill, and only when the user says so.
The repo uses **Squash and merge**, so the PR title becomes the commit on `main`. The title must follow Conventional Commits.

## 1. Gather context

Run these and read the output:

```bash
git status --short
git branch --show-current
git log --oneline <base>..HEAD
git diff <base>...HEAD --stat
```

- `<base>` is the repo's default branch (`gh repo view --json defaultBranchRef -q .defaultBranchRef.name`) unless the user names another base.
- If `git status --short` shows uncommitted changes, ask the user whether to commit them first and stop until they answer. If they say yes, commit with the `commit` skill, then come back here; otherwise draft the PR from the commits alone.
- Read the actual diff, not only the stat, before writing anything.
- Note any OpenSpec change, issue or parent PR the change is based on. Link it in Background only if the user mentioned it or the change is clearly derived from it.

## 2. Branch

- If the current branch is the default branch, create a new branch first.
- Name it `<type>/<short-kebab-description>`, for example `fix/youtube-play-pause` or `feat/netflix-skip-recap`.
- `<type>` is one of the Conventional Commits types in step 3.
- Don't rename an existing branch.

## 3. Title

Format: `<type>: <description>`

- Write the title in English.
- `type`: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore` or `style`.
  - Mark a breaking change with `!` after the type, for example `feat!: ...`.
- **Never add a scope.** Write `feat: ...`, not `feat(netflix): ...`. This applies to both the PR title and every commit message.
- `description`: imperative mood, lowercase start, no trailing period.
  - Describe the change in behaviour, not the implementation.
- Keep the whole title within about 72 characters.

Example: `fix: stop space from toggling playback twice on youtube`

## 4. Description

Write the body in English.

```markdown
## Background
<1–2 sentences: why the change is made>

## Summary
- <one key point, one sentence>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

**The guiding principle: state only the key points, never the details.** When unsure whether something belongs, leave it out.

Reference example. Aim for this level of brevity or shorter:

```markdown
## Background
YouTube already toggles playback on Space, so with Player Assistant on top the video was toggled twice and would not pause.

## Summary
- Player Assistant no longer toggles playback when the site has already handled Space
- Fullscreen and mute shortcuts avoid the same double toggle
```

Rules:

- **Background**: one or two sentences on why the change is made. No implementation detail.
  - When the change follows an OpenSpec change, an issue or a parent PR, a single line that links them is enough. Don't restate what they say.
  - Otherwise state the problem and its impact in plain words.
- **Summary**: this section must be **as short as possible**. Plain text, one short sentence per bullet, usually 2–3 bullets and never more than 5.
  - Each bullet is one key point that fits on a single line.
  - Before showing the draft, reread every bullet and cut whatever a reviewer could learn from the diff.
  - Describe what changed from the user's point of view, not how the code does it.
  - No technical detail unless a reviewer cannot understand the change without it.
    - Leave out function names, file paths, storage keys and message names.
    - Name a key, site or setting only when it is itself the point of the change, as in the example.
  - Don't list the same change twice in different words.
  - If a bullet needs a second sentence to explain itself, it is too detailed. Cut it down or drop it.
- **Plain wording in Background and Summary**:
  - Don't append code or identifiers in parentheses, such as `toggle playback (\`keyboardAction\`)`. Say it in words, or leave it out.
  - Use backticks only for the rare term that must stay exact. Use at most one or two in the whole description.
  - Avoid parenthetical asides in general. Write a separate short sentence instead.
- Use only the Background and Summary sections. Don't add Follow-ups, Future work or any other section.
- Never add a Test plan section.
- Use the footer line given by the session's attribution instructions, if any. Otherwise use the footer shown above.

### Umbrella PR (a change split into several PRs)

Replace Summary with:

```markdown
## Prerequisites
- #<PR> <name>

## PR Breakdown

### PR1 — <title>
<one sentence on its purpose>

- <key point, plain text>
```

Keep each PR's bullets to the key points; skip technical detail.

## 5. Run the tests

Run the tests on the branch as it will be pushed:

```bash
cd extension && npm test
```

- `npm test` type-checks, builds and runs both the stand-in and the real-site tests.
- If anything fails, do not push or open the PR. Tell the user what failed and why: the step or test, the error, and whether the cause is the change itself, a real site that changed, or the network. Then stop and wait for the user.
- Go on only when everything passes. Also report real-site tests that were skipped, as not checked, and tests that passed only on a retry, as flaky.
- Never open a PR around a failure, even when the user asked to open it.

## 6. Push, open

Go ahead once the tests pass; don't ask for approval. If the user supplied their own title or description, use it **exactly as given**.

1. Push with `git push -u origin <branch>`.
2. Create the PR. Pass the body through a file so the formatting survives:

```bash
gh pr create --base <base> --title "<title>" --body-file <tmp-file>
```

3. Report the PR URL, the title, the full description in a fenced `markdown` block, and the commits it contains. Pull requests get no CI run; merging one runs the Test workflow on main, then the Release workflow when the manifest version is new.
   - If the user then edits the title or description, update the PR with `gh pr edit` using their text **exactly as given**, and don't re-add anything they removed.
4. Don't enable auto-merge or request reviewers unless the user asks.

If a hook or check fails, fix the cause and ask the user before committing the fix with the `commit` skill. Never use `--no-verify`, and never amend or force-push a commit that was already pushed.
