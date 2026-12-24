#!/usr/bin/env bash
set -euo pipefail

DROPPED='::warning::published pages drop pieces: '
KEPT='no published page drops a piece: '

dropped="$(grep -h -F -- "$DROPPED" "$@" 2> /dev/null | tail -n 1 || true)"
if [ -n "$dropped" ]; then
  echo "**Published pages drop pieces.** ${dropped#"$DROPPED"}. The box report above lists each craft, section and piece; \`GET /api/site/dropped-pieces\` serves the same list and the post-deploy check fails until it is empty." >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
kept="$(grep -h -F -- "$KEPT" "$@" 2> /dev/null | tail -n 1 || true)"
[ -z "$kept" ] || echo "${kept^}." >> "$GITHUB_STEP_SUMMARY"
