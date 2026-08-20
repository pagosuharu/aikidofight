/* ============================================================
   合気道ファイト  ―  HTML5 belt-scroll action (mobile / iPhone)
   外部アセット不使用：描画は Canvas 図形、音は Web Audio 生成
   ============================================================ */
(function () {
'use strict';

/* ===================== 基本設定 ===================== */
const W = 960, H = 540;
const FLOOR_TOP = 312, FLOOR_BOT = 466;
const FONT  = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Meiryo",sans-serif';
const MINCHO= '"Hiragino Mincho ProN","Yu Mincho","MS Mincho",serif';

const cv = document.getElementById('game');
const g  = cv.getContext('2d');

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width  = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  cv.style.width  = Math.round(W * s) + 'px';
  cv.style.height = Math.round(H * s) + 'px';
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 350));
fit();

/* ===================== 汎用 ===================== */
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const rnd   = (a, b) => a + Math.random() * (b - a);
const irnd  = (n) => Math.floor(Math.random() * n);
const pick  = (a) => a[irnd(a.length)];
const mtof  = (n) => 440 * Math.pow(2, (n - 69) / 12);

/* ===================== サウンド（完全自前生成） ===================== */
const TRACKS = {
  title: { bpm:104, wave:'square',
    lead:[69,0,72,0,74,0,76,74, 72,0,69,0,67,0,0,0],
    bass:[45,0,45,0,40,0,40,0, 43,0,43,0,45,0,45,0],
    drum:['k',0,'h',0,'s',0,'h',0,'k',0,'h',0,'s',0,'h','h'] },
  st1: { bpm:146, wave:'square',
    lead:[69,71,72,74, 76,0,74,72, 71,0,69,67, 69,0,0,0],
    bass:[33,33,40,33, 31,31,38,31, 28,28,35,28, 33,33,40,40],
    drum:['k',0,'h','s','k',0,'h','s','k','k','h','s',0,'h','s','h'] },
  st2: { bpm:156, wave:'sawtooth',
    lead:[64,0,67,69, 70,69,67,64, 62,0,64,67, 64,0,0,0],
    bass:[28,28,28,35, 26,26,26,33, 31,31,31,38, 28,28,35,35],
    drum:['k','h','s','h','k','h','s','h','k','h','s','h','k','s','s','h'] },
  st3: { bpm:138, wave:'triangle',
    lead:[76,74,72,74, 71,0,69,71, 67,0,69,71, 72,0,0,0],
    bass:[36,0,36,43, 34,0,34,41, 31,0,31,38, 33,0,40,40],
    drum:['k',0,'h','s',0,'h','h','s','k',0,'h','s','k','h','s','h'] },
  st4: { bpm:120, wave:'square',
    lead:[62,0,65,0, 67,0,69,67, 65,0,62,0, 60,0,62,0],
    bass:[38,38,0,45, 36,36,0,43, 34,34,0,41, 38,38,45,45],
    drum:['k',0,0,'s','k',0,0,'s','k','k',0,'s',0,0,'s',0] },
  st5: { bpm:162, wave:'square',
    lead:[72,74,76,79, 77,76,74,72, 71,72,74,76, 74,0,0,0],
    bass:[40,40,47,40, 38,38,45,38, 36,36,43,36, 40,47,40,47],
    drum:['k','h','s','h','k','h','s','h','k','h','s','h','s','s','h','h'] },
  boss: { bpm:168, wave:'sawtooth',
    lead:[69,0,69,68, 69,0,72,71, 69,0,69,68, 69,71,72,74],
    bass:[33,33,33,32, 33,33,33,32, 33,33,33,32, 33,33,40,40],
    drum:['k','h','s','h','k','h','s','h','k','h','s','h','k','s','s','s'] },
  dark: { bpm:176, wave:'sawtooth',
    lead:[68,0,67,68, 63,0,68,67, 66,0,65,66, 61,0,0,0],
    arp :[56,0,0,59, 0,0,56,0, 0,54,0,0, 56,0,0,0],
    bass:[32,32,32,31, 32,32,32,31, 30,30,30,29, 32,32,32,32],
    drum:['k','h','s','h','k','k','s','h','k','h','s','h','s','s','s','s'] },
  ending:{ bpm:96, wave:'triangle',
    lead:[72,0,71,0, 69,0,67,69, 71,0,72,0, 74,0,0,0],
    bass:[45,0,52,0, 43,0,50,0, 41,0,48,0, 43,0,50,0],
    drum:['k',0,0,0,'s',0,0,0,'k',0,0,0,'s',0,0,0] },
  sad: { bpm:88, wave:'triangle',
    lead:[69,0,67,0, 65,0,64,0, 62,0,64,65, 64,0,0,0],
    bass:[41,0,41,0, 36,0,36,0, 38,0,38,0, 40,0,40,0],
    drum:[0,0,0,0,'s',0,0,0,0,0,0,0,'s',0,0,0] }
};

class Sound {
  constructor() { this.ctx = null; this.cur = null; this.step = 0; this.nextT = 0; this.timer = null; }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.30; this.master.connect(this.ctx.destination);
    this.bg = this.ctx.createGain();     this.bg.gain.value = 0.55;     this.bg.connect(this.master);
    this.se = this.ctx.createGain();     this.se.gain.value = 1.0;      this.se.connect(this.master);
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    // iOS アンロック用の無音
    const o = this.ctx.createOscillator(), gg = this.ctx.createGain();
    gg.gain.value = 0.0001; o.connect(gg); gg.connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + 0.05);
    if (!this.timer) this.timer = setInterval(() => this.sched(), 25);
    if (this.pending) { this.play(this.pending); this.pending = null; }
  }

  tone(f, dur, type, vol, dest, t0, slideTo) {
    if (!this.ctx) return;
    const c = this.ctx; t0 = t0 || c.currentTime;
    const o = c.createOscillator(), gn = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(Math.max(20, f), t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.002, vol), t0 + 0.008);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(dest || this.se);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  noise(dur, vol, f0, f1, t0, ftype) {
    if (!this.ctx) return;
    const c = this.ctx; t0 = t0 || c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = ftype || 'bandpass';
    bp.frequency.setValueAtTime(f0, t0);
    if (f1) bp.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    bp.Q.value = 1.0;
    const gn = c.createGain();
    gn.gain.setValueAtTime(Math.max(0.002, vol), t0);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(bp); bp.connect(gn); gn.connect(this.se);
    s.start(t0); s.stop(t0 + dur + 0.03);
  }

  /* --- 効果音 --- */
  atemi()  { this.tone(880, 0.06, 'square', 0.16, null, null, 1500); this.noise(0.05, 0.10, 2400, 5000); }
  hitS()   { this.noise(0.07, 0.16, 1400, 600); this.tone(300, 0.05, 'square', 0.10); }
  hitB()   { this.noise(0.14, 0.26, 900, 220); this.tone(150, 0.12, 'triangle', 0.22, null, null, 60); }
  grab()   { this.tone(420, 0.09, 'triangle', 0.14, null, null, 660); }
  thrown() { this.tone(520, 0.22, 'sine', 0.16, null, null, 120); this.noise(0.16, 0.10, 3000, 500); }
  slam()   { this.noise(0.30, 0.36, 700, 90, null, 'lowpass'); this.tone(110, 0.26, 'sine', 0.34, null, null, 42); }
  parry()  { this.tone(1500, 0.07, 'square', 0.16, null, null, 2400); this.noise(0.06, 0.10, 5000, 8000); }
  ui()     { this.tone(740, 0.05, 'square', 0.16); }
  ui2()    { this.tone(520, 0.10, 'square', 0.14, null, null, 900); }
  ko()     { this.tone(220, 0.5, 'sawtooth', 0.20, null, null, 55); this.noise(0.4, 0.16, 1200, 120); }
  dark()   { this.tone(70, 0.6, 'sawtooth', 0.22, null, null, 40); this.noise(0.5, 0.16, 300, 60, null, 'lowpass'); }
  heal()   { const t = this.ctx ? this.ctx.currentTime : 0;
             [72, 76, 79, 84].forEach((n, i) => this.tone(mtof(n), 0.12, 'square', 0.12, null, t + i * 0.05)); }

  /* --- BGM --- */
  play(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (this.curName === name) return;
    this.curName = name;
    this.cur = TRACKS[name] || null;
    this.step = 0;
    this.nextT = this.ctx.currentTime + 0.06;
  }
  stop() { this.cur = null; this.curName = null; }
  sched() {
    if (!this.ctx || !this.cur) return;
    const c = this.ctx, sd = 60 / this.cur.bpm / 4;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.02;
    while (this.nextT < c.currentTime + 0.18) {
      this.playStep(this.step, this.nextT, sd);
      this.step++; this.nextT += sd;
    }
  }
  playStep(i, t, sd) {
    const tr = this.cur;
    const ld = tr.lead[i % tr.lead.length];
    if (ld) this.tone(mtof(ld), sd * 1.8, tr.wave, 0.15, this.bg, t);
    const bs = tr.bass[i % tr.bass.length];
    if (bs) this.tone(mtof(bs), sd * 1.9, 'triangle', 0.26, this.bg, t);
    if (tr.arp) { const a = tr.arp[i % tr.arp.length]; if (a) this.tone(mtof(a), sd * 0.9, 'square', 0.07, this.bg, t); }
    const dr = tr.drum[i % tr.drum.length];
    if (dr === 'k') this.tone(130, 0.13, 'sine', 0.45, this.bg, t, 45);
    else if (dr === 's') this.dnoise(t, 0.15, 1500, 0.16);
    else if (dr === 'h') this.dnoise(t, 0.045, 6500, 0.055);
  }
  dnoise(t, dur, f, vol) {
    if (!this.ctx) return;
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = f;
    const gn = c.createGain();
    gn.gain.setValueAtTime(vol, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(hp); hp.connect(gn); gn.connect(this.bg);
    s.start(t); s.stop(t + dur + 0.03);
  }
}
const S = new Sound();

/* ===================== 入力（タッチ） ===================== */
const PAD_HOME = { x: 150, y: 400, r: 74 };
const BTN_ATEMI = { x: 862, y: 452, r: 54 };
const BTN_THROW = { x: 748, y: 366, r: 50 };

const THROWS = [
  { key:'kokyu',  name:'呼吸投げ', dmg:15, frames:34, hit:14, kb:11, up:7.0,  spin:0.22, rise:26, col:'#7fd1ff' },
  { key:'shiho',  name:'四方投げ', dmg:22, frames:48, hit:26, kb:5,  up:2.5,  spin:0.30, rise:74, col:'#ffd166', slam:true },
  { key:'kote',   name:'小手返し', dmg:19, frames:42, hit:20, kb:8,  up:5.0,  spin:0.26, rise:44, col:'#c4a7ff', counter:1.7 },
  { key:'kaiten', name:'回転投げ', dmg:14, frames:44, hit:22, kb:14, up:5.5,  spin:0.40, rise:34, col:'#8ef0a8', splash:12 }
];

const input = {
  ax:0, ay:0,
  padId:null, padCX:PAD_HOME.x, padCY:PAD_HOME.y, padX:PAD_HOME.x, padY:PAD_HOME.y, padOn:false,
  atemiId:null, atemiEdge:false,
  throwId:null, throwOpen:false, throwSel:0, throwPX:0, throwPY:0,
  tap:null
};

function toLocal(t) {
  const r = cv.getBoundingClientRect();
  return { x: (t.clientX - r.left) / r.width * W, y: (t.clientY - r.top) / r.height * H };
}
function d2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

function onStart(e) {
  e.preventDefault();
  S.init();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i], p = toLocal(t);
    input.tap = p;
    if (game.state !== 'play') continue;
    if (d2(p.x, p.y, BTN_ATEMI.x, BTN_ATEMI.y) < BTN_ATEMI.r + 22) {
      input.atemiId = t.identifier; input.atemiEdge = true; continue;
    }
    if (d2(p.x, p.y, BTN_THROW.x, BTN_THROW.y) < BTN_THROW.r + 20) {
      input.throwId = t.identifier; input.throwOpen = true; input.throwSel = 0;
      input.throwPX = p.x; input.throwPY = p.y; S.ui(); continue;
    }
    if (input.padId === null && p.x < W * 0.52) {
      input.padId = t.identifier; input.padOn = true;
      input.padCX = clamp(p.x, 96, W * 0.5); input.padCY = clamp(p.y, 150, H - 70);
      input.padX = input.padCX; input.padY = input.padCY;
    }
  }
}
function onMove(e) {
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i], p = toLocal(t);
    if (t.identifier === input.padId) {
      const dx = p.x - input.padCX, dy = p.y - input.padCY;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const k = Math.min(1, d / PAD_HOME.r);
      input.ax = (dx / d) * k; input.ay = (dy / d) * k;
      if (d < 12) { input.ax = 0; input.ay = 0; }
      input.padX = input.padCX + (dx / d) * Math.min(d, PAD_HOME.r);
      input.padY = input.padCY + (dy / d) * Math.min(d, PAD_HOME.r);
    } else if (t.identifier === input.throwId) {
      input.throwPX = p.x; input.throwPY = p.y;
      const dx = p.x - BTN_THROW.x, dy = p.y - BTN_THROW.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      let sel = 0;
      if (d > 34) {
        const a = Math.atan2(dy, dx);
        if (a < -Math.PI * 0.75 || a > Math.PI * 0.75) sel = 2;        // 左：小手返し
        else if (a < -Math.PI * 0.25) sel = 1;                          // 上：四方投げ
        else if (a < Math.PI * 0.25) sel = 3;                           // 右：回転投げ
        else sel = 0;                                                   // 下：呼吸投げ
      }
      if (sel !== input.throwSel) { input.throwSel = sel; S.ui(); }
    }
  }
}
function onEnd(e) {
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === input.padId) {
      input.padId = null; input.padOn = false; input.ax = 0; input.ay = 0;
    } else if (t.identifier === input.throwId) {
      input.throwId = null; input.throwOpen = false;
      if (game.state === 'play') tryThrow(input.throwSel);
    } else if (t.identifier === input.atemiId) {
      input.atemiId = null;
    }
  }
}
cv.addEventListener('touchstart', onStart, { passive:false });
cv.addEventListener('touchmove',  onMove,  { passive:false });
cv.addEventListener('touchend',   onEnd,   { passive:false });
cv.addEventListener('touchcancel',onEnd,   { passive:false });

