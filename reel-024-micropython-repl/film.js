// Reel engine: one film.js for every tip reel. The reel's content lives in reel.json (script +
// scenes) and its timing in words.json (written by pipeline/vo_edit.py from the placed voice-over).
// Pure function of time: window.seek(t) paints frame t. See pipeline/RUNBOOK.md for the spec format.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, spring, SPRING, wobble, font, layout, fitSize, fill, rrect, U, mulberry32 } = M;

const C = {
  bg: '#0B0B10', dot: '#1B1B26', ink: '#F2F2F5', dim: '#7A7A8C', accent: '#FFD60A',
  red: '#FF3B30', panel: '#14141C', line: '#2C2C3A', dark: '#0B0B10',
};
const D = 'Display', MONO = 'UI';
const S = FORMAT.safe;            // 9x16: x 72..930, y 250..1490
const CX = W / 2;
const CAP_Y = 1395;
const BRAND = 'Dewey';

let REEL = null, WORDS = [], PH = [], CHUNKS = [], GRAIN = null, CW = 0.6, END = 0;
const IMGS = {};   // preloaded images by reel-relative path (shot.img, brand.logo)
const HITS = [];

// ---------------------------------------------------------------- cues
// A cue is a word prefix in the scene's phrase ("braces"), "word#2" for the 2nd match,
// or a number = seconds after the phrase starts.
function cue(p, c, dflt = 0.15) {
  if (c === undefined || c === null) return PH[p].t0 + dflt;
  if (typeof c === 'number') return PH[p].t0 + c;
  const [w, k] = String(c).split('#');
  const l = WORDS.filter((x) => x.p === p && x.w.toLowerCase().replace(/^[^a-z0-9%{[(]+/, '').startsWith(w.toLowerCase()));
  if (!l.length) { console.error(`cue "${c}" not found in phrase ${p}`); return PH[p].t0 + dflt; }
  return (l[(Number(k) || 1) - 1] || l[0]).t0;
}
const sp = (t, t0, cfg = SPRING.snappy) => (t < t0 ? 0 : spring(t - t0, cfg));

// ---------------------------------------------------------------- code markup
// "[[accent]] plain {{dim}}" -> [[text, colour], ...]
function parse(s) {
  const out = [];
  const re = /\[\[(.+?)\]\]|\{\{(.+?)\}\}|([^[{]+|[[{])/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1] !== undefined) out.push([m[1], C.accent]);
    else if (m[2] !== undefined) out.push([m[2], C.dim]);
    else out.push([m[3], C.ink]);
  }
  return out;
}
const len = (parts) => parts.reduce((n, [s]) => n + [...s].length, 0);
function code(ctx, parts, x, y, size, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = font(size, 500, MONO); ctx.textAlign = 'left';
  let cx = x;
  for (const [s, c] of parts) { ctx.fillStyle = c; ctx.fillText(s, cx, y); cx += [...s].length * CW * size; }
  ctx.restore();
  return cx - x;
}
const fitCode = (n, max, width = S.w - 20) => Math.min(max, Math.floor(width / (n * CW)));

// ---------------------------------------------------------------- shared pieces
function background(ctx, t) {
  fill(ctx, C.bg);
  ctx.fillStyle = C.dot;
  const g = 54, oy = (t * 14) % g;
  for (let y = -g + oy; y < H + g; y += g) for (let x = g / 2; x < W; x += g) ctx.fillRect(x - 2, y - 2, 4, 4);
}
function chip(ctx, label, t, t0) {
  if (!label) return;
  const k = sp(t, t0, SPRING.bouncy);
  if (k <= 0) return;
  ctx.save();
  ctx.font = font(48, 900, D);
  const w = ctx.measureText(label).width + 60;
  const x = S.x + (1 - k) * -400, y = 300;
  rrect(ctx, x, y, w, 84, 42); ctx.fillStyle = C.accent; ctx.fill();
  ctx.fillStyle = C.dark; ctx.textAlign = 'left'; ctx.fillText(label, x + 30, y + 59);
  ctx.restore();
}
function panel(ctx, x, y, w, h) {
  rrect(ctx, x, y, w, h, 26); ctx.fillStyle = C.panel; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
}
// code lines that appear on cues; a line with "strike" gets struck through on that cue
function codeBlock(ctx, t, p, lines, y0, maxSize = 54) {
  if (!lines || !lines.length) return y0;
  const parsed = lines.map((l) => parse(typeof l === 'string' ? l : l.t));
  // code lines share one size (the longest decides); comment lines ({{# ...}}) fit on their own
  // but never come out bigger than the code
  const isNote = (l) => /^\{\{(#|\/\/)/.test(typeof l === 'string' ? l : l.t);
  const fits = parsed.map((pp) => fitCode(len(pp), maxSize));
  const codeFits = fits.filter((_, i) => !isNote(lines[i]));
  const codeSize = codeFits.length ? Math.min(...codeFits) : maxSize;
  const sizes = fits.map((f, i) => (isNote(lines[i]) ? Math.min(f, codeSize) : codeSize));
  const ys = []; let yy = y0;
  sizes.forEach((sz) => { ys.push(yy); yy += sz * 1.55; });
  lines.forEach((l, i) => {
    const size = sizes[i];
    const t0 = cue(p, l.at, 0.1 + i * 0.25) - 0.05;
    const q = sp(t, t0, SPRING.snappy);
    if (q <= 0) return;
    const y = ys[i];
    code(ctx, parsed[i], S.x + 6 + (1 - q) * 120, y, size, clamp(q * 1.5));
    if (l.strike) {
      const ts = cue(p, l.strike);
      const a = E.outCubic(prog(t, ts, ts + 0.16));
      if (a > 0) {
        ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(6, size * 0.16); ctx.strokeStyle = C.red;
        ctx.beginPath(); ctx.moveTo(S.x - 4, y - size * 0.32); ctx.lineTo(S.x - 4 + (len(parsed[i]) * CW * size + 20) * a, y - size * 0.32); ctx.stroke();
        ctx.restore();
      }
    }
  });
  return yy;
}
// a terminal-style panel whose lines type in on cues
function outputPanel(ctx, t, p, out, y) {
  if (!out || !out.lines) return;
  const parsed = out.lines.map((l) => parse(typeof l === 'string' ? l : l.t));
  const size = fitCode(Math.max(...parsed.map(len)), 50, S.w - 70);
  const lh = size * 1.75;
  const h = 100 + out.lines.length * lh;
  const kp = sp(t, cue(p, out.at, 0.2) - 0.1, SPRING.gentle);
  if (kp <= 0) return;
  const py = lerp(H + 40, y, kp);
  panel(ctx, S.x, py, S.w, h);
  code(ctx, [[out.label || '> output', C.dim]], S.x + 34, py + 56, 28);
  out.lines.forEach((l, i) => {
    const t0 = cue(p, l.at, 0.3 + i * 0.4);
    const n = Math.floor(clamp((t - t0) / 0.022, 0, len(parsed[i])));
    if (n <= 0) return;
    // reveal n characters across the coloured segments
    let left = n; const vis = [];
    for (const [s, c] of parsed[i]) { if (left <= 0) break; const ch = [...s]; vis.push([ch.slice(0, left).join(''), c]); left -= ch.length; }
    const yy = py + 120 + i * lh;
    code(ctx, vis, S.x + 34, yy, size);
    if (l.strike && t > cue(p, l.strike)) {
      const a = E.outCubic(prog(t, cue(p, l.strike), cue(p, l.strike) + 0.15));
      ctx.save(); ctx.strokeStyle = C.dim; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(S.x + 30, yy - size * 0.32); ctx.lineTo(S.x + 34 + len(parsed[i]) * CW * size * a, yy - size * 0.32); ctx.stroke();
      ctx.restore();
    }
  });
}

// ---------------------------------------------------------------- scene types
const SCENES = {
  // big stamp word on frame 0 + the "wrong" code line, struck on a cue
  hook(ctx, t, p, sc, next) {
    background(ctx, t);
    M.shake(ctx, t, PH[p].t0, 22, 3, 0.18);
    const k = spring(t - PH[p].t0 + 0.07, SPRING.bouncy);
    const out = E.inBack(prog(t, next - 0.08, next + 0.3), 1.6);
    const word = sc.stamp || 'STOP';
    const size = fitSize(ctx, word, 900, D, S.w * 0.9, 330);
    ctx.save();
    ctx.translate(CX, 640 - out * 1100); ctx.rotate(-0.07 + (1 - k) * 0.25);
    ctx.scale(lerp(1.5, 1, k), lerp(1.5, 1, k));
    ctx.font = font(size, 900, D); ctx.textAlign = 'center';
    ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.strokeStyle = C.dark; ctx.strokeText(word, 0, size * 0.36);
    ctx.fillStyle = C.accent; ctx.fillText(word, 0, size * 0.36);
    ctx.restore();
    if (!sc.code) return;
    const parts = parse(sc.code);
    const size2 = fitCode(len(parts), 84);
    const tc = cue(p, sc.codeAt, 0.5) - 0.06;
    const kc = sp(t, tc, SPRING.snappy);
    if (kc <= 0) return;
    const w = len(parts) * CW * size2, x0 = CX - w / 2, y = 900;
    ctx.save();
    const s = lerp(1.35, 1, kc);
    ctx.translate(CX, y); ctx.scale(s, s); ctx.translate(-CX, -y);
    code(ctx, parts, x0, y, size2, clamp(kc * 1.5));
    const ts = cue(p, sc.strikeAt, 1.2);
    const a = E.outCubic(prog(t, ts, ts + 0.16));
    if (a > 0) {
      ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = C.red;
      ctx.beginPath(); ctx.moveTo(x0 - 30, y - 22); ctx.lineTo(lerp(x0 - 30, x0 + w + 30, a), y - 22 + 18 * a); ctx.stroke();
    }
    ctx.restore();
  },

  // chip + code lines + optional output panel
  code(ctx, t, p, sc) {
    background(ctx, t);
    chip(ctx, sc.chip, t, PH[p].t0 + 0.05);
    const yEnd = codeBlock(ctx, t, p, sc.lines, sc.output ? 520 : 640, sc.size || 76);
    outputPanel(ctx, t, p, sc.output, Math.max(yEnd + 50, 840));
  },

  // chip + code + a table that builds row by row
  table(ctx, t, p, sc) {
    background(ctx, t);
    chip(ctx, sc.chip, t, PH[p].t0 + 0.05);
    codeBlock(ctx, t, p, sc.lines, 520, 72);
    const th = cue(p, sc.at, 0.8) - 0.05;
    const kh = sp(t, th, SPRING.snappy);
    if (kh <= 0) return;
    const rows = sc.rows || [], hdr = sc.header || [];
    const ncol = hdr.length;
    const x = S.x, w = S.w, y0 = 700, hh = 92, rh = Math.min(108, 440 / Math.max(1, rows.length));
    const cols = sc.cols || Array.from({ length: ncol + 1 }, (_, i) => i / ncol);
    const step = 0.3;
    const tableH = hh + rh * rows.length * clamp(prog(t, th, th + step * rows.length + 0.2) * 1.1);
    const fs = fitCode(Math.max(...rows.flat().concat(hdr).map((s) => String(s).length)), 46, (w / ncol) - 50);
    ctx.save(); ctx.globalAlpha = clamp(kh * 1.4);
    rrect(ctx, x, y0, w, hh + rh * rows.length, 22); ctx.fillStyle = C.panel; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y0, w, Math.max(hh, tableH)); ctx.clip();
    rrect(ctx, x, y0, w, hh, 22); ctx.fillStyle = '#1E1E28'; ctx.fill();
    hdr.forEach((s, i) => {
      const q = sp(t, th + i * 0.06, SPRING.bouncy);
      code(ctx, [[String(s), C.accent]], x + cols[i] * w + 28, y0 + 60 + (1 - q) * 40, Math.min(38, fs), clamp(q));
    });
    rows.forEach((r, j) => {
      const q = sp(t, th + step * (j + 1), SPRING.bouncy);
      if (q <= 0) return;
      const ry = y0 + hh + j * rh;
      ctx.save(); ctx.globalAlpha = clamp(q * 1.5); ctx.translate(0, (1 - q) * -60);
      ctx.strokeStyle = C.line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
      r.forEach((s, i) => code(ctx, [[String(s), i === 0 && sc.indexCol ? C.dim : C.ink]], x + cols[i] * w + 28, ry + rh * 0.65, fs));
      ctx.restore();
    });
    ctx.strokeStyle = C.line; ctx.lineWidth = 2;
    for (const c of cols.slice(1, -1)) { ctx.beginPath(); ctx.moveTo(x + c * w, y0); ctx.lineTo(x + c * w, y0 + tableH); ctx.stroke(); }
    ctx.restore();
    const done = t > th + step * rows.length + 0.2;
    ctx.save(); ctx.globalAlpha = clamp(kh * 1.4);
    rrect(ctx, x, y0, w, hh + rh * rows.length, 22); ctx.lineWidth = 3; ctx.strokeStyle = done ? C.accent : C.line; ctx.stroke();
    ctx.restore();
  },

  // chip + code + a ring that counts up to a value, then a result pill
  counter(ctx, t, p, sc) {
    background(ctx, t);
    chip(ctx, sc.chip, t, PH[p].t0 + 0.05);
    codeBlock(ctx, t, p, sc.lines, 490, 68);
    const ta = cue(p, sc.from, 0.4) + 0.1, tb = cue(p, sc.to, 2.5);
    const kr = sp(t, PH[p].t0 + 0.02, SPRING.bouncy);
    const cy = sc.lines && sc.lines.length > 2 ? 1000 : 900;
    const sweep = E.inOutSine(prog(t, ta, tb)), landed = t >= tb;
    if (kr > 0) {
      const r = 205 * kr;
      ctx.save(); ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.arc(CX, cy, r, 0, Math.PI * 2); ctx.stroke();
      rrect(ctx, CX - 30, cy - r - 62, 60, 30, 8); ctx.fillStyle = C.line; ctx.fill();
      if (sweep > 0) { ctx.strokeStyle = C.accent; ctx.beginPath(); ctx.arc(CX, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep * Math.PI * 2 * 0.999); ctx.stroke(); }
      const dec = sc.decimals ?? 2;
      const val = (Number(sc.value) * sweep).toFixed(dec);
      const pop = landed ? 1 + 0.22 * wobble(t - tb, 2.4, 5) : 1;
      ctx.translate(CX, cy); ctx.scale(pop * kr, pop * kr);
      const fsz = fitSize(ctx, val, 900, D, 300, 124);
      ctx.font = font(fsz, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = landed ? C.accent : C.ink;
      ctx.fillText(val, 0, 30);
      if (sc.unit) { ctx.font = font(40, 500, MONO); ctx.fillStyle = C.dim; ctx.fillText(sc.unit, 0, 92); }
      ctx.restore();
    }
    const kq = sp(t, tb + 0.08, SPRING.bouncy);
    if (kq > 0 && sc.result) {
      const parts = parse(sc.result);
      const sz = fitCode(len(parts), 46, S.w - 100), w = len(parts) * CW * sz + 64;
      ctx.save(); ctx.translate(CX, cy + 300); ctx.scale(kq, kq);
      rrect(ctx, -w / 2, -48, w, 84, 20); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.accent; ctx.stroke();
      code(ctx, parts.map(([s, c]) => [s, c === C.ink ? C.accent : c]), -w / 2 + 32, 10, sz);
      ctx.restore();
    }
  },

  // chip + code + a giant word that grows in a panel, with tags under it
  big(ctx, t, p, sc) {
    background(ctx, t);
    chip(ctx, sc.chip, t, PH[p].t0 + 0.05);
    codeBlock(ctx, t, p, sc.lines, 490, 64);
    const kp = sp(t, PH[p].t0 + 0.35, SPRING.gentle);
    const py = lerp(H + 40, 700, kp);
    panel(ctx, S.x, py, S.w, 520);
    code(ctx, [[sc.label || '> output', C.dim]], S.x + 34, py + 56, 28);
    const ts = cue(p, sc.at, 1.2) - 0.08;
    const kh = sp(t, ts, SPRING.bouncy);
    if (kh > 0) {
      const max = fitSize(ctx, sc.text, 900, D, S.w - 80, 210);
      const sz = lerp(40, max, kh);
      const tw = sc.tagsAt ? cue(p, sc.tagsAt) : 1e9;
      const q = t > tw ? wobble(t - tw, 2.2, 5) * 0.12 : 0;
      ctx.save(); ctx.translate(CX, py + 300); ctx.scale(1 + q, 1 - q); ctx.rotate(-0.04 * kh);
      ctx.font = font(sz, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.accent;
      ctx.fillText(sc.text, 0, sz * 0.36);
      ctx.restore();
    }
    const tags = sc.tags || [];
    const tsz = 30;
    let x = S.x + 40;
    tags.forEach((s, i) => {
      const w = s.length * CW * tsz + 36;
      const q = sp(t, cue(p, sc.tagsAt, 2) + i * 0.1, SPRING.bouncy);
      if (q > 0) {
        ctx.save(); ctx.globalAlpha = clamp(q * 1.5); ctx.translate(x, py + 440 + (1 - q) * 40);
        rrect(ctx, 0, -38, w, 56, 28); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
        code(ctx, [[s, C.ink]], 18, 0, tsz);
        ctx.restore();
      }
      x += w + 18;
    });
  },

  // a real screenshot / photo in a rounded frame with a slow log-space zoom-pan (Ken Burns).
  // img: path in the reel folder; from/to: [cx, cy, w] = crop centre and crop width as fractions
  // of the image; chip (small label) or title (big word, on screen from frame 0 like the hook).
  shot(ctx, t, p, sc, next) {
    background(ctx, t);
    const img = IMGS[sc.img];
    const fy = sc.title ? 520 : 430, fh = sc.title ? 760 : 820;
    const kf = sp(t, PH[p].t0 - (p === 0 ? 0.07 : -0.02), SPRING.gentle);
    if (img && kf > 0) {
      const q = E.inOutSine(prog(t, PH[p].t0, next));
      const a = sc.from || [0.5, 0.5, 1], b = sc.to || a;
      const cx = lerp(a[0], b[0], q), cy = lerp(a[1], b[1], q);
      const wf = a[2] * (b[2] / a[2]) ** q;            // log-space zoom
      const fx = S.x, fw = S.w, y = fy + (1 - kf) * 120;
      const sw = Math.min(img.width, wf * img.width), sh = Math.min(img.height, sw * fh / fw);
      const sx = clamp(cx * img.width - sw / 2, 0, img.width - sw), sy = clamp(cy * img.height - sh / 2, 0, img.height - sh);
      ctx.save(); ctx.globalAlpha = clamp(kf * 1.6);
      rrect(ctx, fx, y, fw, fh, 34); ctx.save(); ctx.clip();
      ctx.drawImage(img, sx, sy, sw, sh, fx, y, fw, fh);
      ctx.restore();
      ctx.lineWidth = 6; ctx.strokeStyle = C.accent; rrect(ctx, fx, y, fw, fh, 34); ctx.stroke();
      ctx.restore();
    }
    if (sc.title) {
      const k = spring(t - PH[p].t0 + 0.07, SPRING.bouncy);
      const size = fitSize(ctx, sc.title, 900, D, S.w, 170);
      ctx.save(); ctx.translate(CX, 410); ctx.rotate(-0.04 + (1 - k) * 0.2); ctx.scale(lerp(1.5, 1, k), lerp(1.5, 1, k));
      ctx.font = font(size, 900, D); ctx.textAlign = 'center';
      ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.strokeStyle = C.dark; ctx.strokeText(sc.title, 0, size * 0.36);
      ctx.fillStyle = C.accent; ctx.fillText(sc.title, 0, size * 0.36);
      ctx.restore();
    } else chip(ctx, sc.chip, t, PH[p].t0 + 0.05);
  },

  // product logo + name + tagline
  brand(ctx, t, p, sc) {
    background(ctx, t);
    const img = IMGS[sc.logo];
    const k = sp(t, PH[p].t0 + 0.02, SPRING.bouncy);
    if (img && k > 0) {
      const s = 320 * k, sq = 0.1 * wobble(t - PH[p].t0 - 0.3, 2.2, 4);
      ctx.save(); ctx.translate(CX, 700); ctx.rotate((1 - k) * -0.6); ctx.scale(1 + sq, 1 - sq);
      ctx.drawImage(img, -s / 2, -s / 2, s, s); ctx.restore();
    }
    const L = layout(ctx, sc.name, font(170, 900, D), -3);
    L.glyphs.forEach((g, j) => {
      const q = sp(t, cue(p, sc.nameAt, 0.2) + j * 0.035, SPRING.bouncy);
      if (q <= 0) return;
      ctx.save(); ctx.translate(CX - L.width / 2 + g.cx, 1010 + (1 - q) * 140); ctx.scale(q, q);
      ctx.font = font(170, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.fillText(g.ch, 0, 0); ctx.restore();
    });
    const kt = sp(t, cue(p, sc.tagAt, 0.8), SPRING.snappy);
    if (kt > 0 && sc.tag) {
      const sz = fitCode(sc.tag.length, 44, S.w - 60);
      code(ctx, [[sc.tag, C.accent]], CX - (sc.tag.length * CW * sz) / 2, 1110 + (1 - kt) * 30, sz, clamp(kt * 1.5));
    }
  },

  // credits: small kicker, the maker's name big (wraps to 2 lines), then detail lines on cues
  credits(ctx, t, p, sc) {
    background(ctx, t);
    const kk = sp(t, PH[p].t0 + 0.05, SPRING.snappy);
    if (kk > 0 && sc.kicker) {
      ctx.save(); ctx.globalAlpha = clamp(kk * 1.5);
      ctx.font = font(46, 900, D); ctx.fillStyle = C.accent; ctx.textAlign = 'center'; ctx.letterSpacing = '10px';
      ctx.fillText(sc.kicker, CX + 5, 470 + (1 - kk) * 40); ctx.letterSpacing = '0px'; ctx.restore();
    }
    const lines = sc.name || [];
    const nsz = Math.min(...lines.map((s) => fitSize(ctx, s, 900, D, S.w, 150)));
    lines.forEach((s, i) => {
      const q = sp(t, cue(p, sc.nameAt, 0.4) + i * 0.18, SPRING.bouncy);
      if (q <= 0) return;
      ctx.save(); ctx.translate(CX, 640 + i * nsz * 1.08 + (1 - q) * 120); ctx.scale(lerp(1.3, 1, q), lerp(1.3, 1, q));
      ctx.globalAlpha = clamp(q * 1.6); ctx.font = font(nsz, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
      ctx.fillText(s, 0, 0); ctx.restore();
    });
    const y0 = 640 + lines.length * nsz * 1.08 + 40;
    const kl = sp(t, cue(p, sc.nameAt, 0.4) + 0.3, SPRING.snappy);
    if (kl > 0) { ctx.save(); ctx.globalAlpha = clamp(kl * 1.5); rrect(ctx, CX - 180 * kl, y0 - 30, 360 * kl, 6, 3); ctx.fillStyle = C.accent; ctx.fill(); ctx.restore(); }
    (sc.details || []).forEach((d, i) => {
      const q = sp(t, cue(p, d.at, 1 + i * 0.4), SPRING.snappy);
      if (q <= 0) return;
      const sz = fitSize(ctx, d.t, 900, D, S.w, 64);
      ctx.save(); ctx.globalAlpha = clamp(q * 1.5); ctx.translate(CX, y0 + 60 + i * 96 + (1 - q) * 40);
      ctx.font = font(sz, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = i === 0 ? C.accent : C.dim; ctx.fillText(d.t, 0, 0); ctx.restore();
    });
  },

  // yellow save / follow card
  cta(ctx, t, p, sc) {
    fill(ctx, C.accent);
    const ts = cue(p, sc.at, 0);
    const kb = sp(t, ts - 0.05, SPRING.bouncy);
    const sq = 0.12 * wobble(t - ts - 0.15, 2.2, 4);
    if (kb > 0) {
      ctx.save(); ctx.translate(CX, 560); ctx.scale(kb * (1 + sq), kb * (1 - sq)); ctx.rotate((1 - kb) * -0.5);
      const s = 1.05, w = 150 * s, h = 200 * s;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2 + 18 * s); ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 18 * s, -h / 2);
      ctx.lineTo(w / 2 - 18 * s, -h / 2); ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 18 * s);
      ctx.lineTo(w / 2, h / 2); ctx.lineTo(0, h / 2 - 52 * s); ctx.lineTo(-w / 2, h / 2); ctx.closePath();
      ctx.fillStyle = C.dark; ctx.fill();
      ctx.restore();
    }
    const top = sc.top || 'SAVE THIS';
    const size = fitSize(ctx, top, 900, D, S.w, 190);
    const q = sp(t, ts + 0.05, SPRING.bouncy);
    if (q > 0) {
      ctx.save(); ctx.translate(CX, 860); ctx.scale(lerp(1.8, 1, q), lerp(1.8, 1, q)); ctx.globalAlpha = clamp(q * 2);
      ctx.font = font(size, 900, D); ctx.fillStyle = C.dark; ctx.textAlign = 'center'; ctx.fillText(top, 0, 0);
      ctx.restore();
    }
    const tb = cue(p, sc.bottomAt, 1.6);
    const kf = sp(t, tb - 0.05, SPRING.snappy);
    if (kf > 0) {
      ctx.save(); ctx.globalAlpha = clamp(kf * 1.5);
      rrect(ctx, S.x + 40, 930 + (1 - kf) * 50, S.w - 80, 6, 3); ctx.fillStyle = C.dark; ctx.fill(); ctx.restore();
    }
    (sc.bottom || ['1 DEV TIP', 'A DAY']).forEach((s, i) => {
      const qq = sp(t, tb + i * 0.35, SPRING.bouncy);
      if (qq <= 0) return;
      ctx.save(); ctx.translate(CX, 1080 + i * 130 + (1 - qq) * 90); ctx.globalAlpha = clamp(qq * 2);
      ctx.font = font(fitSize(ctx, s, 900, D, S.w - 40, 118), 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.dark;
      ctx.fillText(s, 0, 0); ctx.restore();
    });
  },
};

function sceneEnd(ctx, t, t0) {
  background(ctx, t);
  const kl = sp(t, t0 + 0.1, SPRING.snappy);
  if (kl > 0) {
    ctx.save(); ctx.globalAlpha = clamp(kl * 1.5);
    ctx.font = font(44, 900, D); ctx.fillStyle = C.accent; ctx.textAlign = 'center'; ctx.letterSpacing = '10px';
    ctx.fillText((REEL.end && REEL.end.kicker) || 'FOLLOW', CX + 5, 520 + (1 - kl) * 40);
    ctx.letterSpacing = '0px'; ctx.restore();
  }
  const size = 220;
  const brand = (REEL.end && REEL.end.brand) || BRAND;
  const bsize = fitSize(ctx, brand, 900, D, S.w, size);
  const L = layout(ctx, brand, font(bsize, 900, D), -4);
  L.glyphs.forEach((g, j) => {
    const q = sp(t, t0 + 0.2 + j * 0.05, SPRING.bouncy);
    if (q <= 0) return;
    ctx.save(); ctx.translate(CX - L.width / 2 + g.cx, 740 + (1 - q) * 160); ctx.scale(q, q);
    ctx.font = font(bsize, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.fillText(g.ch, 0, 0); ctx.restore();
  });
  const tagline = (REEL.end && REEL.end.tagline) || '// daily dev tips';
  const kt = sp(t, t0 + 0.55, SPRING.snappy);
  if (kt > 0) code(ctx, [[tagline, C.dim]], CX - (tagline.length * CW * 44) / 2, 830 + (1 - kt) * 30, 44, clamp(kt * 1.5));
  const chips = (REEL.end && REEL.end.chips) || [];
  chips.slice(0, 4).forEach((s, i) => {
    const q = sp(t, t0 + 0.8 + i * 0.12, SPRING.bouncy);
    if (q <= 0) return;
    const sz = fitCode(s.length, 36, 380), w = s.length * CW * sz + 48;
    const col = i % 2, row = Math.floor(i / 2);
    ctx.save(); ctx.translate(CX + (col ? 1 : -1) * 214, 980 + row * 108); ctx.scale(q, q);
    rrect(ctx, -w / 2, -40, w, 76, 38); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
    code(ctx, [[s, C.accent]], -w / 2 + 24, 12, sz);
    ctx.restore();
  });
  const kbt = sp(t, t0 + 1.4, SPRING.bouncy);
  if (kbt > 0) {
    const pulse = 1 + 0.04 * Math.sin(Math.max(0, t - t0 - 1.8) * 6);
    ctx.save(); ctx.translate(CX, 1300); ctx.scale(kbt * pulse, kbt * pulse);
    rrect(ctx, -300, -60, 600, 120, 60); ctx.fillStyle = C.accent; ctx.fill();
    ctx.font = font(52, 900, D); ctx.fillStyle = C.dark; ctx.textAlign = 'center'; ctx.fillText((REEL.end && REEL.end.button) || 'FOLLOW FOR MORE', 0, 19);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- captions
function buildChunks() {
  const out = [];
  for (const ph of PH) {
    let cur = [];
    const flush = () => { if (cur.length) out.push({ p: ph.i, words: cur }); cur = []; };
    WORDS.filter((w) => w.p === ph.i).forEach((w) => {
      const chars = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
      if (cur.length && (cur.length >= 3 || chars > 17)) flush();
      cur.push(w);
      if (/[.,?:!]$/.test(w.w)) flush();
    });
    flush();
  }
  out.forEach((c) => { c.t0 = c.words[0].t0 - 0.04; });
  out.forEach((c, i) => {
    const nxt = out[i + 1];
    c.t1 = nxt && nxt.p === c.p ? nxt.t0 : PH[c.p].t1 + 0.25;
    if (nxt && nxt.t0 < c.t1) c.t1 = nxt.t0;
  });
  return out;
}
function captions(ctx, t, onAccent) {
  const c = CHUNKS.find((x) => t >= x.t0 && t < x.t1);
  if (!c) return;
  let size = 80;
  ctx.font = font(size, 900, D);
  const gap = size * 0.28;
  const strs = c.words.map((w) => w.w.toUpperCase());
  let total = strs.reduce((n, s) => n + ctx.measureText(s).width, 0) + gap * (strs.length - 1);
  if (total > S.w + 40) { size *= (S.w + 40) / total; total = S.w + 40; ctx.font = font(size, 900, D); }
  const k = sp(t, c.t0, SPRING.snappy);
  let x = CX - total / 2;
  ctx.save();
  ctx.translate(CX, CAP_Y); ctx.scale(lerp(0.8, 1, k), lerp(0.8, 1, k)); ctx.translate(-CX, -CAP_Y);
  ctx.lineJoin = 'round'; ctx.textAlign = 'left';
  c.words.forEach((w, i) => {
    const s = strs[i], wd = ctx.measureText(s).width;
    const active = t >= w.t0 - 0.03 && (i === c.words.length - 1 || t < c.words[i + 1].t0 - 0.03);
    const said = t >= w.t0 - 0.03;
    const pop = active ? 1 + 0.14 * (1 - clamp(sp(t, w.t0 - 0.03, SPRING.snappy))) : 1;
    ctx.save();
    ctx.translate(x + wd / 2, CAP_Y - size * 0.35); ctx.scale(pop, pop); ctx.translate(-(x + wd / 2), -(CAP_Y - size * 0.35));
    ctx.lineWidth = size * 0.16;
    ctx.strokeStyle = active && onAccent ? '#FFFFFF' : C.dark;
    ctx.strokeText(s, x, CAP_Y);
    ctx.fillStyle = active ? (onAccent ? C.dark : C.accent) : (said ? '#FFFFFF' : 'rgba(255,255,255,0.55)');
    ctx.fillText(s, x, CAP_Y);
    ctx.restore();
    x += wd + gap;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- timeline
// transitions between scene i-1 and i: whip left, push up, alternating; iris into a cta
function drawScene(ctx, t, i) {
  const sc = REEL.scenes[i];
  const next = i + 1 < PH.length ? PH[i + 1].t0 : END;
  SCENES[sc.type](ctx, t, i, sc, next);
}
function draw(ctx, u, t) {
  const n = PH.length;
  let i = 0;
  while (i + 1 < n && t >= PH[i + 1].t0 - 0.14) i++;
  if (t >= END - 0.05) {
    const p = E.inOutCubic(prog(t, END - 0.05, END + 0.3));
    if (p < 1) { ctx.save(); ctx.translate(0, -p * H); drawScene(ctx, t, n - 1); ctx.restore(); }
    ctx.save(); ctx.translate(0, (1 - p) * H); sceneEnd(ctx, t, END); ctx.restore();
  } else if (i > 0 && t < PH[i].t0 + 0.18) {
    const tc = PH[i].t0;
    if (REEL.scenes[i].type === 'cta') {
      const r = E.inOutCubic(prog(t, tc - 0.2, tc + 0.08)) * Math.hypot(W, H);
      drawScene(ctx, t, i - 1);
      ctx.save(); ctx.beginPath(); ctx.arc(CX, 960, Math.max(0.1, r), 0, Math.PI * 2); ctx.clip(); drawScene(ctx, t, i); ctx.restore();
    } else {
      const p = E.inOutCubic(prog(t, tc - 0.14, tc + 0.18));
      const vertical = i % 2 === 0;
      const [ox, oy] = vertical ? [0, -H] : [-W, 0];
      ctx.save(); ctx.translate(ox * p, oy * p); drawScene(ctx, t, i - 1); ctx.restore();
      ctx.save(); ctx.translate(-ox * (1 - p), -oy * (1 - p)); drawScene(ctx, t, i); ctx.restore();
    }
  } else drawScene(ctx, t, i);
  const ctaOn = REEL.scenes[i].type === 'cta' && t >= PH[i].t0 - 0.05 && t < END;
  captions(ctx, t, ctaOn);
}

function post(ctx, u, t) {
  if (!GRAIN) return;
  const f = Math.floor(t * 60);
  ctx.save(); ctx.globalAlpha = 0.06; ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(M.hash01(f, 5) * 256), oy = Math.floor(M.hash01(f, 9) * 256);
  for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) ctx.drawImage(GRAIN, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------- hits from the spec
function buildHits() {
  const h = (t, label, sfx, opts) => HITS.push([+U(t).toFixed(3), label, sfx, opts]);
  const notes = ['A4', 'C5', 'E5', 'A5', 'C6', 'E6'];
  REEL.scenes.forEach((sc, p) => {
    const t0 = PH[p].t0;
    if (sc.type === 'hook') {
      h(t0, 'stamp', 'impact');
      if (sc.code) h(cue(p, sc.codeAt, 0.5) - 0.06, 'code lands', 'thud', { gain: 0.6 });
      h(cue(p, sc.strikeAt, 1.2) + 0.12, 'strike', 'whoosh', { len: 0.25, from: 3000, to: 900 });
      return;
    }
    if (sc.type === 'cta') {
      h(t0 - 0.2, 'iris', 'swell', { len: 0.45 });
      h(cue(p, sc.at, 0) - 0.05, 'save card', 'impact', { gain: 0.6 });
      h(cue(p, sc.bottomAt, 1.6) - 0.03, 'bottom 1', 'thud', { gain: 0.5 });
      h(cue(p, sc.bottomAt, 1.6) + 0.35, 'bottom 2', 'thud', { gain: 0.5 });
      return;
    }
    const prevHook = p > 0 && REEL.scenes[p - 1].type === 'hook';
    h(t0, `scene ${p}`, prevHook ? 'blip' : 'whoosh', prevHook ? { pitch: 'A5' } : { len: 0.35, pan: p % 2 ? 0.2 : -0.2 });
    (sc.lines || []).forEach((l, i) => h(cue(p, l.at, 0.1 + i * 0.25) - 0.05, `line ${i}`, 'click'));
    if (sc.output) (sc.output.lines || []).forEach((l, i) => h(cue(p, l.at, 0.3 + i * 0.4), `output ${i}`, 'type', { len: 0.5 }));
    if (sc.type === 'table') {
      const th = cue(p, sc.at, 0.8) - 0.05;
      for (let j = 0; j <= (sc.rows || []).length; j++) h(th + j * 0.3, `row ${j}`, 'pop', { pitch: notes[j % notes.length] });
    }
    if (sc.type === 'counter') {
      const ta = cue(p, sc.from, 0.4) + 0.1, tb = cue(p, sc.to, 2.5);
      [0.2, 0.4, 0.6, 0.8].forEach((f) => h(lerp(ta, tb, f), 'tick', 'tick'));
      h(tb, 'value lands', 'bell', { pitch: 'E6' });
    }
    if (sc.type === 'brand') h(cue(p, sc.nameAt, 0.2), 'brand name', 'bell', { pitch: 'E6' });
    if (sc.type === 'credits') {
      h(cue(p, sc.nameAt, 0.4), 'name', 'bell', { pitch: 'A5' });
      (sc.details || []).forEach((d, i) => h(cue(p, d.at, 1 + i * 0.4), `detail ${i}`, 'tick'));
    }
    if (sc.type === 'big') {
      h(cue(p, sc.at, 1.2) - 0.08, 'big grows', 'boing', { pitch: 'A3', to: 'A5' });
      (sc.tags || []).forEach((_, i) => h(cue(p, sc.tagsAt, 2) + i * 0.1, `tag ${i}`, 'tick'));
    }
  });
  h(END, 'end card', 'whoosh', { len: 0.35 });
  h(END + 0.2, 'brand', 'bell', { pitch: 'A5' });
  ((REEL.end && REEL.end.chips) || []).slice(0, 4).forEach((_, i) => h(END + 0.8 + i * 0.12, `end chip ${i}`, 'blip', { pitch: ['A5', 'C6', 'E6', 'A6'][i] }));
  h(END + 1.4, 'follow button', 'pop', { pitch: 'A4' });
  HITS.sort((a, b) => a[0] - b[0]);
}

M.film({
  fonts: [font(100, 900, D), font(40, 500, MONO)],
  hits: HITS,
  async init(ctx) {
    const [reel, words] = await Promise.all([fetch('reel.json').then((r) => r.json()), fetch('words.json').then((r) => r.json())]);
    REEL = reel; WORDS = words.words; PH = words.phrases;
    Object.assign(C, REEL.theme || {});
    const paths = [...new Set(REEL.scenes.flatMap((sc) => [sc.img, sc.logo]).filter(Boolean))];
    await Promise.all(paths.map(async (src) => { const im = new Image(); im.src = src; await im.decode(); IMGS[src] = im; }));
    if (REEL.scenes.length !== PH.length) console.error(`reel.json has ${REEL.scenes.length} scenes but ${PH.length} phrases`);
    END = PH[PH.length - 1].t1 + 0.12;
    CHUNKS = buildChunks();
    ctx.font = font(100, 500, MONO); CW = ctx.measureText('MMMMMMMMMM').width / 1000;
    GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256;
    const g = GRAIN.getContext('2d'), im = g.createImageData(256, 256), r = mulberry32(7);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    buildHits();
  },
  draw,
  post,
});
