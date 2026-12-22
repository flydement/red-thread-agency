#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export BASE_URL="${BASE_URL:-http://127.0.0.1:8768/}"
bash tests/m3-regression.sh
for test in r4-phase1 m3-save-isolation batch-match-v112 daily-todo-all-v113 m3197-commission-rollover \
  m378-anonymous-visibility m3144-anonymous-disclosure m3150-anonymous-refusal m3151-anonymous-preferences \
  m378-outside-visibility m3195-third-party-promotion m3196-companion-reinvite private-companion-birth-v97 \
  m392-nightclub-partition m386-experience-details r4-31-34-smoke; do
  echo "Running $test"
  node "tests/$test.cjs"
done