/* マウス（PC確認用） */
let mouseDown = false;
cv.addEventListener('mousedown', (e) => {
  mouseDown = true;
  onStart({ preventDefault(){}, changedTouches:[{ identifier:'m', clientX:e.clientX, clientY:e.clientY }] });
});
cv.addEventListener('mousemove', (e) => {
  if (!mouseDown) return;
  onMove({ preventDefault(){}, changedTouches:[{ identifier:'m', clientX:e.clientX, clientY:e.clientY }] });
});
window.addEventListener('mouseup', (e) => {
  if (!mouseDown) return; mouseDown = false;
  onEnd({ preventDefault(){}, changedTouches:[{ identifier:'m', clientX:e.clientX, clientY:e.clientY }] });
});
/* キーボード（PC確認用・任意） */
const keys = {};
window.addEventListener('keydown', (e) => {
  S.init();
  if (!keys[e.key]) {
    if (e.key === 'z' || e.key === 'Z') input.atemiEdge = true;
    if (e.key === ' ') { input.tap = { x:W/2, y:H/2 }; }
    if (e.key === 'x' || e.key === 'X') tryThrow(0);
    if (e.key === 'c' || e.key === 'C') tryThrow(1);
    if (e.key === 'v' || e.key === 'V') tryThrow(2);
    if (e.key === 'b' || e.key === 'B') tryThrow(3);
  }
  keys[e.key] = true;
});
window.addEventListener('keyup', (e) => { keys[e.key] = false; });
function keyAxis() {
  let x = 0, y = 0;
  if (keys['ArrowLeft'])  x -= 1;
  if (keys['ArrowRight']) x += 1;
  if (keys['ArrowUp'])    y -= 1;
  if (keys['ArrowDown'])  y += 1;
  return { x, y };
}

/* ===================== キャラ配色 ===================== */
const COL = {
  haru:   { gi:'#f3efe4', gi2:'#d8d2c2', hakama:'#22305e', obi:'#101a34', skin:'#f2c69c', hair:'#171622', acc:'#7fd1ff' },
  thug:   { gi:'#6d4a33', gi2:'#523524', hakama:'#2f2a26', obi:'#1c1917', skin:'#dfa87a', hair:'#241c18', acc:'#c98a4b' },
  punk:   { gi:'#4d6b4a', gi2:'#3a5238', hakama:'#26302b', obi:'#151d18', skin:'#e6b489', hair:'#8a3f2a', acc:'#9bd06f' },
  heavy:  { gi:'#5a4763', hakama:'#2c2434', gi2:'#43344c', obi:'#181322', skin:'#d8a07c', hair:'#1a1420', acc:'#b48adf' },
  gang:   { gi:'#8c2f2a', gi2:'#6a211d', hakama:'#2b1a1a', obi:'#160d0d', skin:'#e0a170', hair:'#2a1410', acc:'#ff7043' },
  kire:   { gi:'#1e2b38', gi2:'#16212c', hakama:'#0e161e', obi:'#0a0f14', skin:'#e9c39c', hair:'#101820', acc:'#4dd0e1' },
  aya:    { gi:'#c2517c', gi2:'#9c3d61', hakama:'#3a1b2a', obi:'#22101a', skin:'#f6cfae', hair:'#2b1420', acc:'#ff8fb8' },
  gen:    { gi:'#e6e0d2', gi2:'#c8c1b0', hakama:'#3a3a3a', obi:'#1e1e1e', skin:'#e3bb92', hair:'#cfcfcf', acc:'#ffe0a3' },
  ren:    { gi:'#e9e4d6', gi2:'#cbc6b6', hakama:'#3c5f3a', obi:'#1c2a1b', skin:'#efc296', hair:'#20201c', acc:'#a5e06b' },
  shadow: { gi:'#231b22', gi2:'#160f16', hakama:'#120a12', obi:'#080408', skin:'#4a3040', hair:'#0a060a', acc:'#ff2d4a' }
};

/* ===================== 敵データ ===================== */
const ENEMY = {
  thug:  { hp:26, speed:1.55, dmg:6,  poise:55,  range:62, name:'チンピラ', col:COL.thug  },
  punk:  { hp:22, speed:2.15, dmg:5,  poise:44,  range:58, name:'ならず者', col:COL.punk  },
  heavy: { hp:46, speed:1.15, dmg:11, poise:100, range:70, name:'用心棒',   col:COL.heavy }
};

const BOSSES = {
  gang:   { name:'剛腕のゴウ',   sub:'パワー型',       hp:160, speed:1.25, dmg:13, poise:120, col:COL.gang,   type:'gang'   },
  kire:   { name:'暗殺者シキ',   sub:'スピード・遠距離',hp:160, speed:2.60, dmg:10, poise:80,  col:COL.kire,   type:'kire'   },
  aya:    { name:'アヤメ',       sub:'ラッシュ型',      hp:170, speed:2.20, dmg:6,  poise:95,  col:COL.aya,    type:'rush'   },
  gen:    { name:'玄斎',         sub:'カウンター型',    hp:190, speed:1.70, dmg:13, poise:130, col:COL.gen,    type:'counter'},
  ren:    { name:'レン',         sub:'同門・破壊力',    hp:200, speed:2.00, dmg:15, poise:125, col:COL.ren,    type:'mirror' },
  shadow: { name:'影のハル',     sub:'裏ボス',          hp:270, speed:2.45, dmg:18, poise:160, col:COL.shadow, type:'shadow' }
};

/* ===================== ステージ／物語 ===================== */
const STAGES = [
  { no:1, title:'第一幕', sub:'夜の街', bg:'city', bgm:'st1', world:2500,
    intro:[
      '世は乱れ、力なき者が踏みにじられる時代。',
      '合気道家・ハルは、道着一枚で夜の街へ降りた。',
      '「奪う者には、奪えぬ理を教える」'
    ],
    waves:[['thug','thug'],['thug','punk','thug']],
    boss:'gang',
    defeat:['ゴウ「ぐ……なんだ、その技はよぉ……」','ゴウ「力が……勝手に、抜けていく……!」'],
    choice:['ナイフを奪い、気絶させる','腕の骨を完全にへし折る'],
    after:['ハルはナイフを路地の闇へ放り、静かに背を向けた。','鈍い音が響いた。ゴウの腕は、二度と拳を握らない。'] },

  { no:2, title:'第二幕', sub:'埠頭の倉庫', bg:'port', bgm:'st2', world:2600,
    intro:[
      '街を仕切っていたのは、さらに大きな組織だった。',
      '埠頭の倉庫に潜むのは、影のように速い暗殺者。',
      '「刃は速い。だが、速さほど崩しやすいものはない」'
    ],
    waves:[['punk','punk'],['thug','punk','heavy']],
    boss:'kire',
    defeat:['シキ「馬鹿な……俺の速さが、読まれていた……」','足を滑らせ、シキは倉庫の縁にぶら下がった。'],
    choice:['腕を掴んで引き上げる','掴まっている手を踏みつける'],
    after:['ハルは黙って手を引き上げた。シキは何も言わなかった。','骨の軋む音。指が離れ、闇が暗殺者を飲み込んだ。'] },

  { no:3, title:'第三幕', sub:'雨の路地', bg:'alley', bgm:'st3', world:2600,
    intro:[
      '雨。組織の名簿に、忘れられない名前があった。',
      'かつて共に稽古し、共に生きた女——アヤメ。',
      '「なぜ、お前がそちら側にいる」'
    ],
    waves:[['punk','thug','punk'],['heavy','punk','punk']],
    boss:'aya',
    defeat:['アヤメ「どうして……あなたは変わらないの……」','短刀が雨だまりに落ち、波紋が広がった。'],
    choice:['峰打ちで静かに眠らせる','容赦なく止めの一撃を叩き込む'],
    after:['アヤメは眠るように倒れた。雨が、頬の傷を洗っていく。','雨音が、すべてを覆い隠した。ハルは振り返らなかった。'] },

  { no:4, title:'第四幕', sub:'荒れた道場', bg:'dojo', bgm:'st4', world:2500,
    intro:[
      '組織の中枢にあったのは、荒れ果てた我が道場。',
      '上座に座るのは、道を捨てた老師——玄斎。',
      '「師よ。その手は、何を掴むためのものでしたか」'
    ],
    waves:[['heavy','thug'],['heavy','heavy','punk']],
    boss:'gen',
    defeat:['玄斎「……見事だ、ハル。わしの負けよ」','玄斎「教えたものが、わしを超えたか……」'],
    choice:['「教えは忘れません」と一礼して去る','師の丹田を破壊し、武術を奪う'],
    after:['ハルは深く一礼し、道場を後にした。','玄斎の息が乱れる。もう、誰にも技は伝わらない。'] },

  { no:5, title:'第五幕', sub:'ビルの屋上', bg:'roof', bgm:'st5', world:2400,
    intro:[
      '屋上に立っていたのは、親友であり同門のレン。',
      '同じ技、同じ呼吸。だが、その拳はより重い。',
      'レン「止まれ、ハル。お前はもう、行き過ぎた」'
    ],
    waves:[['heavy','punk','punk'],['heavy','heavy','thug']],
    boss:'ren',
    defeat:['レン「……はは。やっぱりお前には、勝てないな」','レン「くっ、やれよ……」'],
    choice:['拳を収め、かつての友として手を差し伸べる','過去の絆を切り捨て、最後の引導を渡す'],
    after:['差し出された手を、レンはゆっくりと掴んだ。','夜風だけが、屋上に残った。'] },

  { no:6, title:'終幕', sub:'闇の間', bg:'void', bgm:'dark', world:2200,
    intro:[
      'すべてを壊した手が、震えていた。',
      '闇の底から立ち上がるのは——己の影。',
      '影「よく来た。お前が本当に望んだのは、これだろう?」'
    ],
    waves:[['heavy','heavy'],['heavy','heavy','punk']],
    boss:'shadow',
    defeat:['影「……ようやく、認めたな」','影はハルの内側へと、静かに沈んでいった。'],
    choice:null, after:null }
];

const CREDITS = [
  '合気道ファイト',
  '',
  '── S T A F F ──',
  '',
  '企画・シナリオ',  'ハル',
  '',
  'プログラム',      'ハル',
  '',
  'グラフィック',    'ハル',
  '',
  'サウンド',        'ハル',
  '',
  'テストプレイ',    'ハル',
  '',
  '── 全て作成者 ハル ──',
  '',
  '',
  '技は争うためでなく、',
  '争いを終わらせるためにある。',
  '',
  '',
  'THANK YOU FOR PLAYING'
];

const ENDINGS = {
  'true': { bgm:'ending', title:'ト ゥ ル ー エ ン ド', col:'#ffe9a8', text:[
    'ハルの技は、ひとりの命も奪わなかった。',
    '組織は崩れ、街には夜の静けさが戻った。',
    '傷を負った者たちは道場に集い、やがて畳を踏む音が鳴りはじめる。',
    '「合気は、相手を壊す術ではない。争いを終わらせる術だ」',
    'ハルの言葉は、次の世代の呼吸となって受け継がれていく。'
  ]},
  'normal': { bgm:'sad', title:'ノ ー マ ル エ ン ド', col:'#cfd8e6', text:[
    '組織は倒れた。だが、ハルの手には確かな重さが残った。',
    '守るために振るった技と、断ち切るために振るった技。',
    'その境目を、誰も裁いてはくれない。',
    '街は今日も回り、ハルは黙って道場の畳を拭き続ける。',
    '答えの出ない問いを、抱えたまま。'
  ]},
  'dark': { bgm:'dark', title:'ダ ー ク エ ン ド', col:'#ff5a6e', text:[
    '影を組み伏せ、ハルはそれを喰らった。',
    'もはや倒すべき悪はない。悪の座に、彼が着いたからだ。',
    '裏社会は新たな王を戴く。名を呼ぶことさえ恐れられる、無音の王を。',
    '合気——逆らわぬ者は生き、逆らう者は静かに崩される。',
    'その夜から、街は誰よりも従順になった。'
  ]}
};

/* ===================== ゲーム状態 ===================== */
const game = {
  state:'title', t:0, sub:0,
  stageIdx:0, choices:[], route:null,
  pages:[], page:0, chars:0, tapLock:0,
  choiceSel:-1, credY:0, endKey:'true', best:0
};

const stage = {
  def:null, world:2400, wave:0, phase:'walk',
  gateX:0, boss:null, camLock:-1, bossDeadT:0
};

