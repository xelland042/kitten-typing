// The cat: springs, poses and drawing. Plain JS with no QML in it, so node can
// test it and a browser can preview it.

var W = 370, H = 460;      // the box everything is drawn in
var B = 382;               // where the cat sits: the keyboard's top edge
var MOUSE = { x: 41, y: 401 };
var TYPING = 1.5, MOUSING = 1.2, PETTING = 0.9, KNEADING = 2.6, SLEEP = 60, YARN = 3.9, SWAP = 1.7;
var PUSH = 150;             // how far apart two cats stand when one shoves the other off

// ---------------------------------------------------------------- keyboard

// xkb keycodes and widths, as the typist sees them. It is drawn turned around,
// because the cat is the typist.
var ROWS = [
  [[49, 1, "`"], [10, 1, "1"], [11, 1, "2"], [12, 1, "3"], [13, 1, "4"], [14, 1, "5"], [15, 1, "6"], [16, 1, "7"], [17, 1, "8"], [18, 1, "9"], [19, 1, "0"], [20, 1, "-"], [21, 1, "="], [22, 2, "⌫"]],
  [[23, 1.5, "⇥"], [24, 1, "Q"], [25, 1, "W"], [26, 1, "E"], [27, 1, "R"], [28, 1, "T"], [29, 1, "Y"], [30, 1, "U"], [31, 1, "I"], [32, 1, "O"], [33, 1, "P"], [34, 1, "["], [35, 1, "]"], [51, 1.5, "\\"]],
  [[66, 1.75, "⇪"], [38, 1, "A"], [39, 1, "S"], [40, 1, "D"], [41, 1, "F"], [42, 1, "G"], [43, 1, "H"], [44, 1, "J"], [45, 1, "K"], [46, 1, "L"], [47, 1, ";"], [48, 1, "'"], [36, 2.25, "⏎"]],
  [[50, 2.25, "⇧"], [52, 1, "Z"], [53, 1, "X"], [54, 1, "C"], [55, 1, "V"], [56, 1, "B"], [57, 1, "N"], [58, 1, "M"], [59, 1, ","], [60, 1, "."], [61, 1, "/"], [62, 2.75, "⇧"]],
  [[37, 1.25, ""], [133, 1.25, ""], [64, 1.25, ""], [65, 6.25, ""], [108, 1.25, ""], [134, 1.25, ""], [135, 1.25, ""], [105, 1.25, ""]]
];
var ALIAS = { 9: 49, 91: 60, 104: 36, 111: 62, 113: 134, 114: 105, 116: 135, 119: 22 };

function deskPoint(u, v) {
  var t = v / 5;
  return { x: 84 - 7 * t + (244 + 18 * t) * u / 15, y: B + 6 + 46 * t };
}

var KEYS = {};
var HANDS = { L: [], R: [] };
ROWS.forEach(function (row, r) {
  var at = 0;
  row.forEach(function (k) {
    var u0 = 15 - at - k[1], u1 = 15 - at, v = 4 - r, g = 0.07;
    at += k[1];
    var mid = (u0 + u1) / 2, c = deskPoint(mid, v + 0.5), h = 0.12;
    var key = {
      code: k[0], label: k[2], x: c.x, y: c.y, front: v === 4,
      mod: k[1] > 1 && k[0] !== 65, accent: k[0] === 36 || k[0] === 49,
      quad: [deskPoint(u0 + g, v + h), deskPoint(u1 - g, v + h), deskPoint(u1 - g, v + 1 - h), deskPoint(u0 + g, v + 1 - h)]
    };
    // The cat's left hand is on our right. kitten.lua splits the keys the same way.
    key.hand = mid > 8.1 ? "L" : "R";
    KEYS[k[0]] = key;
    if (!key.mod && k[0] !== 65) HANDS[key.hand].push(k[0]);
  });
});

// What the compositor sent: a keycode, or only the hand or "S" for space.
function resolveKey(what) {
  if (what === "S") return KEYS[65];
  if (HANDS[what]) return KEYS[HANDS[what][Math.floor(Math.random() * HANDS[what].length)]];
  return KEYS[ALIAS[what] || what] || KEYS[HANDS.R[0]];
}

// ------------------------------------------------------------------- looks

