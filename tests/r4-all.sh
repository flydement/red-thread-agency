#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export BASE_URL="${BASE_URL:-http://127.0.0.1:8768/}"
for n in 10 9 8 7 6 5 4 3 2 1; do
  echo "Running r4-phase${n}"
  node "tests/r4-phase${n}.cjs"
done
echo "ALL R4 PHASE 1-10 CHECKS PASSED"