let player = null;
let enemies = [], parts = [], pops = [], shots = [], items = [];
let cam = 0, hitstop = 0, shake = 0, slowAcc = 0, flashScreen = 0;

/* ===================== ファイター生成 ===================== */
function makeFighter(o) {
  const f = {
    x:0, y:400, z:0, vx:0, vy:0, vz:0, rot:0, rotSpd:0,
    face:1, hp:20, maxhp:20, poise:50, maxpoise:50, stagger:0,
    state:'idle', t:0, cool:0, inv:0, flash:0, mash:0,
    kind:'grunt', speed:1.5, dmg:6, range:62, col:COL.thug,
    atk:null, target:null, thr:null, thrMul:1, name:'', dark:false,
    guardCool:0, guardDur:0, holdMax:0, holdDmg:0, splashDmg:0, hitOnce:false, scale:1
  };
  Object.assign(f, o);
  f.maxhp = f.hp; f.maxpoise = f.poise;
  return f;
}

function makePlayer() {
  return makeFighter({
    kind:'player', name:'ハル', hp:140, poise:999, speed:2.5, x:120, y:400,
    col:COL.haru, range:70
  });
}

function spawnEnemy(type, x, y) {
  const d = ENEMY[type];
  return makeFighter({
    kind:'grunt', etype:type, name:d.name, hp:d.hp, speed:d.speed, dmg:d.dmg,
    poise:d.poise, range:d.range, col:d.col, x:x, y:y, face:(x > player.x ? -1 : 1)
  });
}

function spawnBoss(key, x, y) {
  const b = BOSSES[key];
  const f = makeFighter({
    kind:'boss', bkey:key, btype:b.type, name:b.name, hp:b.hp, speed:b.speed,
    dmg:b.dmg, poise:b.poise, range:78, col:b.col, x:x, y:y, face:-1,
    scale:(b.type === 'gang' ? 1.16 : (b.type === 'shadow' ? 1.06 : 1.0)),
    dark:(b.type === 'shadow')
  });
  return f;
}

/* ===================== エフェクト ===================== */
function pop(x, y, txt, col, size) {
  return { x, y, txt, col:col || '#fff', life:46, size:size || 22, vy:-1.5 };
}
function burst(x, y, z, n, col, spd, life) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), s = rnd(0.4, 1) * (spd || 4);
    parts.push({ x, y, z:z || 0, vx:Math.cos(a) * s, vy:Math.sin(a) * s * 0.4,
      vz:rnd(0.5, 3), life:life || 26, max:life || 26, col:col || '#fff', size:rnd(2, 5) });
  }
}
function ring(x, y, z, col) {
  parts.push({ ring:true, x, y, z:z || 0, r:6, life:22, max:22, col:col || '#fff' });
}

/* ===================== ダメージ処理 ===================== */
function damageEnemy(e, dmg, poiseDmg, src) {
  if (!e || e.state === 'ko') return;

  // 玄斎の当身受け流し
  if (e.btype === 'counter' && e.state === 'guard' && src === 'atemi') {
    S.parry();
    pops.push(pop(e.x, e.y - 130, '受け流し', '#8fd8ff', 20));
    ring(e.x, e.y, 60, '#bfe6ff');
    e.state = 'idle'; e.t = 0;
    startAttack(e, { frames:26, hits:[6], dmg:16, range:90, cool:56, push:5, name:'返し技' });
    return;
  }

  dmg = Math.round(dmg);
  e.hp -= dmg; e.flash = 8;
  if (poiseDmg > 0 && e.stagger <= 0) e.poise -= poiseDmg;
  pops.push(pop(e.x, e.y - 118 - e.z, String(dmg), dmg >= 14 ? '#ffd166' : '#ffffff', dmg >= 14 ? 28 : 21));
  burst(e.x, e.y - 60 - e.z, 0, dmg >= 14 ? 12 : 6, e.dark ? '#ff4d63' : '#ffe9b0', dmg >= 14 ? 5 : 3);
  hitstop = Math.max(hitstop, dmg >= 14 ? 8 : 3);
  shake = Math.max(shake, dmg >= 14 ? 9 : 3);

  if (e.hp <= 0) { koEnemy(e); return; }

  if (e.poise <= 0 && e.stagger <= 0 && e.state !== 'held' && e.state !== 'thrown') {
    e.stagger = 132; e.poise = e.maxpoise; e.state = 'stagger'; e.t = 0;
    pops.push(pop(e.x, e.y - 150, '崩し!', '#7fd1ff', 26));
    ring(e.x, e.y, 40, '#7fd1ff');
    S.ui2();
  } else if (src === 'atemi' && e.state !== 'held' && e.state !== 'thrown' && e.state !== 'stagger') {
    if (e.kind === 'grunt' || Math.random() < 0.35) { e.state = 'hurt'; e.t = 0; }
    e.x -= e.face * 4;
  }
}

function koEnemy(e) {
  e.hp = 0; e.state = 'ko'; e.t = 0; e.rotSpd = 0;
  e.vx = -e.face * 3.2; e.vz = 4.2;
  S.ko();
  burst(e.x, e.y - 60, 0, 16, e.dark ? '#ff2d4a' : '#ffd9a0', 5, 40);
  if (e.kind === 'boss') {
    stage.bossDeadT = 1;
    S.stop();
  } else if (Math.random() < 0.22) {
    items.push({ x:e.x, y:e.y, z:26, vz:2.4, life:900, got:false });
  }
}

function damagePlayer(dmg, src) {
  const p = player;
  if (p.inv > 0 || p.state === 'ko' || p.state === 'down') return;
  if (p.state === 'throw' && p.target) releaseTarget();
  dmg = Math.round(dmg);
  p.hp -= dmg; p.flash = 10; p.inv = 46;
  shake = Math.max(shake, 10); hitstop = Math.max(hitstop, 5);
  S.hitB();
  pops.push(pop(p.x, p.y - 130, '-' + dmg, '#ff7d8c', 22));
  burst(p.x, p.y - 70, 0, 8, '#ff9aa5', 4);
  if (p.hp <= 0) {
    p.hp = 0; p.state = 'ko'; p.t = 0; p.vz = 4; p.vx = -p.face * 3;
    S.stop(); S.ko();
  } else {
    p.state = 'hurt'; p.t = 0; p.vx = (src && src.x > p.x ? -1 : 1) * 3.4;
  }
}

function releaseTarget() {
  const t = player.target;
  if (t) { t.state = 'idle'; t.t = 0; t.z = 0; t.rot = 0; t.holder = null; }
  player.target = null; player.thr = null;
}

/* ===================== 攻撃 ===================== */
function startAttack(f, a) {
  f.state = 'attack'; f.t = 0; f.atk = a; f.hitOnce = false;
}

function inFront(a, b, range, dyr) {
  const dx = (b.x - a.x) * a.face;
  return dx > -18 && dx < range && Math.abs(b.y - a.y) < (dyr || 26) && Math.abs(b.z - a.z) < 60;
}

function hitPlayerCheck(f, a) {
  if (inFront(f, player, a.range || 70, a.dyr || 28)) damagePlayer(a.dmg, f);
  else { burst(f.x + f.face * 50, f.y - 60, 0, 4, '#9aa', 2); }
}

function tryGrabPlayer(f, a) {
  const p = player;
  if (p.inv <= 0 && p.state !== 'ko' && p.state !== 'down' && inFront(f, p, a.range || 66, 26)) {
    p.state = 'grabbed'; p.t = 0; p.mash = 0; p.grabber = f;
    f.state = 'hold'; f.t = 0; f.holdMax = a.holdMax || 84; f.holdDmg = a.holdDmg || 20;
    S.grab();
    pops.push(pop(p.x, p.y - 160, '連打で脱出!', '#ffd166', 20));
  } else {
    f.state = 'idle'; f.t = 0; f.cool = 40;
  }
}

function spawnShot(f, a) {
  shots.push({
    x:f.x + f.face * 40, y:f.y, z:60, vx:f.face * (a.spd || 8.5),
    dmg:a.dmg, rot:0, life:150, dark:f.dark, col:f.dark ? '#ff2d4a' : '#cfe9ff'
  });
  S.atemi();
}

/* --- プレイヤー：当身 --- */
function startAtemi(p) {
  p.state = 'atemi'; p.t = 0;
  p.combo = (p.comboT > 0 ? (p.combo + 1) % 3 : 0);
  p.comboT = 34;
  S.atemi();
}
function atemiHit(p) {
  let hit = false;
  for (const e of enemies) {
    if (e.state === 'ko' || e.state === 'thrown') continue;
    if (inFront(p, e, 74, 28)) {
      damageEnemy(e, p.combo === 2 ? 5 : 3, p.combo === 2 ? 54 : 34, 'atemi');
      burst(e.x, e.y - 66, 0, 5, '#fff2c8', 3, 18);
      S.hitS();
      hit = true;
      break;
    }
  }
  if (!hit) burst(p.x + p.face * 60, p.y - 66, 0, 3, '#8892a8', 2, 12);
}

/* --- プレイヤー：投げ --- */
function findThrowTarget(p) {
  let best = null, bd = 1e9;
  for (const e of enemies) {
    if (e.state === 'ko' || e.state === 'thrown' || e.state === 'held') continue;
    const dx = Math.abs(e.x - p.x), dy = Math.abs(e.y - p.y);
    if (dx < 92 && dy < 34) { const d = dx + dy; if (d < bd) { bd = d; best = e; } }
  }
  return best;
}
function throwable(t) {
  return t.stagger > 0 || t.state === 'stagger' || t.state === 'attack' ||
         t.state === 'hurt' || t.state === 'hold' || t.kind === 'grunt';
}

function tryThrow(sel) {
  const p = player;
  if (!p || game.state !== 'play') return;
  if (p.state !== 'idle' && p.state !== 'walk') return;
  const T = THROWS[clamp(sel, 0, 3)];
  const tgt = findThrowTarget(p);
  if (!tgt) {
    p.state = 'miss'; p.t = 0;
    pops.push(pop(p.x, p.y - 140, '空を掴んだ', '#9aa6bd', 18));
    S.grab();
    return;
  }
  p.face = (tgt.x >= p.x) ? 1 : -1;
  if (!throwable(tgt)) {
    p.state = 'miss'; p.t = 0;
    pops.push(pop(tgt.x, tgt.y - 140, '捌かれた', '#8fd8ff', 20));
    S.parry(); ring(tgt.x, tgt.y, 60, '#8fd8ff');
    if (tgt.kind === 'boss' && tgt.cool <= 0 && tgt.state !== 'attack') {
      startAttack(tgt, { frames:30, hits:[9], dmg:tgt.dmg * 0.8, range:84, cool:50 });
    }
    return;
  }
  let mul = 1;
  if (tgt.stagger > 0 || tgt.state === 'stagger') mul = 2.0;
  if (tgt.state === 'attack') mul = Math.max(mul, T.counter || 1.35);
  p.thrMul = mul;
  p.state = 'throw'; p.t = 0; p.thr = T; p.target = tgt; p.inv = T.frames + 8;
  tgt.state = 'held'; tgt.t = 0; tgt.holder = p; tgt.vx = 0; tgt.vz = 0;
  S.grab();
  pops.push(pop(p.x, p.y - 170, T.name, T.col, 22));
}

function executeThrowHit(p, T, tg) {
  const dmg = T.dmg * p.thrMul;
  tg.state = 'thrown'; tg.t = 0;
  tg.vx = p.face * T.kb; tg.vz = T.up; tg.rotSpd = T.spin * p.face;
  tg.splashDmg = T.splash ? T.splash : 0;
  tg.holder = null;
  if (T.slam) { tg.vz = 1.2; tg.vx = p.face * 4; tg.z = Math.max(tg.z, 40); }
  damageEnemy(tg, dmg, 0, 'throw');
  S.thrown();
  ring(p.x + p.face * 30, p.y, 40, T.col);
  burst(p.x + p.face * 34, p.y - 40, 30, 10, T.col, 4, 24);
  shake = Math.max(shake, 8);
  if (p.thrMul >= 2) pops.push(pop(p.x, p.y - 196, '極まった!', '#ffd166', 22));
}

function landThrown(f) {
  f.z = 0; f.vz = 0; f.state = 'down'; f.t = 0; f.rotSpd = 0;
  f.rot = Math.PI * 0.5 * (f.vx >= 0 ? 1 : -1);
  S.slam();
  shake = Math.max(shake, 13);
  burst(f.x, f.y, 0, 16, '#d9cdb4', 5, 30);
  ring(f.x, f.y, 0, '#ffffff');
  if (f.splashDmg > 0) {
    for (const e of enemies) {
      if (e === f || e.state === 'ko') continue;
      if (Math.abs(e.x - f.x) < 90 && Math.abs(e.y - f.y) < 40) {
        damageEnemy(e, f.splashDmg, 40, 'throw');
        e.state = 'down'; e.t = 0; e.rot = Math.PI * 0.5;
      }
    }
    f.splashDmg = 0;
  }
}