// fur, line (outlines drawn over the fur), eye, ear, and optional eye2, paws,
// tail, bib, mask, stripes, patches: [part, x, y, rx, ry, colour].
var COATS = {
  black: { fur: "#121113", line: "#8d8a88", eye: "#b9d56a", ear: "#1d1b1e" },
  tuxedo: { fur: "#161517", line: "#a5a19d", eye: "#e3b93c", ear: "#242125", paws: "#f7f4ec", bib: "#f7f4ec" },
  orange: { fur: "#e8983f", line: "#8a4d14", eye: "#5b9440", ear: "#f3b9a0", paws: "#fdebd0", stripes: "#bf6d1e" },
  grey: { fur: "#96979b", line: "#4d4e53", eye: "#dfb935", ear: "#e5a7a5", paws: "#ffffff", stripes: "#5c5d63" },
  brown: { fur: "#8a6a4c", line: "#3f2c1b", eye: "#a9c25d", ear: "#d9a48f", stripes: "#4e3722" },
  cream: { fur: "#f1dcb8", line: "#9b7d50", eye: "#c98a35", ear: "#f0b8a8", stripes: "#ddbd8a" },
  white: { fur: "#faf8f3", line: "#9c968c", eye: "#5aa9e6", ear: "#f3b7b5" },
  oddeye: { fur: "#fbf9f5", line: "#9c968c", eye: "#5aa9e6", eye2: "#e3b93c", ear: "#f3b7b5" },
  silver: { fur: "#d3d8dc", line: "#7f878e", eye: "#4aa36b", ear: "#eeb5b8", paws: "#f7f9fa" },
  blue: { fur: "#8ba2b8", line: "#475a6e", eye: "#e6bb36", ear: "#e6a5a2" },
  chocolate: { fur: "#54382b", line: "#b08e7b", eye: "#c5cf5e", ear: "#7d5646" },
  lilac: { fur: "#cbb9c4", line: "#7d6975", eye: "#7fb069", ear: "#eab6bd" },
  siamese: { fur: "#efe3cf", line: "#7a5f48", eye: "#4d9be0", ear: "#5b4334", paws: "#5b4334", tail: "#5b4334", mask: "#6d5140", ears: "#5b4334" },
  calico: {
    fur: "#fbf7ee", line: "#8b8478", eye: "#c99c2e", ear: "#f0b5ae", tail: "#2a2527",
    patches: [["head", -42, -26, 40, 44, "#e8983f"], ["head", 48, -30, 30, 34, "#2a2527"], ["body", 112, 300, 26, 36, "#e8983f"], ["body", 252, 318, 28, 40, "#2a2527"], ["body", 226, 238, 22, 26, "#e8983f"]]
  },
  tortie: {
    fur: "#2b2224", line: "#a58d80", eye: "#d9a93a", ear: "#4a383a",
    patches: [["head", 30, -30, 26, 26, "#b56a2c"], ["head", -36, 26, 22, 14, "#b56a2c"], ["body", 128, 290, 18, 30, "#b56a2c"], ["body", 236, 330, 20, 26, "#b56a2c"], ["body", 206, 246, 14, 22, "#8c4f22"]]
  },
  cow: {
    fur: "#fbf9f4", line: "#8f8a82", eye: "#8fb554", ear: "#f0b5ae", tail: "#1d1b1e",
    patches: [["head", -46, -34, 34, 36, "#1d1b1e"], ["head", 50, -36, 28, 32, "#1d1b1e"], ["body", 116, 312, 30, 34, "#1d1b1e"], ["body", 248, 268, 26, 34, "#1d1b1e"]]
  }
};
var COAT_NAMES = Object.keys(COATS);

// A coat is a name, or an object of your own colours over the "white" ones.
function coat(value) {
  if (typeof value === "string") return COATS[value] || COATS.black;
  var out = {}, k;
  for (k in COATS.white) out[k] = COATS.white[k];
  for (k in value || {}) out[k] = value[k];
  return out;
}

function nextCoat(value) {
  return COAT_NAMES[(COAT_NAMES.indexOf(value) + 1) % COAT_NAMES.length];
}

var KEYCAPS = {
  cream: { base: "#20221e", key: "#fbfaf1", mod: "#dfdccb", accent: "#f0ab51", ink: "#4a463c" },
  mint: { base: "#2b5b4e", key: "#eefaf3", mod: "#b7e2cd", accent: "#4bb183", ink: "#2b5b4e" },
  retro: { base: "#3b3835", key: "#ece7d6", mod: "#a39e94", accent: "#d9573b", ink: "#3b3835" },
  pink: { base: "#7c2549", key: "#ffe6ee", mod: "#ff9dbd", accent: "#ff4f8a", ink: "#7c2549" },
  night: { base: "#0f1220", key: "#2b3150", mod: "#1f2440", accent: "#7c8cff", ink: "#c9d0ff" },
  lavender: { base: "#443a66", key: "#f4f0ff", mod: "#cfc2f2", accent: "#8f74dd", ink: "#443a66" },
  festive: { base: "#1d5a37", key: "#fbf6ec", mod: "#e8c9c5", accent: "#d8372f", ink: "#1d5a37" }
};

