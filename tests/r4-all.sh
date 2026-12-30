#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export BASE_URL="${BASE_URL:-http://127.0.0.1:8768/}"
for script in js/*.js js/*.mjs js/vendor/*.js; do node --check "$script"; done
node tests/check-version-sync.cjs
for script in tests/phase-*.cjs; do node "$script"; done
node tests/r4-47-cache-check.cjs
node tests/r4-58-cache-history.cjs
node tests/r4-59-street-rollback.cjs
node tests/r4-60-social-rollback.cjs
node tests/r4-61-m3-copy.cjs
node tests/r4-62-confirm-context.cjs
node tests/r4-65-ledger-audit.cjs
node tests/r4-74-town.cjs
node tests/a5-adult-desk.cjs
node tests/a5-play-rounds.cjs
node tests/a5-desk-counts.cjs
node tests/a5-shell.cjs
node tests/a5-load-retry.cjs
node tests/a5-portrait-retry.cjs
node tests/a5-life-hub.cjs
node tests/a5-adult-desk-browser.cjs
node tests/r4-74-town-browser.cjs
node tests/r4-75-confirm-layout.cjs
node tests/r4-78-people.cjs
node tests/r4-79-standard-layout.cjs
node tests/r4-80-action-notices.cjs
node tests/r4-81-daily-wallet.cjs
node tests/r4-82-schedule.cjs
node tests/r4-83-quick.cjs
node tests/r4-84-growth.cjs
node tests/r4-85-budget.cjs
node tests/r4-85-payroll.cjs
node tests/r4-86-career.cjs
node tests/r4-87-enterprise.cjs
node tests/r4-88-housing.cjs
node tests/r4-88-integration.cjs
node tests/r4-88-profile-close.cjs
node tests/r4-89-town-week.cjs
node tests/r4-90-community-project.cjs
node tests/r4-91-polish.cjs
node tests/r4-92-economy.cjs
node tests/r4-93-wellness.cjs
node tests/r4-94-recovery.cjs
node tests/r4-101-launchpad.cjs
node tests/a5-finder.cjs
node tests/a5-match.cjs
node tests/a5-period.cjs
node tests/a5-idle-load.cjs
node tests/a5-frame.cjs
node tests/a5-brief.cjs
node tests/a5-view.cjs
node tests/a5-evening.cjs
node tests/a5-select-save.cjs
node tests/n2-role-wallet.cjs
node tests/m333-tea-table.cjs
node tests/m334-tea-evenings.cjs
node tests/m332-neon-meet.cjs
node tests/r4-48-batch.cjs
node tests/r4-49-confirm.cjs
node tests/r4-50-conflict.cjs
node tests/r4-51-draft.cjs
node tests/r4-52-timeline.cjs
node tests/r4-53-ledger.cjs
node tests/r4-54-network.cjs
node tests/r4-55-frequency.cjs
node tests/r4-56-mobile.cjs
node tests/r4-57-longevity.cjs
node tests/m3189-park-stage.cjs
for n in 10 9 8 7 6 5 4 3 2 1; do
  echo "Running r4-phase${n}"
  node "tests/r4-phase${n}.cjs"
done
echo "Running r4-cross"
node "tests/r4-cross.cjs"
echo "Running r4-live"
node tests/r4-live.cjs
echo "Running r4-privacy-audit"
node tests/r4-privacy-audit.cjs
echo "Running r4-22-heritage-rollback"
node tests/r4-22-heritage-rollback.cjs
echo "Running r4-24-session-breakdown"
node tests/r4-24-session-breakdown.cjs
echo "Running r4-27-save-migration"
node tests/r4-27-save-migration.cjs
echo "Running performance and batch lookup checks"
node tests/r4-28-perf-baseline.cjs
echo "Running A5.32 evening moments, strangers and residents"
node tests/m3249-adult-moments.cjs
node tests/m3249-new-residents.cjs
node tests/m3251-strangers.cjs
echo "Running a5-tea-house"
node tests/a5-tea-house.cjs
echo "Running a5-chosen-contrast"
node tests/a5-chosen-contrast.cjs
echo "Running a5-street-booking-stats"
node tests/a5-street-booking-stats.cjs
echo "Running m354-venue-invites"
node tests/m354-venue-invites.cjs
echo "Running a5-night-scenes"
node tests/a5-night-scenes.cjs
echo "Running a5-street-nights"
node tests/a5-street-nights.cjs
echo "Running a5-resume-round"
node tests/a5-resume-round.cjs
echo "Running a5-desk-nav"
node tests/a5-desk-nav.cjs
echo "Running a5-host-shows"
node tests/a5-host-shows.cjs
echo "Running a5-companion-merge"
node tests/a5-companion-merge.cjs
echo "Running a5-pupil-gates"
node tests/a5-pupil-gates.cjs
echo "Running a5-45-month"
node tests/a5-45-month.cjs
echo "Running a5-45-shell"
node tests/a5-45-shell.cjs
echo "Running a5-45-show"
node tests/a5-45-show.cjs
echo "Running a5-open-secret"
node tests/a5-open-secret.cjs
echo "Running a5-clinic-care"
node tests/a5-clinic-care.cjs
echo "Running a5-home-first"
node tests/a5-home-first.cjs
echo "Running a5-todo-return"
node tests/a5-todo-return.cjs
echo "Running a5-sandbox-console"
node tests/a5-sandbox-console.cjs
echo "Running a5-npc-life"
node tests/a5-npc-life.cjs
echo "Running a5-memory"
node tests/a5-memory.cjs
echo "Running a5-together"
node tests/a5-together.cjs
echo "Running a5-home"
node tests/a5-home.cjs
echo "Running a5-shop-staff"
node tests/a5-shop-staff.cjs
echo "Running a5-fair"
node tests/a5-fair.cjs
echo "Running a5-trip"
node tests/a5-trip.cjs
echo "Running a5-goals"
node tests/a5-goals.cjs
echo "Running a5-performance"
node tests/a5-performance.cjs
echo "Running a5-fish"
node tests/a5-fish.cjs
echo "Running a5-mood"
node tests/a5-mood.cjs
echo "Running a5-free"
node tests/a5-free.cjs
echo "Running a5-night-gather"
node tests/a5-night-gather.cjs
echo "Running a5-home-links"
node tests/a5-home-links.cjs
echo "Running a5-free-play"
node tests/a5-free-play.cjs
echo "Running a5-free-play-ui"
node tests/a5-free-play-ui.cjs
echo "Running a5-free-more"
node tests/a5-free-more.cjs
node tests/a5-free-nights.cjs
node tests/a5-slow-nights.cjs
echo "Running a5-adult-modules"
node tests/a5-adult-modules.cjs
node tests/a5-programs.cjs
node tests/a5-legacy.cjs
node tests/a5-world3d.cjs
echo "Running a5-ninja"
node tests/a5-ninja.cjs
echo "Running a5-infertile"
node tests/a5-infertile.cjs
echo "Running a5-letter-due"
node tests/a5-letter-due.cjs
echo "Running a5-population-cap"
node tests/a5-population-cap.cjs
echo "Running a5-street-register"
node tests/a5-street-register.cjs
echo "Running a5-population-stat-display"
node tests/a5-population-stat-display.cjs
echo "Running a5-population-browser"
node tests/a5-population-browser.cjs
echo "Running a5-child-profile-navigation"
node tests/a5-child-profile-navigation.cjs
echo "Running a5-handoff-steps"
node tests/a5-handoff-steps.cjs
echo "Running a5-natural-population"
node tests/a5-natural-population.cjs
echo "Running a5-favorite-retention"
node tests/a5-favorite-retention.cjs
echo "Running a5-residents"
node tests/a5-residents.cjs
node tests/a5-life-upgrade.cjs
echo "Running a5-auto-shop"
node tests/a5-auto-shop.cjs
echo "Running a5-autonomy-family"
node tests/a5-autonomy-family.cjs
echo "Running a5-workshop"
node tests/a5-workshop.cjs
echo "Running a5-anonymous-profile"
node tests/a5-anonymous-profile.cjs
echo "Running a5-wardrobe-portraits"
node tests/a5-wardrobe-portraits.cjs
echo "Running a5-town-report"
node tests/a5-town-report.cjs
echo "Running m3110-neighborhood-request"
node tests/m3110-neighborhood-request.cjs
echo "Running m322-catalog"
node tests/m322-catalog.cjs
echo "Running m328-street-dialogue"
node tests/m328-street-dialogue.cjs
echo "Running unified-wardrobe"
node tests/unified-wardrobe.cjs
echo "Running wardrobe-expanded"
node tests/wardrobe-expanded.cjs
echo "Running a5-pact"
node tests/a5-pact.cjs
echo "Running a5-person-picker"
node tests/a5-person-picker.cjs
echo "Running m3101-person-picker"
node tests/m3101-person-picker.cjs
echo "Running m3198-shared-picker-gender"
node tests/m3198-shared-picker-gender.cjs
echo "Running m3112-contact-pages"
node tests/m3112-contact-pages.cjs
echo "Running m3112-ledger-pagination"
node tests/m3112-ledger-pagination.cjs
echo "Running m3114-shopping-layout"
node tests/m3114-shopping-layout.cjs
echo "Running m3136-family-filters"
node tests/m3136-family-filters.cjs
echo "Running m3182-contact-filters"
node tests/m3182-contact-filters.cjs
echo "Running m383-public-art-history"
node tests/m383-public-art-history.cjs
echo "Running m38-hotel-contest"
node tests/m38-hotel-contest.cjs
echo "Running n2-polish"
node tests/n2-polish.cjs
echo "Running n2-town"
node tests/n2-town.cjs
echo "Running profile-disclosure-stats-v106"
node tests/profile-disclosure-stats-v106.cjs
echo "ALL R4 PHASE 1-10, CROSS, PRIVACY, R4.22, R4.24 & R4.27 CHECKS PASSED"