/* ===================== AI ===================== */
function approach(f, p, k) {
  const dx = p.x - f.x, dy = p.y - f.y;
  const stand = f.range - 18;
  const tx = p.x - (dx >= 0 ? 1 : -1) * stand;
  let vx = 0, vy = 0;
  if (Math.abs(tx - f.x) > 8) vx = Math.sign(tx - f.x) * f.speed * k;
  if (Math.abs(dy) > 5) vy = Math.sign(dy) * f.speed * 0.6 * k;
  f.x += vx; f.y += vy;
  f.state = (vx || vy) ? 'walk' : 'idle';
}
function retreat(f, p, k) {
  f.x -= Math.sign(p.x - f.x) * f.speed * k;
  f.y += (Math.random() < 0.5 ? -1 : 1) * f.speed * 0.3;
  f.state = 'walk';
}

function gruntAI(e) {
  const p = player;
  if (p.state === 'ko') { e.state = 'idle'; return; }
  const dx = p.x - e.x, dy = p.y - e.y;
  if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
  if (e.cool > 0) { if (Math.abs(dx) < e.range + 40 && Math.random() < 0.02) retreat(e, p, 0.7); else approach(e, p, 0.55); return; }
  if (Math.abs(dx) < e.range && Math.abs(dy) < 22) {
    startAttack(e, { frames:36, hits:[13], dmg:e.dmg, range:e.range + 10, cool:rnd(40, 80) | 0 });
    return;
  }
  approach(e, p, 1);
}

function bossAI(b) {
  const p = player;
  if (p.state === 'ko') { b.state = 'idle'; return; }
  const dx = p.x - b.x, dy = p.y - b.y, ad = Math.abs(dx), ady = Math.abs(dy);
  if (ad > 8) b.face = dx > 0 ? 1 : -1;
  if (b.guardCool > 0) b.guardCool--;
  if (b.cool > 0) { approach(b, p, 0.55); return; }
  const r = Math.random();

  switch (b.btype) {
    case 'gang': {
      if (ad > 210) { approach(b, p, 1); if (r < 0.02) startAttack(b, { frames:58, hits:[28], dmg:b.dmg + 2, range:104, cool:76, dash:true, dashStart:14, dashEnd:32, dashSpd:9, name:'突進' }); }
      else if (ad > 96 || ady > 26) { approach(b, p, 1); if (r < 0.03) startAttack(b, { frames:58, hits:[28], dmg:b.dmg + 2, range:104, cool:76, dash:true, dashStart:14, dashEnd:32, dashSpd:9 }); }
      else {
        if (r < 0.34) startAttack(b, { frames:34, hits:[13], grab:true, range:74, cool:66, holdMax:86, holdDmg:17 });
        else startAttack(b, { frames:46, hits:[19], dmg:b.dmg, range:88, cool:52 });
      }
      break;
    }
    case 'kire': {
      if (ad > 330) approach(b, p, 1);
      else if (ad > 150 || ady > 30) {
        if (r < 0.5) startAttack(b, { frames:34, hits:[13], proj:true, dmg:9, cool:44, spd:9 });
        else if (r < 0.8) { b.state = 'dash'; b.t = 0; b.dashDir = Math.sign(dx) || 1; }
        else approach(b, p, 1);
      } else {
        if (r < 0.55) startAttack(b, { frames:38, hits:[9, 21], dmg:8, range:74, cool:34 });
        else if (r < 0.8) { b.state = 'dash'; b.t = 0; b.dashDir = -(Math.sign(dx) || 1); }
        else startAttack(b, { frames:34, hits:[13], proj:true, dmg:9, cool:40, spd:10 });
      }
      break;
    }
    case 'rush': {
      if (ad > 130 || ady > 26) { approach(b, p, 1.1); if (r < 0.02) startAttack(b, { frames:52, hits:[24], dmg:10, range:96, cool:52, dash:true, dashStart:10, dashEnd:26, dashSpd:8 }); }
      else {
        if (r < 0.7) startAttack(b, { frames:60, hits:[10, 16, 22, 28, 38], dmg:5, range:70, cool:54, name:'乱撃' });
        else startAttack(b, { frames:34, hits:[12], dmg:9, range:76, cool:28 });
      }
      break;
    }
    case 'counter': {
      if (b.guardCool <= 0 && ad < 170 && r < 0.55) {
        b.state = 'guard'; b.t = 0; b.guardDur = 84; b.guardCool = 170;
        S.ui2();
        break;
      }
      if (ad > 110 || ady > 26) approach(b, p, 1);
      else {
        if (r < 0.50) startAttack(b, { frames:44, hits:[17], dmg:b.dmg, range:92, cool:50 });
        else if (r < 0.68) startAttack(b, { frames:34, hits:[13], grab:true, range:70, cool:64, holdMax:74, holdDmg:15 });
        else startAttack(b, { frames:30, hits:[10, 18], dmg:8, range:78, cool:40 });
      }
      break;
    }
    case 'mirror': {
      if (ad > 120 || ady > 24) approach(b, p, 1.05);
      else {
        if (r < 0.4) startAttack(b, { frames:24, hits:[7], dmg:7, range:70, cool:24 });
        else if (r < 0.72) startAttack(b, { frames:38, hits:[14], grab:true, range:74, cool:70, holdMax:68, holdDmg:19 });
        else startAttack(b, { frames:46, hits:[18], dmg:b.dmg, range:86, cool:44 });
      }
      break;
    }
    case 'shadow': {
      if (ad > 300) { if (r < 0.5) { b.state = 'dash'; b.t = 0; b.dashDir = Math.sign(dx) || 1; } else approach(b, p, 1.2); }
      else if (ad > 130 || ady > 26) {
        if (r < 0.3) startAttack(b, { frames:30, hits:[11], proj:true, dmg:12, cool:34, spd:10 });
        else if (r < 0.55) startAttack(b, { frames:50, hits:[24], dmg:18, range:104, cool:56, dash:true, dashStart:10, dashEnd:28, dashSpd:11 });
        else approach(b, p, 1.2);
      } else {
        if (r < 0.3) startAttack(b, { frames:22, hits:[6], dmg:9, range:74, cool:14 });
        else if (r < 0.62) startAttack(b, { frames:34, hits:[12], grab:true, range:78, cool:60, holdMax:60, holdDmg:21 });
        else startAttack(b, { frames:54, hits:[10, 18, 26, 34], dmg:7, range:78, cool:40 });
      }
      break;
    }
    default: approach(b, p, 1);
  }
}

/* ===================== 位置制限・カメラ ===================== */
function clampPos(f) {
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT);
  if (f.kind === 'player') {
    const lo = (stage.camLock >= 0) ? cam + 34 : 26;
    const hi = (stage.camLock >= 0) ? cam + W - 40 : stage.world - 26;
    f.x = clamp(f.x, lo, hi);
  } else {
    f.x = clamp(f.x, cam - 120, cam + W + 120);
  }
}
function updateCam() {
  if (stage.camLock >= 0) { cam = stage.camLock; return; }
  const want = clamp(player.x - W * 0.42, 0, Math.max(0, stage.world - W));
  cam += (want - cam) * 0.12;
}

/* ===================== ファイター更新 ===================== */
function runAttack(f) {
  const a = f.atk;
  if (!a) { f.state = 'idle'; f.t = 0; return; }
  if (a.dash && f.t >= a.dashStart && f.t < a.dashEnd) {
    f.x += f.face * a.dashSpd;
    if (f.t % 3 === 0) burst(f.x - f.face * 20, f.y - 40, 0, 2, f.dark ? '#8b1020' : '#6b7285', 1.4, 14);
  }
  if (a.hits && a.hits.indexOf(f.t) >= 0) {
    if (a.proj) spawnShot(f, a);
    else if (a.grab) tryGrabPlayer(f, a);
    else { hitPlayerCheck(f, a); S.atemi(); }
  }
  if (f.t >= a.frames) {
    if (f.state === 'attack') { f.state = 'idle'; f.t = 0; f.cool = a.cool || 40; f.atk = null; }
  }
}

function updateEnemy(e) {
  if (e.flash > 0) e.flash--;
  if (e.cool > 0) e.cool--;
  if (e.inv > 0) e.inv--;
  if (e.stagger > 0) {
    e.stagger--;
    if (e.stagger === 0 && e.state === 'stagger') { e.state = 'idle'; e.t = 0; }
  }
  e.t++;

  switch (e.state) {
    case 'held': break;

    case 'thrown':
      e.x += e.vx; e.z += e.vz; e.vz -= 0.55; e.vx *= 0.985; e.rot += e.rotSpd;
      if (e.t % 3 === 0) burst(e.x, e.y - e.z * 0.2, e.z, 1, '#cfd8e6', 1, 14);
      if (e.z <= 0 && e.vz < 0) landThrown(e);
      break;

    case 'down':
      if (e.t > 74) { e.state = 'idle'; e.t = 0; e.rot = 0; e.cool = 24; }
      break;

    case 'ko':
      e.x += e.vx; e.vx *= 0.9;
      e.z += e.vz; e.vz -= 0.5;
      if (e.z < 0) { e.z = 0; e.vz = 0; }
      e.rot += (Math.PI * 0.5 * (e.vx >= 0 ? 1 : -1) - e.rot) * 0.14;
      if (e.kind !== 'boss' && e.t > 150) e.gone = true;
      break;

    case 'hurt':
      e.x += e.vx || 0; e.vx *= 0.85;
      if (e.t > 18) { e.state = 'idle'; e.t = 0; }
      break;

    case 'stagger':
      e.x -= e.face * 0.25;
      break;

    case 'guard':
      if (e.t >= e.guardDur) { e.state = 'idle'; e.t = 0; e.cool = 20; }
      break;

    case 'dash':
      e.x += (e.dashDir || 1) * 7.5;
      if (e.t % 2 === 0) burst(e.x, e.y - 40, 0, 1, e.dark ? '#ff2d4a' : '#7fd1ff', 1, 16);
      if (e.t > 14) { e.state = 'idle'; e.t = 0; e.cool = 16; }
      break;

    case 'hold': {
      const p = player;
      p.x = e.x + e.face * 38; p.y = e.y;
      if (p.state !== 'grabbed') { e.state = 'idle'; e.t = 0; e.cool = 40; break; }
      if (p.mash >= 5) {
        pops.push(pop(p.x, p.y - 170, '脱出!', '#7fd1ff', 22));
        S.ui2(); burst(p.x, p.y - 70, 0, 10, '#7fd1ff', 4);
        p.state = 'hurt'; p.t = 0; p.inv = 40; p.vx = -e.face * 4;
        e.state = 'hurt'; e.t = 0; e.cool = 66;
        break;
      }
      if (e.t >= e.holdMax) {
        damagePlayer(e.holdDmg, e);
        p.state = 'thrown'; p.t = 0; p.vx = e.face * 9; p.vz = 6; p.z = 12; p.rotSpd = 0.18 * e.face;
        e.state = 'idle'; e.t = 0; e.cool = 72;
      }
      break;
    }

    case 'attack': runAttack(e); break;

    default:
      if (e.kind === 'boss') bossAI(e); else gruntAI(e);
  }
  clampPos(e);
}

function updatePlayer(p) {
  if (p.flash > 0) p.flash--;
  if (p.inv > 0) p.inv--;
  if (p.comboT > 0) p.comboT--;
  p.t++;

  switch (p.state) {
    case 'idle': case 'walk': {
      let ax = input.ax, ay = input.ay;
      const k = keyAxis();
      if (k.x || k.y) { ax = k.x; ay = k.y; }
      p.x += ax * p.speed * 1.25;
      p.y += ay * p.speed * 0.8;
      if (Math.abs(ax) > 0.18) p.face = ax > 0 ? 1 : -1;
      p.state = (Math.abs(ax) + Math.abs(ay) > 0.15) ? 'walk' : 'idle';
      if (input.atemiEdge) startAtemi(p);
      break;
    }
    case 'atemi':
      if (p.t === 6) atemiHit(p);
      if (p.t >= 22) { p.state = 'idle'; p.t = 0; }
      break;

    case 'throw': {
      const T = p.thr, tg = p.target;
      if (!T) { p.state = 'idle'; p.t = 0; break; }
      if (tg && p.t <= T.hit && tg.state === 'held') {
        const pr = clamp(p.t / T.hit, 0, 1);
        tg.x = p.x + p.face * (28 + Math.sin(pr * Math.PI) * 14);
        tg.y = p.y;
        tg.z = Math.sin(pr * Math.PI * 0.92) * T.rise;
        tg.rot = pr * Math.PI * (T.key === 'shiho' ? 1.15 : 0.75) * p.face;
        if (p.t % 4 === 0) burst(tg.x, tg.y - 30, tg.z, 1, T.col, 1.6, 16);
      }
      if (p.t === T.hit && tg && tg.state === 'held') executeThrowHit(p, T, tg);
      if (p.t >= T.frames) { p.state = 'idle'; p.t = 0; p.thr = null; p.target = null; }
      break;
    }

    case 'miss':
      if (p.t >= 22) { p.state = 'idle'; p.t = 0; }
      break;

    case 'hurt':
      p.x += p.vx; p.vx *= 0.86;
      if (p.t >= 20) { p.state = 'idle'; p.t = 0; }
      break;

    case 'grabbed':
      if (input.atemiEdge) { p.mash++; burst(p.x, p.y - 90, 0, 3, '#ffd166', 3, 14); S.atemi(); }
      if (!p.grabber || p.grabber.state !== 'hold') { p.state = 'idle'; p.t = 0; }
      break;

    case 'thrown':
      p.x += p.vx; p.z += p.vz; p.vz -= 0.55; p.vx *= 0.98; p.rot += p.rotSpd;
      if (p.z <= 0 && p.vz < 0) {
        p.z = 0; p.state = 'down'; p.t = 0;
        p.rot = Math.PI * 0.5 * (p.vx >= 0 ? 1 : -1);
        S.slam(); shake = Math.max(shake, 12);
        burst(p.x, p.y, 0, 12, '#d9cdb4', 4, 26);
      }
      break;

    case 'down':
      if (p.t > 52) { p.state = 'idle'; p.t = 0; p.rot = 0; p.inv = 44; }
      break;

    case 'ko':
      p.x += p.vx; p.vx *= 0.9;
      p.z += p.vz; p.vz -= 0.5;
      if (p.z < 0) { p.z = 0; p.vz = 0; }
      p.rot += (Math.PI * 0.5 * (p.vx >= 0 ? 1 : -1) - p.rot) * 0.12;
      if (p.t > 120) { game.state = 'gameover'; game.sub = 0; }
      break;
  }
  clampPos(p);
}

