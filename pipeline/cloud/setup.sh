#!/usr/bin/env bash
# Install the render toolchain in a fresh cloud container (idempotent, ~2-4 min the first time).
#   bash pipeline/cloud/setup.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
SUDO=""; [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null && SUDO="sudo"

if ! command -v ffmpeg >/dev/null; then
  echo "== ffmpeg"; $SUDO apt-get update -qq && $SUDO apt-get install -y -qq ffmpeg >/dev/null
fi
if ! command -v uv >/dev/null; then
  echo "== uv"; pip install -q uv 2>/dev/null || pip install -q --user uv || python3 -m pip install -q --break-system-packages uv
  export PATH="$HOME/.local/bin:$PATH"
fi
echo "== npm"; npm ci --no-audit --no-fund --loglevel=error
echo "== chromium"; npx playwright install --with-deps chromium >/dev/null
echo "== check"; node -v; ffmpeg -version | head -1; uv --version; ls ~/.cache/ms-playwright | head -3
echo "setup ok"
