# Scene Builder agent team for Claude Code

Four agents (product manager, design lead, engineering lead, DevOps), a design guide, a fresh-context Claude review on every pull request, a weekly check for sprints, stats and OKRs, and a release gate.

## Install
The first pull request already copied the files, added the team section to `CLAUDE.md` and made the hook runnable. What's left for you:
1. Start Claude Code in the repo, accept the trust prompt, and check that all four agents load with `/agents`.
2. Turn on the PR review: run `/install-github-app` in Claude Code (or install the Claude GitHub App and add the `CLAUDE_CODE_OAUTH_TOKEN` secret yourself; see the comments at the top of the workflow file).
3. Turn on branch protection for `main` with `docs/team/branch-protection.md`.

## Use
- "@product-manager write the story and acceptance criteria for the drawing canvas undo button"
- "@design-lead draft the screen spec for the scene picker" or "@design-lead review the screens in PR 12"
- "@engineering-lead build issue 12" then mark the PR ready for review; the Claude review comments, then "@engineering-lead resolve the review comments and give a verdict"
- "@devops merge PR 12" (Claude Code asks you first)
- "@product-manager prepare release 1.0.0 for TestFlight", try the TestFlight build with your kids, add what you saw to the brief, then say "approve 1.0.0"
- Weekly: the weekly check drafts the sprint plan and stats, and after an agent's first two weeks of use suggests keeping, merging or removing it (`docs/team/agent-review.md`); paste `docs/team/weekly-check.md` into Claude Code if it isn't scheduled.
- Every agent ends its reply with a short Handoff block: task, result, sources, what's open, and who acts next.

## The release gate
1. The product manager can only recommend; it marks briefs `Awaiting Alex`.
2. `.claude/settings.json` makes Claude Code ask you before any push, merge, tag, Xcode export, fastlane or upload command, and turns off bypass mode.
3. `.claude/hooks/release-gate.sh` always blocks force pushes and pushes straight to main, and blocks merge and release commands in any mode where you can't be asked.
4. GitHub branch protection on `main` requires a pull request, resolved review comments and passing checks.