/* ===================== 群れの押し合い ===================== */
function separate() {
  const all = enemies.filter(e => e.state !== 'ko' && e.state !== 'thrown' && e.state !== 'held');
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) < 34 && Math.abs(dy) < 16) {
        const push = (34 - Math.abs(dx)) * 0.08 * (dx >= 0 ? 1 : -1);
        a.x -= push; b.x += push;
        a.y -= 0.4; b.y += 0.4;
      }
    }
  }
}

/* ===================== ステージ進行 ===================== */
function gateFor(i) { return Math.min(560 + i * 720, stage.world - 900); }

function startStage(idx) {
  game.stageIdx = idx;
  const def = STAGES[idx];
  stage.def = def; stage.world = def.world; stage.wave = 0;
  stage.phase = 'walk'; stage.gateX = gateFor(0);
  stage.boss = null; stage.camLock = -1; stage.bossDeadT = 0;
  enemies = []; parts = []; pops = []; shots = []; items = [];
  cam = 0;
  player.x = 130; player.y = 400; player.z = 0; player.rot = 0;
  player.hp = player.maxhp; player.state = 'idle'; player.t = 0;
  player.inv = 30; player.vx = 0; player.vz = 0; player.face = 1;
  hitstop = 0; shake = 0;
  S.play(def.bgm);
  game.state = 'play';
}

function aliveEnemies() { return enemies.filter(e => e.state !== 'ko').length; }

function startWave() {
  const list = stage.def.waves[stage.wave] || [];
  stage.camLock = cam;
  list.forEach((tp, i) => {
    const fromRight = (i % 2 === 0) || stage.wave === 0;
    const x = fromRight ? cam + W + 40 + i * 60 : cam - 40 - i * 60;
    enemies.push(spawnEnemy(tp, x, rnd(FLOOR_TOP + 14, FLOOR_BOT - 8)));
  });
  stage.phase = 'fight';
  S.ui2();
}

function startBoss() {
  stage.camLock = cam;
  const b = spawnBoss(stage.def.boss, cam + W - 130, 400);
  enemies.push(b); stage.boss = b;
  stage.phase = 'boss';
  S.play(stage.def.bgm === 'dark' ? 'dark' : 'boss');
  flashScreen = 16;
}

function updatePlay() {
  if (stage.bossDeadT > 0) {
    stage.bossDeadT++;
    if (stage.bossDeadT > 100) { startDefeatScene(); return; }
  }
  if (stage.phase === 'walk') {
    if (player.x >= stage.gateX) startWave();
  } else if (stage.phase === 'fight') {
    if (aliveEnemies() === 0) {
      stage.wave++;
      stage.camLock = -1;
      if (stage.wave < stage.def.waves.length) { stage.phase = 'walk'; stage.gateX = gateFor(stage.wave); }
      else { stage.phase = 'toboss'; stage.gateX = stage.world - 560; }
    }
  } else if (stage.phase === 'toboss') {
    if (player.x >= stage.gateX) startBoss();
  }
}

/* ===================== シーン遷移 ===================== */
function setPages(arr) { game.pages = arr.slice(); game.page = 0; game.chars = 0; game.tapLock = 12; }

function startDefeatScene() {
  game.state = 'defeat';
  enemies = enemies.filter(e => e.kind === 'boss');
  setPages(stage.def.defeat);
  S.play(game.stageIdx === 5 ? 'dark' : 'sad');
}

function afterChoiceAdvance() {
  const idx = game.stageIdx;
  if (idx === 4) {
    const c = game.choices;
    const allPeace = c.length === 5 && c.every(v => v === 0);
    const allCruel = c.length === 5 && c.every(v => v === 1);
    if (allPeace) { game.route = 'true'; startEnding('true'); }
    else if (allCruel) { game.route = 'dark'; startStory(5); }
    else { game.route = 'normal'; startEnding('normal'); }
  } else {
    startStory(idx + 1);
  }
}

function startStory(idx) {
  game.stageIdx = idx;
  game.state = 'story';
  setPages(STAGES[idx].intro);
  S.play(idx === 5 ? 'dark' : 'title');
}

function startEnding(key) {
  game.endKey = key;
  game.state = 'ending';
  setPages(ENDINGS[key].text);
  S.play(ENDINGS[key].bgm);
}

function backToTitle() {
  game.state = 'title'; game.t = 0;
  game.choices = []; game.route = null; game.stageIdx = 0;
  enemies = []; parts = []; pops = []; shots = []; items = [];
  S.play('title');
}

/* ===================== 描画ヘルパ ===================== */
function setFont(size, mincho, weight) {
  g.font = (weight ? weight + ' ' : '') + size + 'px ' + (mincho ? MINCHO : FONT);
}
function hsh(i) { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }

function wrapText(txt, maxW) {
  const out = [];
  let line = '';
  for (const ch of txt) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (g.measureText(line + ch).width > maxW) { out.push(line); line = ch; }
    else line += ch;
  }
  out.push(line);
  return out;
}

function roundRect(x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/* 和紙風パネル */
function washiPanel(x, y, w, h, alpha) {
  g.save();
  g.globalAlpha = alpha === undefined ? 0.94 : alpha;
  const gr = g.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, '#efe9dc'); gr.addColorStop(1, '#ded6c4');
  g.fillStyle = gr; roundRect(x, y, w, h, 6); g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = '#1b2a4a'; g.lineWidth = 2; roundRect(x, y, w, h, 6); g.stroke();
  g.strokeStyle = 'rgba(208,67,47,.7)'; g.lineWidth = 1; roundRect(x + 5, y + 5, w - 10, h - 10, 4); g.stroke();
  g.restore();
}

/* 円相（えんそう）：署名的モチーフ */
function enso(cx, cy, r, col, lw, t, alpha) {
  g.save();
  g.globalAlpha = alpha === undefined ? 1 : alpha;
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath();
  g.arc(cx, cy, r, -0.5 + Math.sin(t * 0.01) * 0.02, Math.PI * 2 - 1.05);
  g.stroke();
  g.restore();
}

/* ===================== 背景 ===================== */
function drawFloor(topCol, botCol, lineCol) {
  const gr = g.createLinearGradient(0, FLOOR_TOP - 20, 0, H);
  gr.addColorStop(0, topCol); gr.addColorStop(1, botCol);
  g.fillStyle = gr; g.fillRect(0, FLOOR_TOP - 20, W, H - FLOOR_TOP + 20);
  g.strokeStyle = lineCol; g.lineWidth = 1;
  g.globalAlpha = 0.35;
  for (let i = -2; i < 18; i++) {
    const x = ((i * 160) - (cam % 160));
    g.beginPath(); g.moveTo(x, FLOOR_TOP - 18); g.lineTo(x - 70, H); g.stroke();
  }
  g.globalAlpha = 1;
  g.strokeStyle = lineCol; g.globalAlpha = 0.5;
  g.beginPath(); g.moveTo(0, FLOOR_TOP - 18); g.lineTo(W, FLOOR_TOP - 18); g.stroke();
  g.globalAlpha = 1;
}

function layerBuildings(par, col, hmax, base, step, winCol) {
  const off = cam * par;
  const n = Math.ceil(W / step) + 3;
  const i0 = Math.floor(off / step) - 1;
  for (let i = i0; i < i0 + n; i++) {
    const x = i * step - off;
    const h = 60 + hsh(i * 1.7) * hmax;
    const w = step - 8 - hsh(i * 3.3) * 10;
    g.fillStyle = col;
    g.fillRect(x, base - h, w, h + 30);
    if (winCol) {
      g.fillStyle = winCol;
      for (let r = 0; r < Math.floor(h / 22); r++) {
        for (let c = 0; c < Math.floor(w / 20); c++) {
          if (hsh(i * 31 + r * 7 + c * 13) > 0.62) g.fillRect(x + 7 + c * 20, base - h + 10 + r * 22, 8, 10);
        }
      }
    }
  }
}

function bgCity() {
  const sky = g.createLinearGradient(0, 0, 0, FLOOR_TOP);
  sky.addColorStop(0, '#05070f'); sky.addColorStop(0.55, '#101a33'); sky.addColorStop(1, '#33284a');
  g.fillStyle = sky; g.fillRect(0, 0, W, FLOOR_TOP);
  g.save(); g.globalAlpha = 0.9; g.fillStyle = '#f4ead0';
  g.beginPath(); g.arc(W - 160, 78, 32, 0, 7); g.fill(); g.restore();
  layerBuildings(0.18, '#111834', 160, FLOOR_TOP - 34, 96, 'rgba(255,214,140,.5)');
  layerBuildings(0.42, '#0a0f1f', 120, FLOOR_TOP - 8, 118, 'rgba(180,220,255,.35)');
  // 提灯
  const off = cam * 0.42;
  for (let i = 0; i < 14; i++) {
    const x = i * 250 - (off % 250) - 60;
    g.fillStyle = '#d0432f'; g.globalAlpha = 0.9;
    g.beginPath(); g.ellipse(x, FLOOR_TOP - 96, 11, 15, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  drawFloor('#232430', '#0f1016', '#4a4d5e');
}

function bgPort() {
  const sky = g.createLinearGradient(0, 0, 0, FLOOR_TOP);
  sky.addColorStop(0, '#04101a'); sky.addColorStop(1, '#123246');
  g.fillStyle = sky; g.fillRect(0, 0, W, FLOOR_TOP);
  g.fillStyle = '#0c2433'; g.fillRect(0, FLOOR_TOP - 118, W, 118);
  // 海の反射
  g.strokeStyle = 'rgba(140,200,220,.25)'; g.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = FLOOR_TOP - 110 + i * 4;
    g.beginPath(); g.moveTo((i * 61 - cam * 0.1) % W, y); g.lineTo(((i * 61 - cam * 0.1) % W) + 40 + hsh(i) * 30, y); g.stroke();
  }
  // クレーン
  const off = cam * 0.3;
  g.strokeStyle = '#0b1b26'; g.lineWidth = 7;
  for (let i = 0; i < 8; i++) {
    const x = i * 420 - (off % 420) - 100;
    g.beginPath(); g.moveTo(x, FLOOR_TOP - 20); g.lineTo(x, 70); g.lineTo(x + 140, 96); g.stroke();
  }
  // コンテナ
  const cols = ['#8c3b2f', '#2f5d8c', '#2f8c5c', '#8c7a2f'];
  const o2 = cam * 0.55;
  for (let i = 0; i < 24; i++) {
    const x = i * 190 - (o2 % 190) - 120;
    const st = 1 + Math.floor(hsh(i * 5.3) * 3);
    for (let s = 0; s < st; s++) {
      g.fillStyle = cols[Math.floor(hsh(i * 7.7 + s) * cols.length)];
      g.fillRect(x, FLOOR_TOP - 24 - (s + 1) * 44, 168, 42);
      g.fillStyle = 'rgba(0,0,0,.25)';
      for (let k = 0; k < 8; k++) g.fillRect(x + 8 + k * 20, FLOOR_TOP - 22 - (s + 1) * 44, 3, 38);
    }
  }
  drawFloor('#2a2c31', '#131418', '#565a63');
}

function bgAlley() {
  g.fillStyle = '#0a0d14'; g.fillRect(0, 0, W, FLOOR_TOP);
  const off = cam * 0.5;
  for (let i = 0; i < 20; i++) {
    const x = i * 240 - (off % 240) - 120;
    g.fillStyle = i % 2 ? '#1a1a22' : '#22202a';
    g.fillRect(x, 0, 236, FLOOR_TOP - 10);
    g.fillStyle = 'rgba(255,255,255,.03)';
    for (let r = 0; r < 12; r++) g.fillRect(x, r * 26, 236, 2);
    // 窓
    g.fillStyle = hsh(i) > 0.6 ? 'rgba(255,200,120,.35)' : 'rgba(120,150,180,.12)';
    g.fillRect(x + 60, 60 + (i % 3) * 40, 46, 56);
  }
  drawFloor('#20222a', '#0b0c10', '#3f4450');
  // 水たまり
  g.save(); g.globalAlpha = 0.25; g.fillStyle = '#9fd8ff';
  for (let i = 0; i < 10; i++) {
    const x = (i * 330 - cam) % (W + 400) - 100;
    g.beginPath(); g.ellipse(x, FLOOR_TOP + 60 + (i % 3) * 46, 60, 12, 0, 0, 7); g.fill();
  }
  g.restore();
  // 雨
  g.strokeStyle = 'rgba(180,210,240,.35)'; g.lineWidth = 1.4;
  for (let i = 0; i < 90; i++) {
    const x = (hsh(i) * (W + 200) + game.t * 6) % (W + 200) - 100;
    const y = (hsh(i + 99) * H + game.t * 17) % H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 18); g.stroke();
  }
}

