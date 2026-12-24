#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export BASE_URL="${BASE_URL:-http://127.0.0.1:8768/}"
for script in js/*.js js/*.mjs js/vendor/*.js; do node --check "$script"; done
for test in m3-render-save m3-scene-loading m3-roster-load m3-storage-quota m3-match-index m3-desk \
  dossier-search-v112 same-sex-pool-v112 m3195-cloud-recovery m3196-large-save-import m3197-fast-forward-save \
  m3197-year-skip-timers m3126-wardrobe m3129-friends m3202-age-distribution \
  divorce-custody-v57 m3205-old-town m3201-bath-scrub m3188-bath-cafe m3199-bath-pool-solo m3211-bath-duo m3212-wear-layout m3213-heritage-theatre m3219-workshop m3-save-isolation m3226-branch-isolation \
  m3222-daily-fortune m3223-tea-riddles m3248-town-effects m3249-new-residents m3249-adult-moments m3251-strangers r4-53-ledger r4-27-save-migration r4-61-m3-copy r4-31-34-smoke r4-phase10 r4-cross; do
  echo "Running $test"
  node "tests/$test.cjs"
done
