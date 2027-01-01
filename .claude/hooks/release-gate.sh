#!/bin/bash
# Release gate for Scene Builder.
# Runs before every Bash command Claude Code (or any agent) wants to run.
# - Always blocks force pushes and direct pushes to main.
# - Blocks merges, tags, uploads and releases when nobody can be asked (bypass or dontAsk modes).
# - Otherwise makes Claude Code ask Alex, with a reason, before any merge or release step.
# No jq needed: it reads the raw hook JSON. Works with macOS (BSD) and GNU sed.

INPUT=$(cat)
CMD=$(printf '%s' "$INPUT" | sed -nE 's/.*"command"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\1/p' | head -1)
MODE=$(printf '%s' "$INPUT" | sed -nE 's/.*"permission_mode"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/p' | head -1)

[ -z "$CMD" ] && exit 0

deny() { echo "Release gate: $1" >&2; exit 2; }

# 1. Never allowed.
if printf '%s' "$CMD" | grep -Eq 'git[[:space:]].*push.*(--force|[[:space:]]-f([[:space:]]|$)|\+[A-Za-z])'; then
  deny "force pushes are never allowed. Stop and tell Alex."
fi
if printf '%s' "$CMD" | grep -Eq 'git[[:space:]].*push[[:space:]].*[[:space:]:](main|master)([[:space:]]|$)'; then
  deny "pushing straight to main is not allowed. Open a pull request instead."
fi

# 2. Merge and release steps.
if printf '%s' "$CMD" | grep -Eq '(git[[:space:]].*merge[[:space:]])|(git[[:space:]].*tag[[:space:]]+(-[as][[:space:]]+)?v?[0-9])|(git[[:space:]].*push.*--tags)|(gh[[:space:]]+pr[[:space:]]+merge)|(gh[[:space:]]+release)|fastlane|altool|(xcodebuild.*-exportArchive)|(xcrun[[:space:]]+notarytool)'; then
  case "$MODE" in
    bypassPermissions|dontAsk)
      deny "merges and releases need Alex's live approval, and this session can't ask him (mode: $MODE). Stop and tell Alex." ;;
  esac
  cat <<JSON
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"Release gate: this merges code or ships a build. Approve only if you have read the PR review or the release brief in docs/team/releases/."}}
JSON
  exit 0
fi

exit 0
