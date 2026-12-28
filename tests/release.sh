#!/usr/bin/env bash
# Runs every check listed in r4-phase1.sh and r4-all.sh, several at a time.
# The list is recorded from those scripts themselves, so a test added there is picked up here.
set -euo pipefail
cd "$(dirname "$0")/.."
export BASE_URL="${BASE_URL:-http://127.0.0.1:8768/}"
JOBS="${JOBS:-$(getconf _NPROCESSORS_ONLN)}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export RELEASE_WORK="$work"
mkdir "$work/bin" "$work/logs"
# A stand-in for node that only writes down what it was asked to run.
printf '%s\n' '#!/bin/sh' 'printf "%s\n" "$*" >> "$RELEASE_WORK/raw"' > "$work/bin/node"
chmod +x "$work/bin/node"
for list in tests/r4-phase1.sh tests/r4-all.sh; do PATH="$work/bin:$PATH" bash "$list" > /dev/null; done
sort -u "$work/raw" > "$work/list"
total=$(wc -l < "$work/list")
echo "Running $total checks, $JOBS at a time"
run_one() {
  local log start=$SECONDS
  log="$RELEASE_WORK/logs/$(printf '%s' "$1" | tr -c 'A-Za-z0-9._-' '_').log"
  # shellcheck disable=SC2086 -- the line is a node command split into words
  if timeout 300 node $1 > "$log" 2>&1; then
    case "$1" in --check*) ;; *) echo "ok   $((SECONDS-start))s $1" ;; esac
    echo "$1" >> "$RELEASE_WORK/passed"
  else
    echo "$1" >> "$RELEASE_WORK/failed"
    { echo "FAIL $((SECONDS-start))s $1"; tail -n 40 "$log"; } 2>&1
  fi
}
export -f run_one
# These two depend on the machine's speed and get it to themselves: walking in 3D advances per drawn frame,
# and an unlimited run in a5-free is cut off by a time limit.
ALONE='^tests/a5-(world3d|free)\.cjs$'
grep -vE "$ALONE" "$work/list" | xargs -d '\n' -P "$JOBS" -I{} bash -c 'run_one "$1"' _ {}
while read -r line; do run_one "$line"; done < <(grep -E "$ALONE" "$work/list")
if [[ -s "$work/failed" ]]; then
  echo "FAILED:"; sort "$work/failed"; exit 1
fi
passed=$(wc -l < "$work/passed")
[[ "$passed" -eq "$total" ]] || { echo "Only $passed of $total checks reported a result"; exit 1; }
echo "ALL $total RELEASE CHECKS PASSED"
