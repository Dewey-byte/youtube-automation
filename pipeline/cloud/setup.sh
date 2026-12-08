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
echo "== chromium"
if ! npx playwright install chromium >/dev/null 2>&1; then
  # The cloud network blocks cdn.playwright.dev. Use the image's preinstalled Chromium instead:
  # link it under the revision names this Playwright expects, in ~/.cache/ms-playwright, and leave a
  # marker so pipeline/build.cjs points PLAYWRIGHT_BROWSERS_PATH there.
  PRE="${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers}"; [ -d "$PRE" ] || PRE=/opt/pw-browsers
  DST="$HOME/.cache/ms-playwright"; mkdir -p "$DST"
  node -e '
    const fs=require("fs"),path=require("path");
    const [pre,dst]=process.argv.slice(1);
    const want=JSON.parse(fs.readFileSync("node_modules/playwright-core/browsers.json","utf8")).browsers;
    const have=fs.readdirSync(pre);
    for (const b of want) {
      if (b.name!=="chromium" && b.name!=="chromium-headless-shell") continue;
      const prefix=b.name.replace(/-/g,"_")+"-";
      const src=have.filter(d=>d.startsWith(prefix)).sort().pop();
      if (!src) { console.error("no preinstalled "+b.name); process.exit(1); }
      const link=path.join(dst,prefix+b.revision);
      try { fs.unlinkSync(link); } catch {}
      fs.symlinkSync(path.join(pre,src),link);
      console.log(prefix+b.revision+" -> "+src);
    }' "$PRE" "$DST"
  touch "$DST/.use-cache"
fi
echo "== check"; node -v; ffmpeg -version | head -1; uv --version; [ -f ~/.cache/ms-playwright/.use-cache ] && export PLAYWRIGHT_BROWSERS_PATH=~/.cache/ms-playwright
node -e 'require("playwright").chromium.launch().then(b=>{console.log("chromium launch ok");return b.close()})'
echo "setup ok"
