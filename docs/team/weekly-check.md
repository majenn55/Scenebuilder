# Weekly check (sprint notes, stats and OKRs)

Replaces the agility coach and product ops analyst agents. Runs once a week as a scheduled task in Claude Duet, or paste the prompt into Claude Code on the Mac mini.

## Prompt

Weekly Scene Builder check for Alex. Alex has about 5 hours a week for Scene Builder. Read only; change nothing.

1. Read the Scenebuilder repo on GitHub: open and recently closed issues, pull requests from the last 7 days (merged, open, waiting on review), the result of the latest checks on main, and the files docs/team/OKRs.md, the newest file in docs/team/sprints/ the newest file in docs/team/metrics/, and docs/team/agent-review.md. If the repo has no code or issues yet, say that in one line and skip to step 4.
2. Last week: what was done against the sprint goal, what carries over and why.
3. Hygiene, only what needs action: PRs open more than 3 days or with unresolved review comments, issues in progress with no branch or PR, failing checks on main, work not in the sprint.
4. Agent review: for each agent in docs/team/agent-review.md whose review date has passed and has no decision yet, give one line: keep, merge (into which agent) or remove, with the evidence (commits with an `Agent:` line, pull request verdicts, specs, briefs, what Alex said). If no agent has been used yet, say so in one line. Leave out the Claude PR review, release gate and branch protection. Only suggest; Alex decides.
5. OKRs: each key result with its latest number and whether it is on track. Use only numbers from the repo files or numbers Alex has shared; if a number is missing, ask Alex for it (for example TestFlight testers and crash-free sessions from App Store Connect). Never suggest a third-party analytics or ads SDK.
6. Next week: propose a one-sentence sprint goal and 3 to 6 items that fit about 5 hours, sized S (under 1 hour) or M (1 to 3 hours), with anything larger split. Must-haves first, one stretch item last.
7. Write the text of next week's sprint file (docs/team/sprints/<next Monday>.md) and, if there are new numbers, the weekly metrics note, ready for Alex to save. Don't push, merge, comment on GitHub or open issues.

Post it as one short message: the sprint goal first, then what needs Alex this week, then the rest. End by asking whether to save the sprint file and lock in the goal, and, if an agent review is due, which of the suggested agent changes Alex wants.
