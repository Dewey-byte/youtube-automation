// Build a reel after its reel.json and voice clips exist.
//   node pipeline/build.cjs <slug>             full build -> out/<slug>/final.mp4 + upload.mp4
//   node pipeline/build.cjs <slug> --contact   stop after the contact sheets (for review)
//   node pipeline/build.cjs <slug> --skip-timing   reuse existing beats.json / words.json
// Steps: music grid (provisional) -> place VO -> fit duration to whole bars -> music again ->
// place VO again -> contact sheets -> [render -> sfx -> mix -> poster -> <10 MB upload copy].
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const slug = process.argv[2];
const flag = (f) => process.argv.includes(`--${f}`);
if (!slug) { console.error('usage: node pipeline/build.cjs <slug> [--contact] [--skip-timing]'); process.exit(1); }
const dir = path.join(ROOT, slug);
const reel = JSON.parse(fs.readFileSync(path.join(dir, 'reel.json'), 'utf8'));
const BUNDLED = path.join(__dirname, 'motion-reel');   // copy of the skill's scripts, so cloud runs work
const SKILL = process.env.MOTION_REEL_SKILL || (fs.existsSync(path.join(BUNDLED, 'scripts', 'render.mjs')) ? BUNDLED : findSkill());
const out = path.join(ROOT, 'out', slug);
// cloud: setup.sh linked the preinstalled Chromium into ~/.cache/ms-playwright (see pipeline/cloud/setup.sh)
const PW_CACHE = path.join(require('node:os').homedir(), '.cache', 'ms-playwright');
if (fs.existsSync(path.join(PW_CACHE, '.use-cache'))) process.env.PLAYWRIGHT_BROWSERS_PATH = PW_CACHE;

function findSkill() {
  // the motion-reel plugin's skill folder; set MOTION_REEL_SKILL to override
  const base = path.join(process.env.LOCALAPPDATA || '', 'Claude-Data');
  const hits = [];
  const walk = (d, depth) => {
    if (depth > 8 || hits.length) return;
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (!e.isDirectory()) continue;
      const p = path.join(d, e.name);
      if (e.name === 'motion-reel' && fs.existsSync(path.join(p, 'scripts', 'render.mjs'))) { hits.push(p); return; }
      walk(p, depth + 1);
    }
  };
  walk(base, 0);
  if (!hits.length) { console.error('motion-reel skill not found; set MOTION_REEL_SKILL'); process.exit(1); }
  return hits[0];
}
function run(cmd, args, opts = {}) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: false, env: { ...process.env, MOTION_REEL_SKILL: SKILL }, ...opts });
  if (r.status !== 0) { console.error(`failed: ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
}
const S = (s) => path.join(SKILL, 'scripts', s);

// 0. inputs
const n = reel.phrases.length;
for (let i = 1; i <= n; i++) {
  if (!fs.existsSync(path.join(dir, 'audio', 'vo', `p${i}.mp3`))) { console.error(`missing ${slug}/audio/vo/p${i}.mp3`); process.exit(1); }
}
if (reel.scenes.length !== n) { console.error(`reel.json: ${reel.scenes.length} scenes for ${n} phrases`); process.exit(1); }

const m = reel.music || {};
const bpm = Number(m.bpm) || 128;   // music.bpm in reel.json (lofi ~ 84); captions/cuts follow the grid
const synth = (dur) => run('uv', ['run', S('beats.py'), slug, '--synth', '--bpm', String(bpm), '--flavor', m.flavor || 'house',
  '--mode', m.mode || 'minor', '--tonic', m.tonic || 'A', '--drop', '1', '--seed', String(m.seed || 1), '--duration', dur.toFixed(3)]);

if (!flag('skip-timing')) {
  // 1-2. provisional grid, place VO to learn where speech ends
  synth(90);   // long enough for ads; the real length is set in step 3
  run('uv', ['run', path.join(__dirname, 'vo_edit.py'), dir]);
  const end = Number(fs.readFileSync(path.join(dir, 'audio', 'vo_end.txt'), 'utf8'));
  // 3. end card needs ~3.3 s after the last word; round up to whole bars
  const bar = (4 * 60) / bpm;
  const dur = Math.ceil((end + 3.3) / bar) * bar;
  if (dur > 90) console.warn(`WARNING: ${dur.toFixed(1)} s is long for a Short; trim the script`);
  const fj = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(fj, 'utf8'));
  Object.assign(film, { title: reel.title || slug, duration: +dur.toFixed(3), poster: 1.0 });
  fs.writeFileSync(fj, JSON.stringify(film, null, 1) + '\n');
  // 4-5. final grid, place VO on it
  synth(dur);
  run('uv', ['run', path.join(__dirname, 'vo_edit.py'), dir]);
} else {
  // The .wav files aren't in git, so a fresh checkout (another PC, a cloud run, a re-render of a
  // queued reel) has no music.wav / vo.wav. Rebuild them from film.json + reel.json + vo/*.mp3:
  // the synth is seeded and the grid is a function of the duration, so the timing comes out the same.
  const A = (f) => path.join(dir, 'audio', f);
  if (!fs.existsSync(A('music.wav')) || !fs.existsSync(A('vo.wav'))) {
    const dur = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8')).duration;
    console.log(`audio/music.wav or vo.wav missing: rebuilding them for ${dur} s`);
    synth(dur);
    run('uv', ['run', path.join(__dirname, 'vo_edit.py'), dir]);
  }
}
for (const f of ['music.wav', 'vo.wav']) {
  if (!fs.existsSync(path.join(dir, 'audio', f))) { console.error(`missing ${slug}/audio/${f}: the reel would have no ${f === 'vo.wav' ? 'voice' : 'music'}`); process.exit(1); }
}

// 6. contact sheets
run('node', [S('render.mjs'), '--film', slug, '--contact', '--format', '9x16']);
console.log(`\ncontact sheets: out/${slug}/contact_9x16_p*.png, phone_9x16_p*.png`);
if (flag('contact')) process.exit(0);

// 7. render, sound, master, poster
run('node', [S('render.mjs'), '--film', slug, '--format', '9x16', '--video-only']);
run('node', [S('sfx.mjs'), slug]);
run('node', [S('mix.mjs'), slug]);
run('node', [S('render.mjs'), '--film', slug, '--poster', '1.0']);

// 8. upload copy under 10 MB (Chrome upload limit); YouTube re-encodes anyway
const film = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8'));
const kbps = Math.min(4000, Math.floor((9.2 * 8 * 1024) / film.duration) - 170);
run('ffmpeg', ['-v', 'error', '-y', '-i', path.join(out, 'final.mp4'), '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`,
  '-maxrate', `${Math.floor(kbps * 1.25)}k`, '-bufsize', `${kbps * 2}k`, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
  '-movflags', '+faststart', path.join(out, 'upload.mp4')]);
const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration,size',
  '-of', 'compact', path.join(out, 'upload.mp4')], { encoding: 'utf8' });
console.log(probe.stdout);
const size = fs.statSync(path.join(out, 'upload.mp4')).size;
console.log(`upload copy: out/${slug}/upload.mp4  ${(size / 1048576).toFixed(1)} MB${size > 10 * 1048576 ? '  (TOO BIG for Chrome upload)' : ''}`);