function bgDojo() {
  g.fillStyle = '#2a2119'; g.fillRect(0, 0, W, FLOOR_TOP);
  const off = cam * 0.42;
  for (let i = 0; i < 24; i++) {
    const x = i * 200 - (off % 200) - 100;
    // 障子
    g.fillStyle = '#d9cfb4'; g.fillRect(x + 16, 54, 160, 200);
    g.strokeStyle = '#4a3a28'; g.lineWidth = 4;
    g.strokeRect(x + 16, 54, 160, 200);
    g.lineWidth = 2;
    for (let c = 1; c < 4; c++) { g.beginPath(); g.moveTo(x + 16 + c * 40, 54); g.lineTo(x + 16 + c * 40, 254); g.stroke(); }
    for (let r = 1; r < 5; r++) { g.beginPath(); g.moveTo(x + 16, 54 + r * 40); g.lineTo(x + 176, 54 + r * 40); g.stroke(); }
    // 柱
    g.fillStyle = '#3b2c1e'; g.fillRect(x - 12, 30, 26, FLOOR_TOP - 40);
  }
  g.fillStyle = '#241a12'; g.fillRect(0, 0, W, 34);
  // 掛け軸
  const sx = 420 - cam * 0.42 % 800;
  g.fillStyle = '#efe6cf'; g.fillRect(sx, 60, 62, 168);
  g.fillStyle = '#1b1b1b'; setFont(34, true); g.textAlign = 'center';
  g.fillText('氣', sx + 31, 112); g.fillText('合', sx + 31, 158);
  // 畳
  const gr = g.createLinearGradient(0, FLOOR_TOP - 20, 0, H);
  gr.addColorStop(0, '#8a8352'); gr.addColorStop(1, '#4f4a2c');
  g.fillStyle = gr; g.fillRect(0, FLOOR_TOP - 20, W, H);
  g.strokeStyle = 'rgba(30,26,14,.5)'; g.lineWidth = 3;
  for (let i = -1; i < 8; i++) {
    const x = i * 220 - (cam % 220);
    g.strokeRect(x, FLOOR_TOP - 6, 216, 120);
    g.strokeRect(x - 40, FLOOR_TOP + 116, 216, 130);
  }
}

function bgRoof() {
  const sky = g.createLinearGradient(0, 0, 0, FLOOR_TOP);
  sky.addColorStop(0, '#131029'); sky.addColorStop(0.6, '#3d2247'); sky.addColorStop(1, '#8a3c46');
  g.fillStyle = sky; g.fillRect(0, 0, W, FLOOR_TOP);
  g.fillStyle = 'rgba(255,220,180,.9)';
  g.beginPath(); g.arc(200, 150, 46, 0, 7); g.fill();
  layerBuildings(0.12, '#241a33', 190, FLOOR_TOP - 20, 88, 'rgba(255,190,120,.35)');
  layerBuildings(0.3, '#160f21', 130, FLOOR_TOP + 4, 130, 'rgba(255,170,110,.3)');
  drawFloor('#3b3d46', '#1a1b21', '#5d6270');
  // 室外機・柵
  const off = cam * 0.9;
  for (let i = 0; i < 16; i++) {
    const x = i * 300 - (off % 300) - 100;
    g.fillStyle = '#4a4d58'; g.fillRect(x, FLOOR_TOP - 46, 84, 46);
    g.strokeStyle = '#31343d'; g.lineWidth = 3;
    g.beginPath(); g.arc(x + 42, FLOOR_TOP - 23, 15, 0, 7); g.stroke();
  }
  g.strokeStyle = '#20222a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, FLOOR_TOP - 60); g.lineTo(W, FLOOR_TOP - 60); g.stroke();
}

function bgVoid() {
  g.fillStyle = '#05030a'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, 250, 30, W / 2, 250, 520);
  gr.addColorStop(0, 'rgba(120,10,26,.55)'); gr.addColorStop(1, 'rgba(5,3,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 鳥居
  const x = 480 - (cam * 0.25) % 900;
  g.fillStyle = '#12060c';
  g.fillRect(x - 150, 90, 300, 16);
  g.fillRect(x - 130, 118, 260, 10);
  g.fillRect(x - 108, 100, 20, 210);
  g.fillRect(x + 88, 100, 20, 210);
  // 火の粉
  g.fillStyle = 'rgba(255,60,80,.7)';
  for (let i = 0; i < 40; i++) {
    const px = (hsh(i) * (W + 200) - cam * 0.5 + game.t * 0.4) % (W + 200) - 100;
    const py = (hsh(i + 33) * H - game.t * (0.5 + hsh(i) * 1.2)) % H;
    g.globalAlpha = 0.35 + hsh(i + 7) * 0.5;
    g.fillRect(px, (py + H) % H, 2.5, 2.5);
  }
  g.globalAlpha = 1;
  drawFloor('#1a0d14', '#070308', '#4a1524');
}

function drawBG() {
  const b = stage.def ? stage.def.bg : 'city';
  if (b === 'city') bgCity();
  else if (b === 'port') bgPort();
  else if (b === 'alley') bgAlley();
  else if (b === 'dojo') bgDojo();
  else if (b === 'roof') bgRoof();
  else bgVoid();
}

/* ===================== キャラ描画 ===================== */
function drawBody(f, c) {
  const t = f.t;
  let bob = 0, lean = 0;
  let fh = { x:18, y:-68 }, bh = { x:-16, y:-64 };
  let ff = { x:11, y:0 }, bf = { x:-13, y:0 };

  switch (f.state) {
    case 'idle': bob = Math.sin(t * 0.07) * 1.6; fh = { x:19, y:-66 + bob }; bh = { x:-17, y:-62 + bob }; break;
    case 'walk': { const s = Math.sin(t * 0.24); bob = Math.abs(s) * 2.4;
      ff = { x:13 * s + 7, y:0 }; bf = { x:-13 * s - 7, y:0 };
      fh = { x:17 + s * 7, y:-66 }; bh = { x:-17 + s * 7, y:-62 }; break; }
    case 'atemi': { const pr = clamp(t / 6, 0, 1) - clamp((t - 9) / 11, 0, 1);
      fh = { x:19 + pr * 46, y:-74 - (f.combo === 1 ? 8 : 0) }; bh = { x:-16, y:-58 };
      lean = pr * 0.08; ff = { x:15, y:0 }; bf = { x:-15, y:0 }; break; }
    case 'throw': { const T = f.thr || { hit:20 }; const pr = clamp(t / T.hit, 0, 1);
      const a = -0.5 + pr * 2.8;
      fh = { x:16 + Math.cos(a) * 44, y:-78 - Math.sin(a) * 26 };
      bh = { x:4 + Math.cos(a - 0.6) * 30, y:-68 - Math.sin(a - 0.6) * 18 };
      lean = Math.sin(pr * Math.PI) * 0.2; ff = { x:16, y:0 }; bf = { x:-14, y:0 }; break; }
    case 'miss': fh = { x:38, y:-72 }; bh = { x:8, y:-66 }; lean = 0.12; break;
    case 'hurt': lean = -0.2; fh = { x:4, y:-84 }; bh = { x:-24, y:-72 }; break;
    case 'stagger': { const s = Math.sin(t * 0.28); lean = -0.16 + s * 0.07;
      fh = { x:2 + s * 9, y:-88 }; bh = { x:-26 + s * 7, y:-76 };
      ff = { x:13, y:0 }; bf = { x:-17, y:0 }; break; }
    case 'guard': fh = { x:15, y:-84 }; bh = { x:5, y:-72 }; lean = 0.06; break;
    case 'attack': { const a = f.atk || { hits:[13] }; const h = a.hits[0];
      const pr = clamp(t / h, 0, 1) - clamp((t - h - 3) / 14, 0, 1);
      if (a.grab) { fh = { x:18 + pr * 42, y:-74 }; bh = { x:10 + pr * 32, y:-66 }; }
      else if (a.proj) { fh = { x:14 + pr * 40, y:-86 }; bh = { x:-10, y:-64 }; }
      else { fh = { x:18 + pr * 54, y:-72 }; bh = { x:-14, y:-60 }; }
      lean = pr * 0.12; ff = { x:16, y:0 }; bf = { x:-16, y:0 }; break; }
    case 'hold': fh = { x:36, y:-70 }; bh = { x:28, y:-62 }; break;
    case 'held': lean = 0.34; fh = { x:12, y:-92 }; bh = { x:-6, y:-84 }; break;
    case 'thrown': fh = { x:28, y:-84 }; bh = { x:-22, y:-52 }; ff = { x:22, y:-4 }; bf = { x:-18, y:-10 }; break;
    case 'grabbed': lean = -0.22; fh = { x:0, y:-92 }; bh = { x:-18, y:-84 }; break;
    case 'down': case 'ko': fh = { x:26, y:-38 }; bh = { x:-18, y:-30 }; ff = { x:20, y:0 }; bf = { x:-20, y:0 }; break;
    case 'dash': fh = { x:-8, y:-70 }; bh = { x:-26, y:-62 }; lean = 0.26; break;
  }

  g.save();
  g.translate(0, -bob);
  if (lean) { g.translate(0, -46); g.rotate(lean); g.translate(0, 46); }

  // 後ろ腕
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = c.gi2 || c.gi; g.lineWidth = 9;
  g.beginPath(); g.moveTo(-7, -84);
  g.quadraticCurveTo((-7 + bh.x) / 2 - 6, (-84 + bh.y) / 2 + 8, bh.x, bh.y); g.stroke();
  g.fillStyle = c.skin; g.beginPath(); g.arc(bh.x, bh.y, 5.4, 0, 7); g.fill();

  // 袴
  g.fillStyle = c.hakama;
  g.beginPath();
  g.moveTo(-18, -52); g.lineTo(18, -52);
  g.lineTo(ff.x + 12, ff.y - 1); g.lineTo(ff.x - 9, ff.y - 1);
  g.lineTo(0, -26);
  g.lineTo(bf.x + 9, bf.y - 1); g.lineTo(bf.x - 12, bf.y - 1);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, -52); g.lineTo(0, -26); g.stroke();
  // 足
  g.fillStyle = '#20222a';
  g.fillRect(ff.x - 10, ff.y - 5, 21, 5);
  g.fillRect(bf.x - 11, bf.y - 5, 21, 5);

  // 胴（道着）
  g.fillStyle = c.gi;
  g.beginPath();
  g.moveTo(-17, -52); g.lineTo(-20, -88); g.lineTo(20, -88); g.lineTo(17, -52);
  g.closePath(); g.fill();
  // 襟
  g.fillStyle = c.gi2 || c.gi;
  g.beginPath(); g.moveTo(-13, -88); g.lineTo(2, -58); g.lineTo(-4, -88); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(13, -88); g.lineTo(2, -58); g.lineTo(4, -88); g.closePath(); g.fill();
  // 帯
  g.fillStyle = c.obi; g.fillRect(-18, -58, 36, 8);
  g.fillStyle = c.acc; g.fillRect(-4, -58, 6, 8);

  // 頭
  g.fillStyle = c.skin;
  g.beginPath(); g.arc(2, -101, 13.5, 0, 7); g.fill();
  g.fillStyle = c.hair;
  g.beginPath(); g.arc(2, -103, 13.8, Math.PI * 0.98, Math.PI * 2.1); g.fill();
  g.fillRect(-11.5, -104, 8, 6);
  // 目
  g.fillStyle = f.dark ? c.acc : '#1a1a22';
  g.fillRect(7, -101, 4.6, 2.4);
  if (f.kind === 'player' || f.btype === 'mirror' || f.btype === 'shadow') {
    g.fillStyle = c.acc; g.fillRect(-11, -108, 25, 4); // 鉢巻
  }

  // 前腕
  g.strokeStyle = c.gi; g.lineWidth = 10;
  g.beginPath(); g.moveTo(8, -84);
  g.quadraticCurveTo((8 + fh.x) / 2 + 4, (-84 + fh.y) / 2 + 8, fh.x, fh.y); g.stroke();
  g.fillStyle = c.skin; g.beginPath(); g.arc(fh.x, fh.y, 5.8, 0, 7); g.fill();

  g.restore();
}

