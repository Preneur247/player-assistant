---
name: commit
description: Write and make a git commit in this repo's house style (Conventional Commits, English, no scope). Use whenever the user asks to commit changes or write a commit message, also before opening a PR: create-pr never commits.
---

# Commit

## 1. Gather context

```bash
git status --short
git branch --show-current
git diff --stat
git diff --staged --stat
```

- Read the actual diff before writing the message.
- If the current branch is the default branch, ask before committing there. When the user wants a new branch, name it `<type>/<short-kebab-description>`.

## 2. Message

Subject format: `<type>: <description>`

- Write it in English.
- `type`: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore` or `style`.
  - Mark a breaking change with `!` after the type, for example `feat!: ...`.
- **Never add a scope.** Write `feat: ...`, not `feat(netflix): ...`.
- `description`: imperative mood, lowercase start, no trailing period. Describe the change in behaviour, not the implementation.
- Keep the subject within about 72 characters.
- Add a body only when the subject cannot explain the change. Keep it to a few short lines.
- End the message with the attribution lines from the session instructions, if any.

Example: `fix: stop space from toggling playback twice on youtube`

## 3. Run the tests

Run the tests before every commit, whatever the change:

```bash
cd extension && npm test
```

- `npm test` type-checks, builds and runs both the stand-in and the real-site tests.
- If anything fails, do not commit. Tell the user what failed and why: the step or test, the error, and whether the cause is the change itself, a real site that changed, or the network. Then stop and wait for the user.
- Commit only when everything passes. Also report real-site tests that were skipped, as not checked, and tests that passed only on a retry, as flaky.
- Never commit around a failure, even when the user asked to commit.

## 4. Commit

- If the user already asked to commit, go ahead. Otherwise, show the message and the files first and wait for approval.
- If the user supplies their own message, use it **exactly as given**.
- Stage only the files that belong to this change. Never stage unrelated or secret files such as `.env` or credentials.
- Pass the message with a heredoc so the formatting survives.
- Don't push unless the user asks.
- If a hook fails, fix the cause and make a new commit. Never use `--no-verify`, and never amend a commit that was already pushed.
- Report the commit hash and subject.