var HEADPHONES = {
  black: ["#23242b", "#2f313a", "#4b3df0"], orange: ["#b9b6c8", "#f08a34", "#dfe4ea"],
  cream: ["#e4d3bd", "#e0bd62", "#f7ecd4"], bear: ["#fbe9d7", "#b9742f", "#fbe9d7"], pink: ["#ffd3e0", "#ff8fb3", "#fff0f5"]
};

function festiveNow(setting, date) {
  if (setting === "on" || setting === "off") return setting === "on";
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() === 1);
}

// ---------------------------------------------------------------- movement

// name: [rest, stiffness, damping]
var SPRINGS = {
  hx: [180, 170, 17], hy: [160, 170, 17], rot: [0, 150, 15],
  lx: [200, 4000, 110], ly: [B + 2, 4000, 110], rx: [160, 4000, 110], ry: [B + 2, 4000, 110],
  lookx: [0, 260, 30], looky: [0, 260, 30], lid: [0, 900, 60], wide: [0, 160, 24],
  tail: [0, 26, 5], curl: [0, 14, 7.5], earL: [0, 500, 22], earR: [0, 500, 22],
  mx: [0, 200, 26], my: [0, 200, 26], lift: [0, 210, 13], swing: [0, 60, 5],
  deskx: [0, 150, 14], desky: [0, 150, 14], phones: [0, 130, 15]
};

function create(now) {
  var s = {
    now: now, last: now, active: now, key: -99, keyHand: "R", mouse: -99, click: -99, clickSide: "L", pet: -99, petStart: -99, knead: -99,
    shut: -99, yarn: -99, swap: -99, oldCoat: null, held: false, blink: -99, asleep: false, playing: false,
    paws: { L: { until: -99, x: 0, y: 0 }, R: { until: -99, x: 0, y: 0 } }, glow: { L: null, R: null },
    cursor: null, taps: 0, x: {}, v: {}, to: {}, flakes: []
  };
  for (var n in SPRINGS) { s.x[n] = s.to[n] = SPRINGS[n][0]; s.v[n] = 0; }
  for (var i = 0; i < 22; i++) s.flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() * 2.6, v: 24 + Math.random() * 40 });
  return s;
}

function wake(s, now) {
  s.now = now;
  s.active = now;
  s.yarn = -99;
}

function key(s, what, now) {
  wake(s, now);
  var k = resolveKey(what), hand = k.code === 65 ? (s.keyHand === "L" ? "R" : "L") : k.hand;
  s.key = now;
  s.keyHand = hand;
  s.taps++;
  s.paws[hand] = { until: now + 0.085, x: k.x, y: k.y - 7 };
  s.glow[hand] = { quad: k.quad, at: now };
}

function shut(s, now) { wake(s, now); s.shut = now; }

function move(s, x, y, now) {
  if (s.cursor && !s.held) {
    s.to.mx = clamp(s.to.mx + (x - s.cursor.x) * 0.06, -12, 12);
    s.to.my = clamp(s.to.my + (y - s.cursor.y) * 0.05, -7, 7);
    s.mouse = now;
    wake(s, now);
  }
  s.cursor = { x: x, y: y };
}

function click(s, side, now) { wake(s, now); s.click = now; s.clickSide = side; s.mouse = now; }

function pet(s, now) {
  if (now - s.pet > PETTING) s.petStart = now;
  s.pet = now;
  wake(s, now);
}

function grab(s, now) { s.held = true; wake(s, now); }

function drag(s, dx, dy, now) {
  wake(s, now);
  s.x.deskx = clamp(s.x.deskx - dx * 0.5, -34, 34);
  s.x.desky = clamp(s.x.desky - dy * 0.5, -20, 20);
  s.v.swing = clamp(s.v.swing + dx * 0.05, -5, 5);
}

function drop(s, now) { s.held = false; wake(s, now); }

function swap(s, oldCoat, now) { s.oldCoat = oldCoat; s.swap = now; wake(s, now); }

