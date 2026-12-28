# Branch protection for main (Alex sets this up once)

Where: GitHub > Scenebuilder repo > Settings > Branches > Add branch ruleset (or "Add rule"), target branch `main`.
Free on a public repo; a private repo needs GitHub Pro.

Turn on:
- [ ] **Require a pull request before merging.** Set required approvals to **0**: the agents work as you, and GitHub doesn't let you approve your own PR. Your merge click (after Claude Code asks you) is the approval.
- [ ] **Require conversation resolution before merging**, so every comment from the Claude review is answered or fixed first.
- [ ] **Require status checks to pass**, and pick the test and lint checks once DevOps has set up CI. Add "Code Review" too if you want the review to have run before merge.
- [ ] **Require branches to be up to date before merging.**
- [ ] **Block force pushes.**
- [ ] **Restrict deletions.**
- [ ] **Do not allow bypassing the above settings** (include administrators), so a slip from your own laptop can't land on main either.

Check it worked: try `git push origin main` from a test change. GitHub should refuse it.
