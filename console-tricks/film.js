// 3 console tricks: pure function of time. window.seek(t) paints frame t (see lib/motion.js).
// Scenes are timed from the placed voice-over (words.json, written by audio/vo_edit.py), so every
// animation lands on the word that names it. docs/shotlist.md is the plan.
import * as M from './lib/motion.js';

const { W, H, FORMAT, E, prog, lerp, clamp, spring, SPRING, wobble, font, layout, fitSize, fill, rrect, U, noise1, mulberry32 } = M;

const C = {
  bg: '#0B0B10', dot: '#1B1B26', ink: '#F2F2F5', dim: '#7A7A8C', accent: '#FFD60A',
  red: '#FF3B30', panel: '#14141C', line: '#2C2C3A', dark: '#0B0B10',
};
const D = 'Display', MONO = 'UI';
const S = FORMAT.safe;            // 9x16: x 72..930, y 250..1490
const CX = W / 2;
const CAP_Y = 1395;               // caption baseline (above the Shorts title/buttons)

let WORDS = [], PH = [], CHUNKS = [], GRAIN = null;
const HITS = [];

// word start (seconds) of the k-th word in phrase p that starts with w
const wt = (p, w, k = 0) => {
  const l = WORDS.filter((x) => x.p === p && x.w.toLowerCase().startsWith(w.toLowerCase()));
  if (!l.length) throw new Error(`no word ${w} in phrase ${p}`);
  return (l[k] || l[0]).t0;
};
const sp = (t, t0, cfg = SPRING.snappy) => (t < t0 ? 0 : spring(t - t0, cfg));

// ---------------------------------------------------------------- drawing helpers
function codeW(size) { return size * 0.6; } // Cascadia Code advance is 0.6 em (measured in init)
let CW = 0.6;
function code(ctx, parts, x, y, size, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = font(size, 500, MONO); ctx.textAlign = 'left';
  let cx = x;
  for (const [s, c] of parts) { ctx.fillStyle = c; ctx.fillText(s, cx, y); cx += s.length * CW * size; }
  ctx.restore();
  return cx - x;
}
const len = (parts) => parts.reduce((n, [s]) => n + s.length, 0);