// Something small to do while nothing happens. The caller asks every few
// seconds, until the cat is asleep.
function fidget(s, now) {
  s.now = now;
  if (now - s.active > SLEEP) { s.asleep = true; return; }
  var r = Math.random();
  if (now - s.active > 12 && r < 0.2) s.yarn = now;
  else if (r < 0.55) s.blink = now;
  else if (r < 0.7) s.v.earL += 9;
  else if (r < 0.8) s.v.earR += 9;
  else s.v.tail += Math.random() < 0.5 ? 9 : -9;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function yarnAt(t) {
  var floor = B - 14, i = Math.floor((t - 0.7) / 0.6), u = ((t - 0.7) % 0.6) / 0.6;
  if (t < 0.7) return { x: 150, y: 60 + (floor - 60) * (t / 0.7) * (t / 0.7), a: Math.min(1, t * 5), hand: "R", near: t > 0.5 };
  if (i >= 4) { u = clamp((t - 3.1) / 0.8, 0, 1); return { x: 150 + 200 * u, y: floor, a: 1 - u * u, hand: "L", near: false }; }
  var odd = i % 2 === 1;
  return { x: odd ? 212 - 62 * u : 150 + 62 * u, y: floor - 136 * u * (1 - u), a: 1, hand: u < 0.5 === odd ? "L" : "R", near: u < 0.25 || u > 0.75 };
}

// Where everything wants to be right now.
function aim(s, home) {
  var to = s.to, now = s.now;
  var typing = now - s.key < TYPING, mousing = now - s.mouse < MOUSING, petted = now - s.pet < PETTING;
  var yarn = now - s.yarn < YARN ? yarnAt(now - s.yarn) : null;
  var swapping = now - s.swap < SWAP;
  s.asleep = s.asleep && now - s.active > SLEEP;
  if (!petted && s.pet > s.petStart + 0.6 && now - s.pet < PETTING + 0.1) s.knead = now;
  var kneading = now - s.knead < KNEADING;

  to.hx = 180; to.hy = 160; to.rot = 0;
  to.rx = 160; to.lx = 200; to.ry = to.ly = B + 2;
  to.lookx = to.looky = 0;
  to.wide = s.held || yarn ? 1 : 0;
  to.curl = s.asleep ? 1 : 0;
  to.lift = s.held ? 34 : 0;
  to.phones = s.playing ? 1 : 0;
  to.lid = s.asleep || petted || now - s.shut < 1.6 ? 1 : now - s.blink < 0.11 ? 1 : 0;

  if (s.cursor && home) {
    var dx = s.cursor.x - home.x, dy = s.cursor.y - home.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    to.lookx = dx / Math.max(d, 160); to.looky = dy / Math.max(d, 160);
  }

  if (s.held) {
    to.hy = 148; to.rx = 168; to.lx = 193; to.rx -= s.x.swing * 20; to.lx -= s.x.swing * 20; to.ry = to.ly = B - 54;
    to.lookx = to.looky = 0;
  } else if (swapping) {
    to.lookx = 0.5; to.looky = 0.1;
  } else if (s.asleep) {
    to.hy = 186; to.rot = 0.1;
  } else {
    if (typing) {
      var side = s.keyHand === "L" ? 1 : -1;
      to.hx = 180 + side * 5; to.hy = 176; to.rot = side * 0.05;
      to.rx = 143; to.lx = 217; to.ry = to.ly = B - 50;
      to.lookx = side * 0.45; to.looky = 0.9;
      ["L", "R"].forEach(function (h) {
        if (now > s.paws[h].until) return;
        to[h === "L" ? "lx" : "rx"] = s.paws[h].x;
        to[h === "L" ? "ly" : "ry"] = s.paws[h].y;
      });
    }
    if (mousing && now > s.paws.R.until) {
      to.hx = typing ? 166 : 148; to.hy = 170; to.rot = -0.07;
      to.rx = MOUSE.x + 4 + s.x.mx; to.ry = MOUSE.y - 13 + s.x.my;
      if (!typing) { to.lookx = -0.65; to.looky = 0.7; to.ly = B + 4; to.lx = 206; }
    }
    if (petted) { to.rot = Math.sin((now - s.petStart) * 5) * 0.05; to.hy = 166; }
    else if (kneading) {
      to.ry = B + 2 - 13 * Math.max(0, Math.sin((now - s.knead) * 9));
      to.ly = B + 2 - 13 * Math.max(0, -Math.sin((now - s.knead) * 9));
    }
    if (yarn) {
      to.lookx = clamp((yarn.x - 180) / 60, -1, 1); to.looky = clamp((yarn.y - 160) / 200, -1, 1);
      if (yarn.near) { to[yarn.hand === "L" ? "lx" : "rx"] = yarn.x; to[yarn.hand === "L" ? "ly" : "ry"] = yarn.y - 12; }
    }
  }
  return typing || mousing || petted || kneading || yarn || swapping || s.held || now - s.blink < 0.2 || now - s.shut < 1.7;
}

// One frame. Returns whether another one is needed: false means nothing moves
// and the caller can stop drawing altogether.
function tick(s, now, home) {
  var dt = clamp(now - s.last, 0, 1 / 30), busy;
  s.now = s.last = now;
  busy = aim(s, home);
  for (var n in SPRINGS) {
    for (var i = 0; i < 4; i++) {
      s.v[n] += (SPRINGS[n][1] * (s.to[n] - s.x[n]) - SPRINGS[n][2] * s.v[n]) * dt / 4;
      s.x[n] += s.v[n] * dt / 4;
    }
    if (Math.abs(s.v[n]) + Math.abs(s.to[n] - s.x[n]) > 0.02) busy = true;
    else { s.x[n] = s.to[n]; s.v[n] = 0; }
  }
  s.flakes.forEach(function (f) { f.y += f.v * dt; f.x += Math.sin(now + f.r * 9) * 8 * dt; if (f.y > H) { f.y = 0; f.x = Math.random() * W; } });
  return !!busy;
}

// ----------------------------------------------------------------- drawing

function oval(c, x, y, rx, ry, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(Math.max(rx, 0.01), Math.max(ry, 0.01));
  c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2, false); c.restore();
}
function blob(c, x, y, rx, ry, color, rot) { oval(c, x, y, rx, ry, rot); c.fillStyle = color; c.fill(); }
function poly(c, pts) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }); c.closePath(); }
function box(c, x, y, w, h, r, color) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath(); c.fillStyle = color; c.fill();
}

