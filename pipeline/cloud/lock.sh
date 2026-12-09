#!/usr/bin/env bash
# One run at a time, for cloud runs and the PC catch-up task alike.
# The lock is the branch "lock" on origin: creating a branch that already exists is refused by
# GitHub, so two runs that start together can't both get it.
#   bash pipeline/cloud/lock.sh acquire <who>   exit 0 = you hold it, exit 3 = another run holds it
#   bash pipeline/cloud/lock.sh release
# A lock older than 45 minutes is treated as left behind by a crashed run and taken over.
set -uo pipefail
cd "$(dirname "$0")/../.."
cmd="${1:-}"; who="${2:-run}"
case "$cmd" in
  acquire)
    tree=$(git mktree </dev/null)
    commit=$(git -c user.name="reel-bot" -c user.email="reel-bot@users.noreply.github.com" \
      commit-tree "$tree" -m "lock: $who $(date -u +%Y-%m-%dT%H:%M:%SZ)")
    if git push -q origin "$commit:refs/heads/lock" 2>/dev/null; then echo "lock acquired ($who)"; exit 0; fi
    git fetch -q origin lock 2>/dev/null
    held=$(git log -1 --format='%s' FETCH_HEAD 2>/dev/null); at=$(git log -1 --format='%ct' FETCH_HEAD 2>/dev/null || echo 0)
    age=$(( $(date +%s) - at ))
    if [ "$age" -gt 2700 ]; then
      git push -q -f origin "$commit:refs/heads/lock" && { echo "stale lock (${age}s, '$held') taken over ($who)"; exit 0; }
    fi
    echo "locked by another run: '$held' (${age}s ago)"; exit 3 ;;
  release)
    git push -q origin --delete lock 2>/dev/null && echo "lock released" || echo "no lock to release" ;;
  *) echo "usage: lock.sh acquire <who> | release"; exit 1 ;;
esac
