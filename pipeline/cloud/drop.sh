#!/usr/bin/env bash
# Hand the finished upload copy to Composio: force-push out/<slug>/upload.mp4 as the only file on
# the orphan branch "drops" (one video at a time, so the repo never grows).
#   bash pipeline/cloud/drop.sh <slug>
set -euo pipefail
cd "$(dirname "$0")/../.."
slug="$1"; f="out/$slug/upload.mp4"
[ -f "$f" ] || { echo "missing $f"; exit 1; }
blob=$(git hash-object -w "$f")
tree=$(printf '100644 blob %s\tupload.mp4\n' "$blob" | git mktree)
commit=$(git -c user.name="reel-bot" -c user.email="reel-bot@users.noreply.github.com" commit-tree "$tree" -m "$slug")
git push -f origin "$commit:refs/heads/drops"
echo "dropped $slug ($(du -h "$f" | cut -f1)) -> branch drops, commit $commit"