function drawDesk(c, caps, letters) {
  c.clearRect(0, 0, W, H);
  c.lineJoin = "round";
  poly(c, [{ x: 82, y: B + 7 }, { x: 330, y: B + 7 }, { x: 345, y: B + 62 }, { x: 70, y: B + 62 }]);
  c.fillStyle = c.strokeStyle = caps.base; c.lineWidth = 9; c.fill(); c.stroke();
  for (var code in KEYS) {
    var k = KEYS[code], q = k.quad, color = k.accent ? caps.accent : k.mod ? caps.mod : caps.key;
    if (k.front) q = [q[0], q[1], { x: q[2].x + 0.6, y: q[2].y + 5 }, { x: q[3].x - 0.6, y: q[3].y + 5 }];
    poly(c, q);
    c.fillStyle = c.strokeStyle = color; c.lineWidth = 0.9; c.fill(); c.stroke();
    if (!letters || !k.label) continue;
    c.save(); c.translate(k.x, k.y); c.rotate(Math.PI); c.scale(1, 0.75);
    c.fillStyle = caps.ink; c.font = "bold 8px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(k.label, 0, 0); c.restore();
  }
}

function headPath(c) {
  c.beginPath(); c.moveTo(-64, 4);
  c.bezierCurveTo(-65, -34, -38, -53, 0, -53); c.bezierCurveTo(38, -53, 65, -34, 64, 4);
  c.bezierCurveTo(63, 36, 36, 50, 0, 50); c.bezierCurveTo(-36, 50, -63, 36, -64, 4); c.closePath();
}
function bodyPath(c, x, y) {
  c.beginPath(); c.moveTo(x - 47, y + 30);
  c.bezierCurveTo(x - 58, y + 92, 105, B - 92, 106, B - 44); c.bezierCurveTo(107, B - 12, 130, B - 2, 152, B - 2);
  c.lineTo(208, B - 2); c.bezierCurveTo(230, B - 2, 253, B - 12, 254, B - 44);
  c.bezierCurveTo(255, B - 92, x + 58, y + 92, x + 47, y + 30); c.closePath();
}
function tailPath(c, s) {
  var t = s.x.tail, k = s.x.curl, m = function (a, b) { return a + (b - a) * k; };
  c.beginPath(); c.moveTo(236, B - 46);
  c.bezierCurveTo(276, B - 40, m(284, 312), m(B - 62, B - 46), m(292, 318), m(B - 78 - t * 9, B - 24));
  c.quadraticCurveTo(m(300, 322), m(B - 98 - t * 14, B - 12), m(322 - Math.abs(t) * 5, 304), m(B - 100 - t * 26, B - 10));
}

function drawEar(c, side, turn, k, outline) {
  c.save(); c.scale(side, 1); c.translate(38, -36); c.rotate(turn * 0.35);
  c.beginPath(); c.moveTo(24, 24); c.bezierCurveTo(27, -8, 20, -42, 10, -47); c.bezierCurveTo(2, -49, -16, -30, -26, -12); c.closePath();
  if (outline) { c.stroke(); c.restore(); return; }
  c.fillStyle = k.ears || k.fur; c.fill();
  c.beginPath(); c.moveTo(16, 8); c.bezierCurveTo(18, -12, 13, -32, 8, -35); c.bezierCurveTo(2, -35, -8, -20, -13, -8); c.closePath();
  c.fillStyle = k.ear; c.fill(); c.restore();
}

function drawEye(c, side, s, color) {
  var open = 1 - clamp(s.x.lid, 0, 1), rx = 17, ry = 14.5 * open;
  c.save(); c.translate(side * 26, 0); c.rotate(side * -0.1);
  if (open < 0.14) {
    c.beginPath(); c.moveTo(-14, 3); c.quadraticCurveTo(0, 9, 14, 3);
    c.strokeStyle = color; c.lineWidth = 2.6; c.lineCap = "round"; c.stroke();
  } else {
    blob(c, 0, 0, rx, ry, color);
    c.save(); oval(c, 0, 0, rx, ry); c.clip();
    var w = 5 + s.x.wide * 3.6;
    blob(c, s.x.lookx * 8.5, s.x.looky * 4.5, w, 9.6 + s.x.wide, "#0b0a0c");
    blob(c, s.x.lookx * 8.5 - w * 0.3, s.x.looky * 4.5 - 4.5, 1.7, 2.1, "rgba(255,255,255,0.85)");
    c.restore();
  }
  c.restore();
}

