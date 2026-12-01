#!/usr/bin/env bash
# Step-by-step screenshot comparison between a base commit and the working tree.
#
#   scripts/visual-diff.sh <base-ref> [chapter/lesson ...]
#
# Without lesson ids, the lessons whose folders changed since <base-ref> are compared (a change to a
# shared component lists no lesson: name the affected ones). The base is built in a temporary git
# worktree, every step of every scenario/preset is screenshotted in both languages (.visual/), then
# the current tree is built and compared. Differences are reported by Playwright, with diff images
# in test-results/. Review each one: an intended change, or a regression?
set -euo pipefail

base=${1:?usage: scripts/visual-diff.sh <base-ref> [chapter/lesson ...]}
shift
root=$(git rev-parse --show-toplevel)
cd "$root"

if [ $# -gt 0 ]; then
  lessons=("$@")
else
  mapfile -t lessons < <(
    git diff --name-only "$base" -- src/lessons |
      sed -nE 's#^src/lessons/([a-z0-9-]+/[a-z0-9-]+)/.*#\1#p' | sort -u |
      while read -r l; do [ -f "src/lessons/$l/meta.ts" ] && echo "$l"; done
  )
fi
if [ ${#lessons[@]} -eq 0 ]; then
  echo "No changed lesson folders since $base; pass lesson ids (e.g. deadlocks/livelock)." >&2
  exit 1
fi
list=$(IFS=,; echo "${lessons[*]}")
echo "Comparing ${#lessons[@]} lesson(s) against $base: $list"

tmp=$(mktemp -d)
ports=(4174 4175)
stop_servers() {
  # npx starts vite as a child process: stop it by its command line, not by the subshell pid
  for port in "${ports[@]}"; do pkill -f "vite preview --port $port --strictPort" 2>/dev/null || true; done
}
cleanup() {
  stop_servers
  git worktree remove --force "$tmp/base" 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT
stop_servers # a run that was interrupted may have left one behind

serve() { # dir port
  (cd "$1" && npx vite preview --port "$2" --strictPort >/dev/null 2>&1) &
  for _ in $(seq 1 60); do curl -sf "http://localhost:$2" >/dev/null && return; sleep 0.5; done
  echo "preview on :$2 did not start" >&2
  exit 1
}

echo "== building base ($base)"
git worktree add --detach "$tmp/base" "$base" >/dev/null
ln -s "$root/node_modules" "$tmp/base/node_modules"
(cd "$tmp/base" && npx vite build >/dev/null)
serve "$tmp/base" 4174

rm -rf .visual
echo "== recording base screenshots"
VISUAL_URL=http://localhost:4174 VISUAL_LESSONS="$list" \
  npx playwright test -c playwright.visual.config.ts --update-snapshots=all >/dev/null || true

echo "== building working tree"
npx vite build >/dev/null
serve "$root" 4175

echo "== comparing"
VISUAL_URL=http://localhost:4175 VISUAL_LESSONS="$list" \
  npx playwright test -c playwright.visual.config.ts
