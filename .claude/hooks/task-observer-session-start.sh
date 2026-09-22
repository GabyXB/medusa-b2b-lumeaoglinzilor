#!/bin/sh
# SessionStart hook for task-observer: injects the activation instruction
# plus current review state (open observation count, last review date) as
# additionalContext. See .claude/skills/task-observer/references/environments.md
# for the source pattern this implements.

d="/c/Users/pavel/.claude/projects/C--Users-pavel-Documents-e-commerce-abel-medusa-b2b-for-railway-main/memory/skill-observations"

open=$(find "$d/observation-log" -maxdepth 1 -name '*.md' -exec grep -l '^status: open$' {} + 2>/dev/null | wc -l | tr -d ' ')
last=$(cat "$d/last-review-date.txt" 2>/dev/null || echo never)

msg="Invoke the task-observer skill before the first tool call of this session, and before writing or proposing a plan."
if [ "$open" -gt 0 ]; then
  msg="$msg $open open observations; last review: $last."
  case "$last" in
    never) msg="$msg Offer the review." ;;
  esac
fi

# Escape for JSON string embedding (backslash and double-quote only; msg has no newlines).
esc=$(printf '%s' "$msg" | sed 's/\\/\\\\/g; s/"/\\"/g')
printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$esc"