// Two sides and a round paw, left open at the shoulder so the outline fades into the fur.
function armPath(c, sx, sy, px, py) {
  var dx = px - sx, dy = py - sy, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d, w = 14.5, a = Math.atan2(dy, dx);
  c.beginPath(); c.moveTo(sx + nx * 19, sy + ny * 19);
  c.quadraticCurveTo(sx + dx * 0.55 + nx * 13, sy + dy * 0.55 + ny * 13, px + nx * w, py + ny * w);
  c.arc(px, py, w, a + Math.PI / 2, a - Math.PI / 2, true);
  c.quadraticCurveTo(sx + dx * 0.55 - nx * 13, sy + dy * 0.55 - ny * 13, sx - nx * 19, sy - ny * 19);
}

function drawArm(c, sx, sy, px, py, k) {
  var a = Math.atan2(py - sy, px - sx);
  armPath(c, sx, sy, px, py); c.fillStyle = k.fur; c.fill();
  if (k.paws) { c.save(); c.clip(); blob(c, px + Math.cos(a) * 4, py + Math.sin(a) * 4, 17, 15, k.paws); c.restore(); }
  armPath(c, sx, sy, px, py); c.strokeStyle = k.line; c.lineWidth = 1.7; c.lineCap = "round"; c.stroke();
}

function drawHat(c) {
  c.save(); c.translate(24, -46); c.rotate(0.36);
  c.beginPath(); c.moveTo(-36, -4); c.bezierCurveTo(-26, -44, 4, -64, 44, -50); c.bezierCurveTo(26, -42, 30, -24, 35, -4); c.closePath();
  c.fillStyle = "#d8413a"; c.fill();
  c.beginPath(); c.moveTo(18, -34); c.quadraticCurveTo(24, -46, 40, -49); c.strokeStyle = "#b32e29"; c.lineWidth = 2; c.stroke();
  box(c, -44, -9, 87, 18, 9, "#fdfbf4"); blob(c, 47, -49, 11, 11, "#fdfbf4"); c.restore();
}

function drawScarf(c, x, y) {
  c.save(); c.translate(x, y + 46);
  c.save(); c.translate(-38, 8); c.rotate(0.12); box(c, -11, 0, 24, 56, 4, "#c93a33");
  c.fillStyle = "#fbe9df"; c.fillRect(-11, 34, 24, 4); c.fillRect(-11, 42, 24, 4);
  c.strokeStyle = "#c93a33"; c.lineWidth = 2; for (var i = -8; i < 13; i += 5) { c.beginPath(); c.moveTo(i, 55); c.lineTo(i, 62); c.stroke(); }
  c.restore();
  c.beginPath(); c.moveTo(-55, -12); c.quadraticCurveTo(0, 12, 55, -12); c.quadraticCurveTo(62, 2, 54, 10); c.quadraticCurveTo(0, 32, -54, 10); c.quadraticCurveTo(-62, 2, -55, -12); c.closePath();
  c.fillStyle = "#d8413a"; c.fill();
  c.strokeStyle = "rgba(120,20,20,0.35)"; c.lineWidth = 1.6;
  [-34, -12, 12, 34].forEach(function (u) { c.beginPath(); c.moveTo(u, -2 - Math.abs(u) * 0.1); c.lineTo(u + 4, 16 - Math.abs(u) * 0.12); c.stroke(); });
  c.restore();
}