function drawFighter(f) {
  const sx = f.x - cam, sy = f.y;
  // 影
  g.save();
  g.globalAlpha = 0.32 * clamp(1 - f.z / 240, 0.2, 1);
  g.fillStyle = '#000';
  g.beginPath(); g.ellipse(sx, sy, 25 * f.scale, 8.5 * f.scale, 0, 0, 7); g.fill();
  g.restore();

  // 裏ボスの禍々しいオーラ
  if (f.dark && f.state !== 'ko') {
    g.save();
    const gr = g.createRadialGradient(sx, sy - 60, 6, sx, sy - 60, 78);
    gr.addColorStop(0, 'rgba(255,20,50,.30)'); gr.addColorStop(1, 'rgba(255,20,50,0)');
    g.fillStyle = gr; g.fillRect(sx - 90, sy - 160, 180, 190);
    g.restore();
    if (game.t % 5 === 0) burst(f.x + rnd(-16, 16), f.y - rnd(0, 20), rnd(0, 70), 1, '#ff2d4a', 0.7, 22);
  }

  g.save();
  g.translate(sx, sy - f.z);
  g.scale(f.scale, f.scale);
  if (f.rot) g.rotate(f.rot);
  g.scale(f.face, 1);
  drawBody(f, f.col);
  if (f.flash > 0) {
    g.globalAlpha = 0.55 * (f.flash / 10);
    g.fillStyle = f.dark ? '#ff5a6e' : '#ffffff';
    roundRect(-22, -116, 46, 118, 12); g.fill();
    g.globalAlpha = 1;
  }
  g.restore();

  // 崩し表示
  if (f.stagger > 0 && f.state !== 'ko') {
    g.save();
    g.translate(sx, sy - f.z - 132);
    for (let i = 0; i < 3; i++) {
      const a = game.t * 0.08 + i * 2.09;
      g.fillStyle = '#7fd1ff';
      g.beginPath(); g.arc(Math.cos(a) * 18, Math.sin(a) * 7 - 6, 3.2, 0, 7); g.fill();
    }
    setFont(13, false, 'bold'); g.textAlign = 'center';
    g.fillStyle = '#7fd1ff'; g.fillText('投げ好機', 0, -14);
    g.restore();
  }
  // 玄斎の受け構え
  if (f.state === 'guard') {
    g.save(); g.globalAlpha = 0.6;
    enso(sx, sy - 66, 40, '#bfe6ff', 3, game.t);
    g.restore();
  }
}

/* ===================== エフェクト描画 ===================== */
function drawEffects() {
  for (const p of parts) {
    const a = p.life / p.max;
    g.globalAlpha = clamp(a, 0, 1);
    if (p.ring) {
      g.strokeStyle = p.col; g.lineWidth = 3;
      g.beginPath(); g.ellipse(p.x - cam, p.y - p.z, p.r * 3, p.r, 0, 0, 7); g.stroke();
    } else {
      g.fillStyle = p.col;
      g.fillRect(p.x - cam - p.size / 2, p.y - p.z - p.size / 2, p.size, p.size);
    }
  }
  g.globalAlpha = 1;
  g.textAlign = 'center';
  for (const p of pops) {
    g.globalAlpha = clamp(p.life / 24, 0, 1);
    setFont(p.size, false, 'bold');
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.7)';
    g.strokeText(p.txt, p.x - cam, p.y);
    g.fillStyle = p.col; g.fillText(p.txt, p.x - cam, p.y);
  }
  g.globalAlpha = 1;
}

function drawShots() {
  for (const s of shots) {
    g.save();
    g.translate(s.x - cam, s.y - s.z);
    g.rotate(s.rot);
    g.fillStyle = s.col;
    g.fillRect(-13, -2.5, 26, 5);
    g.fillStyle = s.dark ? '#7a0a18' : '#8fa4bd';
    g.fillRect(-16, -3.5, 7, 7);
    g.restore();
    if (s.dark) { g.globalAlpha = 0.5; g.fillStyle = '#ff2d4a'; g.fillRect(s.x - cam - 18, s.y - s.z - 2, 20, 4); g.globalAlpha = 1; }
  }
}

function drawItems() {
  for (const it of items) {
    const sx = it.x - cam, sy = it.y - it.z;
    g.save();
    g.globalAlpha = 0.3; g.fillStyle = '#000';
    g.beginPath(); g.ellipse(sx, it.y, 14, 5, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
    g.fillStyle = '#f4efe0';
    g.beginPath(); g.moveTo(sx, sy - 16); g.lineTo(sx + 14, sy + 6); g.lineTo(sx - 14, sy + 6); g.closePath(); g.fill();
    g.fillStyle = '#2b2b2b'; g.fillRect(sx - 6, sy - 3, 12, 8);
    g.restore();
  }
}

/* ===================== HUD・操作UI ===================== */
function bar(x, y, w, h, ratio, fill, back, border) {
  g.fillStyle = back || 'rgba(8,10,18,.75)';
  roundRect(x - 2, y - 2, w + 4, h + 4, 3); g.fill();
  g.fillStyle = fill;
  roundRect(x, y, Math.max(0, w * clamp(ratio, 0, 1)), h, 2); g.fill();
  g.strokeStyle = border || 'rgba(239,233,220,.75)'; g.lineWidth = 1.5;
  roundRect(x - 2, y - 2, w + 4, h + 4, 3); g.stroke();
}

function drawHUD() {
  // プレイヤー
  g.textAlign = 'left';
  setFont(15, true, 'bold'); g.fillStyle = '#efe9dc';
  g.fillText('ハル', 26, 34);
  bar(26, 42, 268, 15, player.hp / player.maxhp, '#3fa9d8');
  setFont(11, false); g.fillStyle = 'rgba(239,233,220,.8)';
  g.fillText(Math.ceil(player.hp) + ' / ' + player.maxhp, 300, 55);

  // ステージ名
  if (stage.def) {
    g.textAlign = 'center';
    setFont(15, true); g.fillStyle = 'rgba(239,233,220,.85)';
    g.fillText(stage.def.title + '　' + stage.def.sub, W / 2, 32);
  }

  // ボス
  const b = stage.boss;
  if (b && b.state !== 'ko') {
    g.textAlign = 'center';
    setFont(16, true, 'bold'); g.fillStyle = b.dark ? '#ff5a6e' : '#efe9dc';
    g.fillText(b.name, W / 2, 62);
    bar(W / 2 - 210, 70, 420, 13, b.hp / b.maxhp, b.dark ? '#d01430' : '#d0432f');
  }

  // 進行の矢印
  if (stage.phase === 'walk' || stage.phase === 'toboss') {
    const a = 0.5 + Math.sin(game.t * 0.12) * 0.4;
    g.save(); g.globalAlpha = a;
    g.fillStyle = '#efe9dc'; setFont(30, false, 'bold'); g.textAlign = 'center';
    g.fillText('→', W - 70, 120);
    setFont(12, true); g.fillText('進め', W - 70, 142);
    g.restore();
  }

  // 掴まれ中
  if (player.state === 'grabbed') {
    g.textAlign = 'center';
    setFont(22, true, 'bold'); g.fillStyle = '#ffd166';
    g.fillText('当身連打で脱出！', W / 2, 150);
    bar(W / 2 - 90, 160, 180, 12, player.mash / 5, '#ffd166');
  }
}

function drawControls() {
  // 十字（円相スティック）
  const cx = input.padOn ? input.padCX : PAD_HOME.x;
  const cy = input.padOn ? input.padCY : PAD_HOME.y;
  g.save();
  g.globalAlpha = input.padOn ? 0.55 : 0.3;
  enso(cx, cy, PAD_HOME.r, '#efe9dc', 4, game.t);
  g.globalAlpha = input.padOn ? 0.85 : 0.4;
  g.fillStyle = '#efe9dc';
  const kx = input.padOn ? input.padX : cx, ky = input.padOn ? input.padY : cy;
  g.beginPath(); g.arc(kx, ky, 26, 0, 7); g.fill();
  g.restore();

  // 当身
  g.save();
  const pressed = input.atemiId !== null;
  g.globalAlpha = pressed ? 1 : 0.82;
  g.fillStyle = pressed ? '#e35b45' : 'rgba(208,67,47,.85)';
  g.beginPath(); g.arc(BTN_ATEMI.x, BTN_ATEMI.y, BTN_ATEMI.r, 0, 7); g.fill();
  g.strokeStyle = '#efe9dc'; g.lineWidth = 2.5; g.stroke();
  setFont(21, true, 'bold'); g.fillStyle = '#fff'; g.textAlign = 'center';
  g.fillText('当身', BTN_ATEMI.x, BTN_ATEMI.y + 8);
  g.restore();

  // 投げ
  const ready = !!findThrowTarget(player);
  g.save();
  g.globalAlpha = input.throwOpen ? 1 : 0.82;
  g.fillStyle = input.throwOpen ? '#2c4a86' : (ready ? 'rgba(43,70,128,.9)' : 'rgba(28,34,54,.8)');
  g.beginPath(); g.arc(BTN_THROW.x, BTN_THROW.y, BTN_THROW.r, 0, 7); g.fill();
  g.strokeStyle = ready ? '#7fd1ff' : 'rgba(239,233,220,.6)'; g.lineWidth = ready ? 3.5 : 2;
  g.stroke();
  setFont(24, true, 'bold'); g.fillStyle = '#fff'; g.textAlign = 'center';
  g.fillText('投', BTN_THROW.x, BTN_THROW.y + 9);
  setFont(10, false); g.fillStyle = 'rgba(239,233,220,.85)';
  g.fillText('長押しで技選択', BTN_THROW.x, BTN_THROW.y + 30);
  g.restore();
}

function drawThrowMenu() {
  if (!input.throwOpen) return;
  g.save();
  g.fillStyle = 'rgba(6,8,16,.45)'; g.fillRect(0, 0, W, H);
  const cx = BTN_THROW.x, cy = BTN_THROW.y, R = 104;
  const pos = [{ x:0, y:R }, { x:0, y:-R }, { x:-R, y:0 }, { x:R, y:0 }];
  enso(cx, cy, R, 'rgba(239,233,220,.45)', 2, game.t);
  g.strokeStyle = 'rgba(239,233,220,.5)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(input.throwPX, input.throwPY); g.stroke();
  g.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) {
    const T = THROWS[i], p = pos[i], sel = (input.throwSel === i);
    g.beginPath(); g.arc(cx + p.x, cy + p.y, sel ? 41 : 33, 0, 7);
    g.fillStyle = sel ? T.col : 'rgba(16,22,40,.9)'; g.fill();
    g.strokeStyle = sel ? '#ffffff' : 'rgba(239,233,220,.55)'; g.lineWidth = 2; g.stroke();
    setFont(sel ? 16 : 14, true, 'bold'); g.textAlign = 'center';
    g.fillStyle = sel ? '#101828' : '#efe9dc';
    g.fillText(T.name.slice(0, 2), cx + p.x, cy + p.y - 10);
    g.fillText(T.name.slice(2), cx + p.x, cy + p.y + 10);
  }
  g.textBaseline = 'alphabetic';
  g.restore();
}

/* ===================== シーン描画 ===================== */
function drawScene() {
  drawBG();
  const all = enemies.slice();
  all.push(player);
  all.sort((a, b) => a.y - b.y);
  for (const f of all) drawFighter(f);
  drawItems();
  drawShots();
  drawEffects();
}

/* ===================== テキスト画面 ===================== */
function drawTextPanel(txt, x, y, w, h, size, mincho, reveal) {
  washiPanel(x, y, w, h);
  setFont(size, mincho);
  g.textAlign = 'left'; g.fillStyle = '#1b2a4a';
  const lines = wrapText(txt, w - 56);
  let n = reveal === undefined ? 1e9 : Math.floor(reveal);
  let yy = y + 44;
  for (const ln of lines) {
    if (n <= 0) break;
    g.fillText(ln.slice(0, n), x + 28, yy);
    n -= ln.length; yy += size * 1.65;
  }
  return lines.length;
}

function tapHint(txt) {
  const a = 0.35 + Math.sin(game.t * 0.1) * 0.3;
  g.save(); g.globalAlpha = a;
  g.textAlign = 'right'; setFont(14, false); g.fillStyle = '#efe9dc';
  g.fillText(txt || '▼ タップで進む', W - 40, H - 26);
  g.restore();
}

function drawStoryScreen() {
  const def = STAGES[game.stageIdx];
  g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H);
  // 幕
  g.save();
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, def.bg === 'void' ? '#1a0209' : '#101a33');
  gr.addColorStop(1, '#05070f');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.25;
  enso(W - 190, 160, 108, def.bg === 'void' ? '#ff2d4a' : '#efe9dc', 8, game.t);
  g.restore();

  g.textAlign = 'left';
  setFont(40, true, 'bold'); g.fillStyle = '#efe9dc';
  g.fillText(def.title, 70, 132);
  setFont(20, true); g.fillStyle = def.bg === 'void' ? '#ff8090' : '#d0432f';
  g.fillText('— ' + def.sub + ' —', 74, 168);

  drawTextPanel(game.pages[game.page] || '', 66, 210, W - 132, 190, 22, true, game.chars);
  g.textAlign = 'left'; setFont(12, false); g.fillStyle = 'rgba(239,233,220,.6)';
  g.fillText((game.page + 1) + ' / ' + game.pages.length, 70, H - 26);
  tapHint();
}

function drawDefeatScreen() {
  drawScene();
  g.fillStyle = 'rgba(5,7,15,.55)'; g.fillRect(0, 0, W, H);
  drawTextPanel(game.pages[game.page] || '', 90, 330, W - 180, 130, 21, true, game.chars);
  tapHint();
}