function chip(ctx, label, t, t0) {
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

function panel(ctx, x, y, w, h, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  rrect(ctx, x, y, w, h, 26); ctx.fillStyle = C.panel; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
  ctx.restore();
}

function background(ctx, t, color = C.bg, dot = C.dot) {
  fill(ctx, color);
  ctx.fillStyle = dot;
  const g = 54, oy = (t * 14) % g;
  for (let y = -g + oy; y < H + g; y += g) for (let x = g / 2; x < W; x += g) ctx.fillRect(x - 2, y - 2, 4, 4);
}

// ---------------------------------------------------------------- S1+S2: hook, trick 1 (0 .. p3)
function sceneOne(ctx, t) {
  const p2 = PH[1].t0;
  background(ctx, t);
  M.shake(ctx, t, 0, 22, 3, 0.18);

  // STOP: on screen from frame 0, stamped; leaves upward when trick 1 starts
  const k = spring(t + 0.07, SPRING.bouncy);
  const out = E.inBack(prog(t, p2 - 0.08, p2 + 0.3), 1.6);
  if (out < 1) {
    const size = fitSize(ctx, 'STOP', 900, D, S.w * 0.9, 330);
    ctx.save();
    ctx.translate(CX, 640 - out * 1100);
    ctx.rotate(-0.07 + (1 - k) * 0.25);
    ctx.scale(lerp(1.5, 1, k), lerp(1.5, 1, k));
    ctx.font = font(size, 900, D); ctx.textAlign = 'center';
    ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.strokeStyle = C.dark; ctx.strokeText('STOP', 0, size * 0.36);
    ctx.fillStyle = C.accent; ctx.fillText('STOP', 0, size * 0.36);
    ctx.restore();
  }

  // the code line: console.log(user) -> console.log({ user })
  const tc = wt(0, 'console');
  const kc = sp(t, tc - 0.06, SPRING.snappy);
  if (kc > 0) {
    const size = 64, cw = CW * size;
    const tb = wt(1, 'braces') - 0.12;
    const kb = sp(t, tb, SPRING.bouncy), kl = clamp(sp(t, tb, SPRING.snappy));
    const n = 17 + 4 * kl;
    const y = lerp(900, 820, E.inOutCubic(prog(t, p2, p2 + 0.4)));
    const x0 = CX - (n * cw) / 2;
    ctx.save();
    const s = lerp(1.35, 1, kc);
    ctx.translate(CX, y); ctx.scale(s, s); ctx.translate(-CX, -y);
    ctx.globalAlpha = clamp(kc * 1.5);
    code(ctx, [['console', C.ink], ['.log', C.accent], ['(', C.dim]], x0, y, size);
    code(ctx, [['user', C.ink]], x0 + (12 + 2 * kl) * cw, y, size);
    code(ctx, [[')', C.dim]], x0 + (16 + 4 * kl) * cw, y, size);
    if (kb > 0) {
      ctx.font = font(size, 700, MONO); ctx.fillStyle = C.accent; ctx.textAlign = 'center';
      const bs = lerp(2.2, 1, kb);
      for (const [ch, ix, dir] of [['{', 12, -1], ['}', 17 + 2 * kl, 1]]) {
        ctx.save();
        ctx.translate(x0 + (ix + 0.5) * cw + dir * (1 - kb) * 420, y - size * 0.35);
        ctx.rotate(dir * (1 - kb) * 1.2); ctx.scale(bs, bs);
        ctx.fillText(ch, 0, size * 0.35);
        ctx.restore();
      }
    }
    // red strike on "like this", pulled away when the fix starts
    const ts = wt(0, 'like');
    const a = E.outCubic(prog(t, ts, ts + 0.16)), b = E.inCubic(prog(t, p2 - 0.05, p2 + 0.15));
    if (a > b) {
      const xa = x0 - 30, xb = x0 + n * cw + 30;
      ctx.lineCap = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = C.red;
      ctx.beginPath();
      ctx.moveTo(lerp(xa, xb, b), y - 22 + 18 * b); ctx.lineTo(lerp(xa, xb, a), y - 22 + 18 * a);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (t < p2 - 0.1) return;
  chip(ctx, 'TRICK 1', t, p2);

  // output panel: the old log (no name), then the new one with the name
  const kp = sp(t, p2 + 0.1, SPRING.gentle);
  const py = lerp(H + 40, 960, kp), px = S.x, pw = S.w, phh = 270;
  panel(ctx, px, py, pw, phh);
  code(ctx, [['> output', C.dim]], px + 34, py + 56, 28);
  const size = 44;
  const lineA = [['{name:', C.dim], ["'Ana'", C.dim], [', age:21}', C.dim]];
  const ya = py + 128;
  code(ctx, lineA, px + 34, ya, size);
  const ttype = wt(1, 'prints');
  const kq = prog(t, ttype - 0.1, ttype + 0.05);
  if (kq > 0) { // strike the old one
    ctx.save(); ctx.strokeStyle = C.dim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px + 30, ya - 13); ctx.lineTo(px + 34 + len(lineA) * CW * size * kq, ya - 13); ctx.stroke();
    ctx.restore();
  }
  const full = "{ user: {name:'Ana', age:21} }";
  const nshow = Math.floor(clamp((t - ttype) / 0.022, 0, full.length));
  if (nshow > 0) {
    const s = full.slice(0, nshow);
    const yb = py + 208;
    const pop = 1 + 0.25 * wobble(t - wt(1, 'variable'), 2.5, 6) * (t > wt(1, 'variable') ? 1 : 0);
    code(ctx, [[s.slice(0, 2), C.ink]], px + 34, yb, size);
    if (nshow > 2) {
      const ux = px + 34 + 2 * CW * size, uw = 4 * CW * size;
      ctx.save(); ctx.translate(ux + uw / 2, yb - 14); ctx.scale(pop, pop); ctx.translate(-(ux + uw / 2), -(yb - 14));
      code(ctx, [[s.slice(2, 6), C.accent]], ux, yb, size);
      ctx.restore();
    }
    if (nshow > 6) code(ctx, [[s.slice(6), C.ink]], px + 34 + 6 * CW * size, yb, size);
  }
}

// ---------------------------------------------------------------- S3: console.table (p3 .. p4)
const ROWS = [['0', 'Ana', '21'], ['1', 'Ben', '34'], ['2', 'Cy', '27']];
function sceneTwo(ctx, t) {
  const p3 = PH[2].t0;
  background(ctx, t);
  chip(ctx, 'TRICK 2', t, p3 + 0.05);
  const tt = wt(2, 'console');
  // the array, as it looks in a plain log
  const kArr = sp(t, p3 + 0.1, SPRING.snappy);
  const gone = E.inOutCubic(prog(t, tt + 0.6, tt + 0.95));
  if (kArr > 0 && gone < 1) {
    const s = '[{…}, {…}, {…}]';
    const size = 60;
    ctx.save(); ctx.globalAlpha = 1 - gone;
    const y = lerp(820, 960, gone) + (1 - kArr) * 120;
    code(ctx, [[s, C.dim]], CX - (s.length * CW * size) / 2, y, size);
    ctx.restore();
    if (t > wt(2, 'array') && t < tt + 0.6) {
      const q = E.outBack(prog(t, wt(2, 'array'), wt(2, 'array') + 0.3));
      ctx.save(); ctx.font = font(54, 900, D); ctx.fillStyle = C.red; ctx.textAlign = 'center';
      ctx.translate(CX + 300, y - 100); ctx.rotate(0.12); ctx.scale(q, q);
      ctx.fillText('???', 0, 0); ctx.restore();
    }
  }
  // the call
  const kc = sp(t, tt - 0.05, SPRING.bouncy);
  if (kc > 0) {
    const parts = [['console', C.ink], ['.table', C.accent], ['(', C.dim], ['users', C.ink], [')', C.dim]];
    const size = 62, w = len(parts) * CW * size;
    ctx.save();
    const y = 560 - (1 - kc) * 80;
    ctx.globalAlpha = clamp(kc * 1.6);
    code(ctx, parts, CX - w / 2, y, size);
    ctx.restore();
  }
  // the table builds: header, then a row per beat
  const th = wt(2, 'turns') - 0.05;
  const x = S.x, w = S.w, y0 = 700, hh = 92, rh = 108;
  const cols = [0, 0.26, 0.66, 1];
  const kh = sp(t, th, SPRING.snappy);
  if (kh <= 0) return;
  const step = 0.3;
  const nrows = ROWS.length;
  const lastK = sp(t, th + step * nrows, SPRING.snappy);
  const tableH = hh + rh * nrows * clamp(prog(t, th, th + step * nrows + 0.2) * 1.1);
  ctx.save();
  ctx.globalAlpha = clamp(kh * 1.4);
  rrect(ctx, x, y0, w, hh + rh * nrows, 22); ctx.fillStyle = C.panel; ctx.fill();
  ctx.restore();
  // header
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y0, w, Math.max(hh, tableH)); ctx.clip();
  rrect(ctx, x, y0, w, hh, 22); ctx.fillStyle = '#1E1E28'; ctx.fill();
  const hdr = ['(index)', 'name', 'age'];
  hdr.forEach((s, i) => {
    const q = sp(t, th + i * 0.06, SPRING.bouncy);
    code(ctx, [[s, C.accent]], x + cols[i] * w + 28, y0 + 60 + (1 - q) * 40, 38, clamp(q));
  });
  ROWS.forEach((r, j) => {
    const q = sp(t, th + step * (j + 1), SPRING.bouncy);
    if (q <= 0) return;
    const ry = y0 + hh + j * rh;
    ctx.save(); ctx.globalAlpha = clamp(q * 1.5);
    ctx.translate(0, (1 - q) * -60);
    ctx.strokeStyle = C.line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
    r.forEach((s, i) => code(ctx, [[s, i === 0 ? C.dim : C.ink]], x + cols[i] * w + 28, ry + 70, 46));
    ctx.restore();
  });
  // column rules draw down
  ctx.strokeStyle = C.line; ctx.lineWidth = 2;
  for (const c of [cols[1], cols[2]]) {
    ctx.beginPath(); ctx.moveTo(x + c * w, y0); ctx.lineTo(x + c * w, y0 + tableH); ctx.stroke();
  }
  ctx.restore();
  // border
  ctx.save(); ctx.globalAlpha = clamp(kh * 1.4);
  rrect(ctx, x, y0, w, hh + rh * nrows, 22); ctx.lineWidth = 3; ctx.strokeStyle = lastK > 0.5 ? C.accent : C.line; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- S4: console.time (p4 .. p5)
function sceneThree(ctx, t) {
  const p4 = PH[3].t0;
  background(ctx, t);
  chip(ctx, 'TRICK 3', t, p4 + 0.05);
  const t1 = wt(3, 'console'), t2 = wt(3, 'timeEnd'), tEnd = wt(3, 'takes');
  // code block
  const size = 54, lh = 80, bx = S.x + 6, by = 470;
  const lines = [
    [t1 - 0.05, [['console', C.ink], ['.time', C.accent], ['(', C.dim], ["'loop'", C.ink], [')', C.dim]]],
    [t1 + 0.35, [['  doWork()', C.dim]]],
    [t2 - 0.05, [['console', C.ink], ['.timeEnd', C.accent], ['(', C.dim], ["'loop'", C.ink], [')', C.dim]]],
  ];
  lines.forEach(([t0, parts], i) => {
    const q = sp(t, t0, SPRING.snappy);
    if (q <= 0) return;
    code(ctx, parts, bx + (1 - q) * 120, by + i * lh, size, clamp(q * 1.5));
  });
  // stopwatch ring
  const kr = sp(t, p4 + 0.02, SPRING.bouncy);
  if (kr > 0) {
    const cx = CX, cy = 930, r = 205 * kr;
    const sweep = E.inOutSine(prog(t, t1 + 0.1, tEnd));
    const landed = t >= tEnd;
    ctx.save();
    ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.strokeStyle = C.line; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    // crown
    rrect(ctx, cx - 30, cy - r - 62, 60, 30, 8); ctx.fillStyle = C.line; ctx.fill();
    if (sweep > 0) {
      ctx.strokeStyle = C.accent;
      ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep * Math.PI * 2 * 0.999); ctx.stroke();
    }
    // counter
    const val = (4.21 * sweep).toFixed(2);
    const pop = landed ? 1 + 0.22 * wobble(t - tEnd, 2.4, 5) : 1;
    ctx.translate(cx, cy); ctx.scale(pop * kr, pop * kr);
    ctx.font = font(124, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = landed ? C.accent : C.ink;
    ctx.fillText(val, 0, 30);
    ctx.font = font(40, 500, MONO); ctx.fillStyle = C.dim; ctx.fillText('ms', 0, 92);
    ctx.restore();
  }
  // result line
  const kq = sp(t, tEnd + 0.08, SPRING.bouncy);
  if (kq > 0) {
    const s = 'loop: 4.21 ms', size2 = 46, w = s.length * CW * size2 + 64;
    ctx.save(); ctx.translate(CX, 1230); ctx.scale(kq, kq);
    rrect(ctx, -w / 2, -48, w, 84, 20); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.accent; ctx.stroke();
    code(ctx, [[s, C.accent]], -w / 2 + 32, 10, size2);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- S5: %c styled logs (p5 .. p6)
function sceneFour(ctx, t) {
  const p5 = PH[4].t0;
  background(ctx, t);
  chip(ctx, 'BONUS', t, p5 + 0.05);
  const tc = wt(4, '%c'), ts = wt(4, 'style'), tcss = wt(4, 'CSS');
  const size = 46, bx = S.x + 6, by = 470;
  const kc = sp(t, p5 + 0.15, SPRING.snappy);
  if (kc > 0) {
    code(ctx, [['console', C.ink], ['.log', C.accent], ['(', C.dim], ["'", C.ink]], bx, by, size, clamp(kc * 1.5));
    // %c gets its own box and pulse
    const cx = bx + 13 * CW * size, cw2 = 2 * CW * size;
    const pulse = t > tc ? 1 + 0.4 * wobble(t - tc, 2.6, 5) : 1;
    ctx.save(); ctx.globalAlpha = clamp(kc * 1.5);
    ctx.translate(cx + cw2 / 2, by - 15); ctx.scale(pulse, pulse); ctx.translate(-(cx + cw2 / 2), -(by - 15));
    if (t > tc) { rrect(ctx, cx - 8, by - 46, cw2 + 16, 62, 10); ctx.fillStyle = C.accent; ctx.fill(); }
    code(ctx, [['%c', t > tc ? C.dark : C.ink]], cx, by, size);
    ctx.restore();
    code(ctx, [["Hello',", C.ink]], bx + 15 * CW * size, by, size, clamp(kc * 1.5));
    code(ctx, [["  'color:", C.dim], ['gold', C.accent], ['; font-size:', C.dim], ['90px', C.accent], ["')", C.dim]], bx, by + 66, size, clamp(sp(t, p5 + 0.3) * 1.5));
  }
  // the console output: a giant styled Hello
  const kp = sp(t, p5 + 0.35, SPRING.gentle);
  const py = lerp(H + 40, 660, kp);
  panel(ctx, S.x, py, S.w, 520);
  code(ctx, [['> output', C.dim]], S.x + 34, py + 56, 28);
  const kh = sp(t, ts - 0.08, SPRING.bouncy);
  const plain = 1 - clamp(kh * 3);
  if (plain > 0 && t > p5 + 0.5) code(ctx, [['%cHello', C.dim]], S.x + 34, py + 150, 40, plain);
  if (kh > 0) {
    const sz = lerp(40, 210, kh);
    const q = t > tcss ? wobble(t - tcss, 2.2, 5) * 0.12 : 0;
    ctx.save(); ctx.translate(CX, py + 300); ctx.scale(1 + q, 1 - q); ctx.rotate(-0.04 * kh);
    ctx.font = font(sz, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.accent;
    ctx.fillText('Hello', 0, sz * 0.36);
    ctx.restore();
  }
  // CSS properties as chips
  ['color', 'font-size', 'background'].forEach((s, i) => {
    const q = sp(t, tcss + i * 0.1, SPRING.bouncy);
    if (q <= 0) return;
    const sz = 30, w = s.length * CW * sz + 36;
    const xs = [S.x + 40, S.x + 40 + 7 * CW * sz + 36 + 18, S.x + 40 + 16 * CW * sz + 72 + 36];
    ctx.save(); ctx.globalAlpha = clamp(q * 1.5);
    ctx.translate(xs[i], py + 440 + (1 - q) * 40);
    rrect(ctx, 0, -38, w, 56, 28); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
    code(ctx, [[s, C.ink]], 18, 0, sz);
    ctx.restore();
  });
}

// ---------------------------------------------------------------- S6: save + follow (p6 .. end of VO)
function bookmark(ctx, cx, cy, s, color) {
  const w = 150 * s, h = 200 * s;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2 + 18 * s);
  ctx.quadraticCurveTo(cx - w / 2, cy - h / 2, cx - w / 2 + 18 * s, cy - h / 2);
  ctx.lineTo(cx + w / 2 - 18 * s, cy - h / 2);
  ctx.quadraticCurveTo(cx + w / 2, cy - h / 2, cx + w / 2, cy - h / 2 + 18 * s);
  ctx.lineTo(cx + w / 2, cy + h / 2); ctx.lineTo(cx, cy + h / 2 - 52 * s); ctx.lineTo(cx - w / 2, cy + h / 2);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function sceneSave(ctx, t) {
  fill(ctx, C.accent);
  const ts = wt(5, 'Save'), tf = wt(5, 'Follow');
  const kb = sp(t, ts - 0.05, SPRING.bouncy);
  const sq = 0.12 * wobble(t - ts - 0.15, 2.2, 4);
  if (kb > 0) {
    ctx.save(); ctx.translate(CX, 560); ctx.scale(kb * (1 + sq), kb * (1 - sq)); ctx.rotate((1 - kb) * -0.5);
    bookmark(ctx, 0, 0, 1.05, C.dark);
    ctx.restore();
  }
  const words = [['SAVE', ts], ['THIS', wt(5, 'this')]];
  const size = fitSize(ctx, 'SAVE THIS', 900, D, S.w, 190);
  ctx.font = font(size, 900, D);
  const wSave = ctx.measureText('SAVE ').width, wAll = ctx.measureText('SAVE THIS').width;
  words.forEach(([w, t0], i) => {
    const q = sp(t, t0 - 0.03, SPRING.bouncy);
    if (q <= 0) return;
    const x = CX - wAll / 2 + (i ? wSave : 0);
    ctx.save(); ctx.translate(x, 860); ctx.scale(lerp(1.8, 1, q), lerp(1.8, 1, q));
    ctx.font = font(size, 900, D); ctx.fillStyle = C.dark; ctx.textAlign = 'left'; ctx.globalAlpha = clamp(q * 2);
    ctx.fillText(w, 0, 0); ctx.restore();
  });
  // 1 dev tip a day
  const kf = sp(t, tf - 0.05, SPRING.snappy);
  if (kf > 0) {
    ctx.save(); ctx.globalAlpha = clamp(kf * 1.5);
    rrect(ctx, S.x + 40, 930 + (1 - kf) * 50, S.w - 80, 6, 3); ctx.fillStyle = C.dark; ctx.fill();
    ctx.restore();
  }
  [['1 DEV TIP', wt(5, 'one'), 1080], ['A DAY', wt(5, 'a', 1) - 0.02, 1210]].forEach(([s, t0, y]) => {
    const q = sp(t, t0 - 0.03, SPRING.bouncy);
    if (q <= 0) return;
    ctx.save(); ctx.translate(CX, y + (1 - q) * 90); ctx.globalAlpha = clamp(q * 2);
    ctx.font = font(118, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.dark;
    ctx.fillText(s, 0, 0); ctx.restore();
  });
}

// ---------------------------------------------------------------- S7: end card
function sceneEnd(ctx, t, t0) {
  background(ctx, t);
  const kl = sp(t, t0 + 0.1, SPRING.snappy);
  if (kl > 0) {
    ctx.save(); ctx.globalAlpha = clamp(kl * 1.5);
    ctx.font = font(44, 900, D); ctx.fillStyle = C.accent; ctx.textAlign = 'center'; ctx.letterSpacing = '10px';
    ctx.fillText('FOLLOW', CX + 5, 520 + (1 - kl) * 40);
    ctx.letterSpacing = '0px'; ctx.restore();
  }
  const size = 220;
  const L = layout(ctx, 'Dewey', font(size, 900, D), -4);
  L.glyphs.forEach((g, j) => {
    const q = sp(t, t0 + 0.2 + j * 0.05, SPRING.bouncy);
    if (q <= 0) return;
    ctx.save();
    ctx.translate(CX - L.width / 2 + g.cx, 740 + (1 - q) * 160); ctx.scale(q, q);
    ctx.font = font(size, 900, D); ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
    ctx.fillText(g.ch, 0, 0); ctx.restore();
  });
  const kt = sp(t, t0 + 0.55, SPRING.snappy);
  if (kt > 0) code(ctx, [['// daily dev tips', C.dim]], CX - (17 * CW * 44) / 2, 830 + (1 - kt) * 30, 44, clamp(kt * 1.5));
  const chips = ['{ var }', 'console.table', 'console.time', '%c'];
  chips.forEach((s, i) => {
    const q = sp(t, t0 + 0.8 + i * 0.12, SPRING.bouncy);
    if (q <= 0) return;
    const sz = 36, w = s.length * CW * sz + 48;
    const col = i % 2, row = Math.floor(i / 2);
    const cxp = CX + (col ? 1 : -1) * 214, cy = 980 + row * 108;
    ctx.save(); ctx.translate(cxp, cy); ctx.scale(q, q);
    rrect(ctx, -w / 2, -40, w, 76, 38); ctx.fillStyle = C.panel; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.line; ctx.stroke();
    code(ctx, [[s, C.accent]], -w / 2 + 24, 12, sz);
    ctx.restore();
  });
  // follow button
  const kbt = sp(t, t0 + 1.4, SPRING.bouncy);
  if (kbt > 0) {
    const pulse = 1 + 0.04 * Math.sin(Math.max(0, t - t0 - 1.8) * 6);
    ctx.save(); ctx.translate(CX, 1300); ctx.scale(kbt * pulse, kbt * pulse);
    rrect(ctx, -300, -60, 600, 120, 60); ctx.fillStyle = C.accent; ctx.fill();
    ctx.font = font(52, 900, D); ctx.fillStyle = C.dark; ctx.textAlign = 'center'; ctx.fillText('FOLLOW FOR MORE', 0, 19);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- captions
function buildChunks() {
  const out = [];
  for (const ph of PH) {
    const ws = WORDS.filter((w) => w.p === ph.i);
    let cur = [];
    const flush = () => { if (cur.length) out.push({ p: ph.i, words: cur }); cur = []; };
    ws.forEach((w) => {
      const chars = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
      if (cur.length && (cur.length >= 3 || chars > 17)) flush();
      cur.push(w);
      if (/[.,?:]$/.test(w.w)) flush();
    });
    flush();
  }
  out.forEach((c) => { c.t0 = c.words[0].t0 - 0.04; });
  out.forEach((c, i) => {
    const nxt = out[i + 1];
    const phEnd = PH[c.p].t1 + 0.25;
    c.t1 = nxt && nxt.p === c.p ? nxt.t0 - 0.04 : phEnd;
    if (nxt && nxt.t0 - 0.04 < c.t1) c.t1 = nxt.t0 - 0.04;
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
    const s = strs[i];
    const wd = ctx.measureText(s).width;
    const active = t >= w.t0 - 0.03 && (i === c.words.length - 1 || t < c.words[i + 1].t0 - 0.03);
    const said = t >= w.t0 - 0.03;
    const pop = active ? 1 + 0.14 * (1 - clamp(sp(t, w.t0 - 0.03, SPRING.snappy))) : 1;
    ctx.save();
    ctx.translate(x + wd / 2, CAP_Y - size * 0.35); ctx.scale(pop, pop); ctx.translate(-(x + wd / 2), -(CAP_Y - size * 0.35));
    const fillC = active ? (onAccent ? C.dark : C.accent) : (said ? '#FFFFFF' : 'rgba(255,255,255,0.55)');
    ctx.lineWidth = size * 0.16;
    ctx.strokeStyle = active && onAccent ? '#FFFFFF' : C.dark;
    ctx.strokeText(s, x, CAP_Y);
    ctx.fillStyle = fillC; ctx.fillText(s, x, CAP_Y);
    ctx.restore();
    x += wd + gap;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- timeline + transitions
function whip(t, tc) { return E.inOutCubic(prog(t, tc - 0.14, tc + 0.18)); }
function drawAt(ctx, dx, dy, fn) { ctx.save(); ctx.translate(dx, dy); fn(); ctx.restore(); }

function draw(ctx, u, t) {
  const p3 = PH[2].t0, p4 = PH[3].t0, p5 = PH[4].t0, p6 = PH[5].t0, end = PH[5].t1 + 0.12;
  if (t < p3 - 0.14) sceneOne(ctx, t);
  else if (t < p3 + 0.18) { const p = whip(t, p3); drawAt(ctx, -p * W, 0, () => sceneOne(ctx, t)); drawAt(ctx, (1 - p) * W, 0, () => sceneTwo(ctx, t)); }
  else if (t < p4 - 0.14) sceneTwo(ctx, t);
  else if (t < p4 + 0.18) { const p = whip(t, p4); drawAt(ctx, -p * W, 0, () => sceneTwo(ctx, t)); drawAt(ctx, (1 - p) * W, 0, () => sceneThree(ctx, t)); }
  else if (t < p5 - 0.14) sceneThree(ctx, t);
  else if (t < p5 + 0.18) { const p = whip(t, p5); drawAt(ctx, 0, -p * H, () => sceneThree(ctx, t)); drawAt(ctx, 0, (1 - p) * H, () => sceneFour(ctx, t)); }
  else if (t < p6 - 0.2) sceneFour(ctx, t);
  else if (t < end) {
    // iris: the yellow Hello opens into the save card
    const r = E.inOutCubic(prog(t, p6 - 0.2, p6 + 0.08)) * Math.hypot(W, H);
    if (r < Math.hypot(W, H)) sceneFour(ctx, t);
    ctx.save(); ctx.beginPath(); ctx.arc(CX, 960, Math.max(0.1, r), 0, Math.PI * 2); ctx.clip();
    sceneSave(ctx, t); ctx.restore();
  }
  if (t >= end - 0.05 && t < end + 0.3) {
    const p = E.inOutCubic(prog(t, end - 0.05, end + 0.3));
    drawAt(ctx, 0, -p * H, () => sceneSave(ctx, t)); drawAt(ctx, 0, (1 - p) * H, () => sceneEnd(ctx, t, end));
  } else if (t >= end + 0.3) sceneEnd(ctx, t, end);

  const onAccent = t >= p6 - 0.05 && t < end;
  captions(ctx, t, onAccent);
}

function post(ctx, u, t) {
  if (!GRAIN) return;
  const f = Math.floor(t * 60);
  ctx.save(); ctx.globalAlpha = 0.06; ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(M.hash01(f, 5) * 256), oy = Math.floor(M.hash01(f, 9) * 256);
  for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) ctx.drawImage(GRAIN, x, y);
  ctx.restore();
}

M.film({
  fonts: [font(100, 900, D), font(40, 500, MONO)],
  hits: HITS,
  async init(ctx) {
    const d = await fetch('words.json').then((r) => r.json());
    WORDS = d.words; PH = d.phrases;
    CHUNKS = buildChunks();
    ctx.font = font(100, 500, MONO); CW = ctx.measureText('MMMMMMMMMM').width / 1000;
    // grain tile (seeded)
    GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256;
    const g = GRAIN.getContext('2d'), im = g.createImageData(256, 256), r = mulberry32(7);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    // hits, from the words they belong to
    const end = PH[5].t1 + 0.12;
    const h = (t, label, sfx, opts) => HITS.push([+U(t).toFixed(3), label, sfx, opts]);
    h(0.0, 'STOP stamp', 'impact');
    h(wt(0, 'console') - 0.06, 'code line lands', 'thud', { gain: 0.6 });
    h(wt(0, 'like') + 0.12, 'red strike', 'whoosh', { len: 0.25, from: 3000, to: 900 });
    h(PH[1].t0, 'trick 1 chip', 'blip', { pitch: 'A5' });
    h(wt(1, 'braces') - 0.12, 'braces fly in', 'pop+thud', { pitch: 'E5' });
    h(wt(1, 'prints'), 'output types', 'type', { len: 0.65 });
    h(wt(1, 'variable'), 'user highlight', 'pop', { pitch: 'A5' });
    h(PH[2].t0, 'whip to trick 2', 'whoosh', { len: 0.35 });
    h(wt(2, 'array'), '???', 'boing', { pitch: 'E4', to: 'A4' });
    h(wt(2, 'console') - 0.05, 'table call lands', 'thud');
    const th = wt(2, 'turns') - 0.05;
    ['A4', 'C5', 'E5', 'A5'].forEach((p, i) => h(th + i * 0.3, `table row ${i}`, 'pop', { pitch: p }));
    h(PH[3].t0, 'whip to trick 3', 'whoosh', { len: 0.35, pan: 0.2 });
    h(wt(3, 'console') - 0.05, 'time()', 'click');
    h(wt(3, 'timeEnd') - 0.05, 'timeEnd()', 'click');
    [0.2, 0.4, 0.6, 0.8].forEach((f) => h(lerp(wt(3, 'console') + 0.1, wt(3, 'takes'), f), 'stopwatch tick', 'tick'));
    h(wt(3, 'takes'), 'time lands', 'bell', { pitch: 'E6' });
    h(PH[4].t0, 'push to bonus', 'whoosh', { len: 0.35, from: 2400, to: 600 });
    h(wt(4, '%c'), '%c pulse', 'blip', { pitch: 'E6' });
    h(wt(4, 'style') - 0.08, 'Hello grows', 'boing', { pitch: 'A3', to: 'A5' });
    ['C6', 'E6', 'G6'].forEach((p, i) => h(wt(4, 'CSS') + i * 0.1, `css chip ${i}`, 'tick'));
    h(PH[5].t0 - 0.2, 'iris swell', 'swell', { len: 0.45 });
    h(wt(5, 'Save') - 0.05, 'save card', 'impact', { gain: 0.6 });
    h(wt(5, 'this') - 0.03, 'THIS', 'thud', { gain: 0.5 });
    h(wt(5, 'one') - 0.03, '1 DEV TIP', 'thud', { gain: 0.5 });
    h(wt(5, 'a', 1) - 0.05, 'A DAY', 'thud', { gain: 0.5 });
    h(end, 'push to end card', 'whoosh', { len: 0.35 });
    h(end + 0.2, 'Dewey', 'bell', { pitch: 'A5' });
    [0, 1, 2, 3].forEach((i) => h(end + 0.8 + i * 0.12, `end chip ${i}`, 'blip', { pitch: ['A5', 'C6', 'E6', 'A6'][i] }));
    h(end + 1.4, 'follow button', 'pop', { pitch: 'A4' });
  },
  draw,
  post,
});