function drawCat(c, s, k, opt, dx) {
  var x = s.x.hx, y = s.x.hy, held = s.x.lift / 34, i;
  var sx = x * 0.45 + 99, sy = B - 104 + (y - 160) * 0.3, drop = s.x.lift * (1 - held);
  c.save();
  c.globalAlpha = clamp((PUSH + dx) / 80, 0, 1);   // the old cat fades as it is pushed off the left
  c.translate(dx, -s.x.lift);
  if (held > 0.02) { c.translate(x, y - 40); c.rotate(s.x.swing * 0.35 * held); c.translate(-x, 40 - y); }

  if (opt.outline) {
    // Every part stroked in white first: what the fur does not cover is the silhouette.
    c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.lineCap = c.lineJoin = "round";
    [134, 226].forEach(function (fx) { oval(c, fx, B - 8 + held * 9, 17, 13); c.stroke(); });
    bodyPath(c, x, y); c.stroke();
    armPath(c, sx + 27, sy, s.x.lx, s.x.ly + drop); c.stroke(); armPath(c, sx - 27, sy, s.x.rx, s.x.ry + drop); c.stroke();
    c.save(); c.translate(x, y); c.rotate(s.x.rot); headPath(c); c.stroke(); drawEar(c, -1, s.x.earL, k, true); drawEar(c, 1, s.x.earR, k, true); c.restore();
    tailPath(c, s); c.lineWidth = 23; c.stroke();
  }
  tailPath(c, s); c.strokeStyle = k.tail || k.fur; c.lineWidth = 19; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
  if (opt.festive) {
    var ty = B - 72 - s.x.tail * 8, tx = 291;
    if (s.x.curl < 0.3) { c.beginPath(); c.moveTo(tx - 10, ty + 3); c.lineTo(tx + 10, ty - 3); c.strokeStyle = "#d8413a"; c.lineWidth = 5; c.stroke(); blob(c, tx + 3, ty + 9, 6.5, 6.5, "#efbf3f"); blob(c, tx + 3, ty + 11, 1.6, 2.2, "#7a5512"); }
  }
  [134, 226].forEach(function (fx) { oval(c, fx, B - 8 + held * 9, 17, 13); c.fillStyle = k.paws || k.fur; c.fill(); c.strokeStyle = k.line; c.lineWidth = 1.7; c.stroke(); });
  bodyPath(c, x, y); c.fillStyle = k.fur; c.fill();

  c.save(); bodyPath(c, x, y); c.clip();
  if (k.bib) blob(c, x * 0.6 + 72, y + 78, 27, 40, k.bib);
  (k.patches || []).forEach(function (p) { if (p[0] === "body") blob(c, p[1], p[2], p[3], p[4], p[5]); });
  if (k.stripes) {
    c.strokeStyle = k.stripes; c.lineWidth = 5; c.lineCap = "round";
    for (i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(98, B - 120 + i * 24); c.quadraticCurveTo(116, B - 116 + i * 24, 126 - i * 2, B - 106 + i * 24); c.stroke();
      c.beginPath(); c.moveTo(262, B - 120 + i * 24); c.quadraticCurveTo(244, B - 116 + i * 24, 234 + i * 2, B - 106 + i * 24); c.stroke();
    }
  }
  c.restore();

  c.save(); c.translate(x, y); c.rotate(s.x.rot);
  drawEar(c, -1, s.x.earL, k); drawEar(c, 1, s.x.earR, k);
  headPath(c); c.fillStyle = k.fur; c.fill();
  c.save(); headPath(c); c.clip();
  if (k.mask) blob(c, 0, 14, 42, 36, k.mask);
  if (k.bib) blob(c, 0, 40, 24, 22, k.bib);
  (k.patches || []).forEach(function (p) { if (p[0] === "head") blob(c, p[1], p[2], p[3], p[4], p[5]); });
  c.restore();
  if (k.stripes) [-13, 0, 13].forEach(function (u) { blob(c, u, -31 - (u ? 0 : 3), 3, u ? 8 : 10, k.stripes, u * -0.012); });
  c.strokeStyle = k.line; c.lineWidth = 1.3; c.lineCap = "round";
  [-1, 1].forEach(function (d) { [-5, 2, 9].forEach(function (u, n) { c.beginPath(); c.moveTo(d * 40, 21 + u * 0.7); c.quadraticCurveTo(d * 56, 19 + u, d * 72, 18 + u * 1.9 + n); c.stroke(); }); });
  c.beginPath(); c.moveTo(-4, 16); c.lineTo(4, 16); c.lineTo(0, 20.5); c.closePath(); c.fillStyle = c.strokeStyle = "#d98a8a"; c.lineJoin = "round"; c.lineWidth = 2; c.fill(); c.stroke();
  drawEye(c, -1, s, k.eye); drawEye(c, 1, s, k.eye2 || k.eye);
  if (s.x.phones > 0.02) {
    var p = opt.phones, up = (1 - s.x.phones) * -70;
    c.save(); c.globalAlpha *= clamp(s.x.phones, 0, 1); c.translate(0, up);
    c.beginPath(); c.moveTo(-66, -4); c.bezierCurveTo(-62, -76, 62, -76, 66, -4); c.strokeStyle = p[0]; c.lineWidth = 7; c.stroke();
    [-1, 1].forEach(function (d) { box(c, d * 68 - 9, -22, 18, 46, 8, p[1]); box(c, d * 79 - 4, -16, 8, 34, 4, p[2]); });
    c.restore();
  }
  if (opt.festive) drawHat(c);
  c.restore();
  if (opt.festive) drawScarf(c, x, y);

  drawArm(c, sx + 27, sy, s.x.lx, s.x.ly + drop, k);
  drawArm(c, sx - 27, sy, s.x.rx, s.x.ry + drop, k);
  c.restore();
}