function drawChoiceScreen() {
  drawScene();
  g.fillStyle = 'rgba(5,7,15,.68)'; g.fillRect(0, 0, W, H);
  const def = STAGES[game.stageIdx];
  const delay = (game.stageIdx === 4) ? 160 : 20;
  g.textAlign = 'center';
  if (game.sub < delay) {
    // 5面は数秒の「間」
    const a = clamp((game.sub - 20) / 40, 0, 1);
    g.globalAlpha = a * 0.9;
    setFont(26, true); g.fillStyle = '#efe9dc';
    g.fillText('……', W / 2, H / 2);
    g.globalAlpha = 1;
    return;
  }
  const ap = clamp((game.sub - delay) / 24, 0, 1);
  g.save(); g.globalAlpha = ap;
  setFont(24, true, 'bold'); g.fillStyle = '#efe9dc';
  g.fillText('どうする', W / 2, 132);
  const R = choiceRects();
  for (let i = 0; i < 2; i++) {
    const r = R[i], sel = (game.choiceSel === i);
    g.fillStyle = sel ? (i === 0 ? '#2c4a86' : '#8c2b22') : 'rgba(12,16,28,.9)';
    roundRect(r.x, r.y, r.w, r.h, 8); g.fill();
    g.strokeStyle = i === 0 ? '#7fd1ff' : '#ff6a5a'; g.lineWidth = 2.5;
    roundRect(r.x, r.y, r.w, r.h, 8); g.stroke();
    // 印
    g.fillStyle = i === 0 ? '#7fd1ff' : '#ff6a5a';
    g.beginPath(); g.arc(r.x + 42, r.y + r.h / 2, 24, 0, 7); g.fill();
    setFont(24, true, 'bold'); g.fillStyle = '#0b0d14';
    g.fillText(i === 0 ? '和' : '断', r.x + 42, r.y + r.h / 2 + 9);
    // 本文
    setFont(19, true); g.fillStyle = '#efe9dc'; g.textAlign = 'left';
    const lines = wrapText(def.choice[i], r.w - 100);
    lines.forEach((ln, k) => g.fillText(ln, r.x + 78, r.y + 42 + k * 28));
    g.textAlign = 'center';
  }
  g.restore();
}

function choiceRects() {
  return [
    { x:64, y:190, w:W - 128, h:92 },
    { x:64, y:308, w:W - 128, h:92 }
  ];
}

function drawAfterScreen() {
  drawScene();
  g.fillStyle = 'rgba(5,7,15,.72)'; g.fillRect(0, 0, W, H);
  drawTextPanel(game.pages[game.page] || '', 100, 210, W - 200, 130, 22, true, game.chars);
  tapHint();
}

function drawEndingScreen() {
  const E = ENDINGS[game.endKey];
  g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, 240, 40, W / 2, 240, 560);
  gr.addColorStop(0, game.endKey === 'dark' ? 'rgba(120,10,26,.5)' : 'rgba(40,60,110,.5)');
  gr.addColorStop(1, 'rgba(5,7,15,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.22;
  enso(W / 2, 250, 190, E.col, 10, game.t);
  g.restore();
  g.textAlign = 'center';
  setFont(30, true, 'bold'); g.fillStyle = E.col;
  g.fillText(E.title, W / 2, 96);
  drawTextPanel(game.pages[game.page] || '', 90, 300, W - 180, 150, 21, true, game.chars);
  tapHint();
}

function drawCredits() {
  g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.18;
  enso(W / 2, 250, 210, '#ffe9a8', 10, game.t);
  g.restore();
  g.textAlign = 'center';
  let y = game.credY;
  for (const line of CREDITS) {
    if (y > -40 && y < H + 40) {
      const big = (line.indexOf('合気道ファイト') === 0);
      const head = (line.indexOf('──') === 0);
      setFont(big ? 40 : (head ? 22 : 20), true, big || head ? 'bold' : '');
      g.fillStyle = big ? '#ffe9a8' : (head ? '#d0432f' : '#efe9dc');
      g.fillText(line, W / 2, y);
    }
    y += 46;
  }
  g.save(); g.globalAlpha = 0.5;
  setFont(12, false); g.fillStyle = '#efe9dc';
  g.fillText('タップで早送り', W / 2, H - 20);
  g.restore();
}

function drawEndCard() {
  const E = ENDINGS[game.endKey];
  g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.25;
  enso(W / 2, H / 2 - 20, 170, E.col, 9, game.t);
  g.restore();
  g.textAlign = 'center';
  setFont(46, true, 'bold'); g.fillStyle = E.col;
  g.fillText(E.title, W / 2, H / 2 - 6);
  setFont(18, true); g.fillStyle = '#efe9dc';
  g.fillText('合気道ファイト  完', W / 2, H / 2 + 46);
  tapHint('▼ タップでタイトルへ');
}

function drawTitle() {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#070b18'); gr.addColorStop(0.6, '#141d38'); gr.addColorStop(1, '#2a1c2a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.9;
  enso(W / 2, 232, 150, '#d0432f', 12, game.t, 0.85);
  g.restore();

  g.textAlign = 'center';
  setFont(62, true, 'bold');
  g.fillStyle = '#efe9dc';
  g.fillText('合気道ファイト', W / 2, 250);
  setFont(16, true); g.fillStyle = 'rgba(239,233,220,.75)';
  g.fillText('— AIKIDO  FIGHT —', W / 2, 288);

  const a = 0.4 + Math.sin(game.t * 0.08) * 0.35;
  g.save(); g.globalAlpha = a;
  setFont(20, false, 'bold'); g.fillStyle = '#ffd166';
  g.fillText('画面をタップして開始', W / 2, 372);
  g.restore();

  setFont(13, false); g.fillStyle = 'rgba(239,233,220,.6)';
  g.fillText('左：移動　／　右下「当身」：打撃　／　「投」を押し込み方向へスライド：四種の投げ技', W / 2, H - 54);
  g.fillText('当身で相手の姿勢を崩し、崩れたところへ投げを極めろ。', W / 2, H - 30);
}

function drawGameOver() {
  drawScene();
  g.fillStyle = 'rgba(5,7,15,.78)'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  setFont(48, true, 'bold'); g.fillStyle = '#d0432f';
  g.fillText('気 を 失 っ た', W / 2, 190);
  setFont(16, true); g.fillStyle = '#efe9dc';
  g.fillText((stage.def ? stage.def.title + '　' + stage.def.sub : ''), W / 2, 226);
  const R = overRects();
  const labels = ['この幕をやり直す', 'タイトルへ'];
  for (let i = 0; i < 2; i++) {
    const r = R[i];
    g.fillStyle = i === 0 ? 'rgba(43,70,128,.9)' : 'rgba(20,22,32,.9)';
    roundRect(r.x, r.y, r.w, r.h, 8); g.fill();
    g.strokeStyle = '#efe9dc'; g.lineWidth = 2;
    roundRect(r.x, r.y, r.w, r.h, 8); g.stroke();
    setFont(20, true, 'bold'); g.fillStyle = '#efe9dc';
    g.fillText(labels[i], r.x + r.w / 2, r.y + 40);
  }
}
function overRects() {
  return [{ x:190, y:300, w:250, h:62 }, { x:520, y:300, w:250, h:62 }];
}

/* ===================== 弾・アイテム・エフェクト更新 ===================== */
function updateShots() {
  for (const s of shots) {
    s.x += s.vx; s.rot += 0.4 * Math.sign(s.vx); s.life--;
    if (player.inv <= 0 && player.state !== 'ko' &&
        Math.abs(s.x - player.x) < 24 && Math.abs(s.y - player.y) < 26 && Math.abs(s.z - 60) < 60) {
      damagePlayer(s.dmg, s); s.life = 0;
    }
    if (s.x < cam - 80 || s.x > cam + W + 80) s.life = 0;
  }
  shots = shots.filter(s => s.life > 0);
}

function updateItems() {
  for (const it of items) {
    it.z += it.vz; it.vz -= 0.4;
    if (it.z < 0) { it.z = 0; it.vz = 0; }
    it.life--;
    if (!it.got && Math.abs(it.x - player.x) < 32 && Math.abs(it.y - player.y) < 24 && it.z < 12) {
      it.got = true; it.life = 0;
      player.hp = Math.min(player.maxhp, player.hp + 22);
      pops.push(pop(player.x, player.y - 150, '+22', '#8ef0a8', 24));
      S.heal();
    }
  }
  items = items.filter(i => i.life > 0);
}

function updateFX() {
  for (const p of parts) {
    p.life--;
    if (p.ring) { p.r += 2.6; }
    else { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= 0.22; if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.6; } }
  }
  parts = parts.filter(p => p.life > 0);
  for (const p of pops) { p.life--; p.y += p.vy; p.vy *= 0.92; }
  pops = pops.filter(p => p.life > 0);
}

/* ===================== メイン更新 ===================== */
function hitRect(p, r) { return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h; }

function pagesTapAdvance(onDone) {
  const full = (game.pages[game.page] || '').length;
  if (game.chars < full) { game.chars = full; return; }
  game.page++; game.chars = 0;
  if (game.page >= game.pages.length) onDone();
}

function update() {
  game.t++;
  if (game.tapLock > 0) game.tapLock--;
  if (flashScreen > 0) flashScreen--;
  shake = shake > 0.3 ? shake * 0.86 : 0;
  const tap = (game.tapLock <= 0) ? input.tap : null;

  switch (game.state) {
    case 'title':
      if (tap) { S.ui(); game.choices = []; game.route = null; startStory(0); }
      break;

    case 'story':
      game.chars += 1.2;
      if (tap) { S.ui(); pagesTapAdvance(() => startStage(game.stageIdx)); }
      break;

    case 'play': {
      let doWorld = true;
      if (input.throwOpen) {
        slowAcc += 0.42;
        if (slowAcc >= 1) slowAcc -= 1; else doWorld = false;
      }
      if (doWorld) {
        updatePlayer(player);
        for (const e of enemies) updateEnemy(e);
        separate();
        updateShots();
        updateItems();
        updatePlay();
        enemies = enemies.filter(e => !e.gone);
      }
      updateCam();
      break;
    }

    case 'defeat':
      game.chars += 1.2;
      if (tap) {
        S.ui();
        pagesTapAdvance(() => {
          if (stage.def.choice) { game.state = 'choice'; game.sub = 0; game.choiceSel = -1; }
          else startEnding('dark');
        });
      }
      break;

    case 'choice': {
      game.sub++;
      const delay = (game.stageIdx === 4) ? 160 : 20;
      if (tap && game.sub > delay + 20) {
        const R = choiceRects();
        for (let i = 0; i < 2; i++) {
          if (hitRect(tap, R[i])) {
            game.choiceSel = i;
            game.choices[game.stageIdx] = i;
            S.ui2();
            game.state = 'after';
            setPages([stage.def.after[i]]);
            break;
          }
        }
      }
      break;
    }

    case 'after':
      game.chars += 1.2;
      if (tap) { S.ui(); pagesTapAdvance(() => afterChoiceAdvance()); }
      break;

    case 'ending':
      game.chars += 1.2;
      if (tap) {
        S.ui();
        pagesTapAdvance(() => {
          if (game.endKey === 'true') { game.state = 'credits'; game.credY = H + 70; game.credFast = false; S.play('ending'); }
          else game.state = 'endcard';
        });
      }
      break;

    case 'credits':
      if (tap) { game.credFast = !game.credFast; S.ui(); }
      game.credY -= game.credFast ? 3.4 : 0.85;
      if (game.credY < -(CREDITS.length * 46 + 40)) game.state = 'endcard';
      break;

    case 'endcard':
      if (tap) { S.ui(); backToTitle(); }
      break;

    case 'gameover': {
      game.sub++;
      if (tap && game.sub > 24) {
        const R = overRects();
        if (hitRect(tap, R[0])) { S.ui2(); startStage(game.stageIdx); }
        else if (hitRect(tap, R[1])) { S.ui(); backToTitle(); }
      }
      break;
    }
  }

  updateFX();
  input.tap = null;
  input.atemiEdge = false;
}

/* ===================== 描画 ===================== */
function render() {
  g.clearRect(0, 0, W, H);
  g.save();
  if (shake > 0.3) g.translate(rnd(-shake, shake), rnd(-shake, shake) * 0.6);

  switch (game.state) {
    case 'title':    drawTitle(); break;
    case 'story':    drawStoryScreen(); break;
    case 'play':     drawScene(); drawHUD(); drawControls(); drawThrowMenu(); break;
    case 'defeat':   drawDefeatScreen(); break;
    case 'choice':   drawChoiceScreen(); break;
    case 'after':    drawAfterScreen(); break;
    case 'ending':   drawEndingScreen(); break;
    case 'credits':  drawCredits(); break;
    case 'endcard':  drawEndCard(); break;
    case 'gameover': drawGameOver(); break;
  }
  g.restore();

  if (flashScreen > 0) {
    g.save();
    g.globalAlpha = (flashScreen / 16) * 0.55;
    g.fillStyle = stage.def && stage.def.bg === 'void' ? '#ff2d4a' : '#ffffff';
    g.fillRect(0, 0, W, H);
    g.restore();
  }
}

/* ===================== ループ ===================== */
let lastT = 0, acc = 0;
function tick() {
  if (hitstop > 0) {
    hitstop--;
    if (game.state === 'play') { game.t++; updateFX(); return; }
  }
  update();
}
function frame(now) {
  requestAnimationFrame(frame);
  if (!lastT) lastT = now;
  let dt = now - lastT; lastT = now;
  if (dt > 120) dt = 120;
  acc += dt;
  let n = 0;
  while (acc >= 16.667 && n < 4) { tick(); acc -= 16.667; n++; }
  if (n === 0 && acc > 16.667) acc = 0;
  render();
}

/* ===================== 起動 ===================== */
player = makePlayer();
stage.def = STAGES[0];
game.state = 'title';
S.play('title');
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.ctx && S.ctx.state === 'running') S.ctx.suspend();
  else if (!document.hidden && S.ctx && S.ctx.state === 'suspended') S.ctx.resume();
});
requestAnimationFrame(frame);

})();
