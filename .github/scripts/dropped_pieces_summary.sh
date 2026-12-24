#!/usr/bin/env bash
set -euo pipefail

DROPPED='::warning::published pages drop pieces: '
KEPT='no published page drops a piece: '

last_line_starting() {
  local prefix="$1" line found=""
  shift
  for file in "$@"; do
    [ -f "$file" ] || continue
    while IFS= read -r line; do
      [ "${line#"$prefix"}" = "$line" ] || found="$line"
    done < "$file"
  done
  printf '%s' "$found"
}

dropped="$(last_line_starting "$DROPPED" "$@")"
if [ -n "$dropped" ]; then
  echo "**Published pages drop pieces.** ${dropped#"$DROPPED"}. The box report above lists each page, section and piece; \`GET /api/site/dropped-pieces\` serves the same list, and the post-deploy check fails until it is empty." >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
kept="$(last_line_starting "$KEPT" "$@")"
[ -z "$kept" ] || echo "${kept^}." >> "$GITHUB_STEP_SUMMARY"