function heart(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.8, y - r * 1.5, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 2, y - r * 0.4, x, y + r); c.fillStyle = "#ff7d9c"; c.fill();
}

function draw(c, s, k, opt) {
  var now = s.now, h, g;
  c.clearRect(0, 0, W, H);
  c.save(); c.translate(s.x.deskx, s.x.desky);
  if (opt.highlight) for (h in s.glow) {
    g = s.glow[h];
    if (!g || now - g.at > 0.45) continue;
    c.globalAlpha = 0.85 * (1 - (now - g.at) / 0.45); poly(c, g.quad); c.fillStyle = k.eye; c.fill();
  }
  c.globalAlpha = 1;
  var mx = MOUSE.x + s.x.mx, my = MOUSE.y + s.x.my;
  blob(c, mx, my + 2, 21, 18, "rgba(0,0,0,0.25)", -0.35); blob(c, mx, my, 20.5, 17.5, opt.mouse, -0.35);
  // Its buttons face us, like the keyboard: the left one is on our right.
  if (now - s.click < 0.18) { c.save(); oval(c, mx, my, 20.5, 17.5, -0.35); c.clip(); c.fillStyle = opt.caps.accent; c.fillRect(s.clickSide === "R" ? mx - 24 : mx, my, 24, 24); c.restore(); }
  c.beginPath(); c.moveTo(mx - 2, my + 6); c.lineTo(mx + 1, my - 3); c.strokeStyle = opt.caps.accent; c.lineWidth = 3; c.lineCap = "round"; c.stroke();
  if (opt.festive) {
    var lights = ["#e2443c", "#efbf3f", "#3fa35c", "#4b84e0", "#e583a6"];
    c.beginPath(); c.moveTo(72, B + 58); for (var j = 0; j < 12; j++) c.quadraticCurveTo(83 + j * 23, B + 66, 94 + j * 23, B + 58); c.strokeStyle = "#123d24"; c.lineWidth = 1.6; c.stroke();
    for (j = 0; j < 12; j++) { c.globalAlpha = (j + s.taps) % 3 ? 1 : 0.45; blob(c, 83 + j * 23, B + 64, 4.6, 5.8, lights[j % 5]); }
    c.globalAlpha = 1;
  }
  c.restore();

  var t = (now - s.swap) / SWAP;
  if (t < 1 && s.oldCoat) {
    var e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    drawCat(c, s, s.oldCoat, opt, Math.min(0, W * (1 - e) - PUSH)); drawCat(c, s, k, opt, W * (1 - e));
  } else drawCat(c, s, k, opt, 0);

  if (now - s.yarn < YARN) {
    var b = yarnAt(now - s.yarn);
    c.save(); c.globalAlpha = b.a; c.translate(b.x, b.y); c.rotate(b.x * 0.07); blob(c, 0, 0, 15, 15, "#ef6f8a"); c.strokeStyle = "#c44463"; c.lineWidth = 1.5;
    [-7, 0, 7].forEach(function (u) { c.beginPath(); c.moveTo(-12, u); c.quadraticCurveTo(0, u - 7, 12, u); c.stroke(); }); c.restore();
  }
  if (now - s.pet < PETTING) for (var n = 0; n < 3; n++) {
    var u = ((now - s.petStart) * 0.7 + n / 3) % 1;
    c.globalAlpha = 1 - u; heart(c, s.x.hx + 62 + n * 11, s.x.hy - 20 - u * 60, 6); c.globalAlpha = 1;
  }
  if (s.asleep) { c.fillStyle = "#cfd8ff"; [[250, 128, 15], [264, 108, 20], [282, 82, 26]].forEach(function (z) { c.font = "bold " + z[2] + "px sans-serif"; c.fillText("z", z[0], z[1]); }); }
  if (opt.festive) s.flakes.forEach(function (f) { c.globalAlpha = 0.85 * Math.min(1, f.y / 60, (H - f.y) / 60); blob(c, f.x, f.y, f.r, f.r, "#ffffff"); });
  c.globalAlpha = 1;
}

if (typeof module !== "undefined") module.exports = {
  W: W, H: H, B: B, KEYS: KEYS, HANDS: HANDS, COATS: COATS, COAT_NAMES: COAT_NAMES, KEYCAPS: KEYCAPS, HEADPHONES: HEADPHONES, SLEEP: SLEEP,
  resolveKey: resolveKey, coat: coat, nextCoat: nextCoat, festiveNow: festiveNow, create: create, key: key, shut: shut, move: move, click: click,
  pet: pet, grab: grab, drag: drag, drop: drop, swap: swap, fidget: fidget, tick: tick, draw: draw, drawDesk: drawDesk
};
