// node --test test/
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const Cat = require("../plugin/cat.js");
const home = { x: 0, y: 0 };

function run(s, from, seconds, each) {
  let busy = true, t = from;
  for (; t < from + seconds; t += 1 / 60) { if (each) each(t); busy = Cat.tick(s, t, home); }
  return busy;
}

test("kitten.lua and the drawn keyboard agree on hands", () => {
  const lua = fs.readFileSync(path.join(__dirname, "../kitten.lua"), "utf8");
  const left = new Set(lua.match(/ipairs\(\{ ([\d, ]+) \}\)/)[1].split(",").map(Number));
  for (const code of Cat.HANDS.L) assert.ok(left.has(code), `${code} is left on the keyboard, not in kitten.lua`);
  for (const code of Cat.HANDS.R) assert.ok(!left.has(code), `${code} is right on the keyboard, not in kitten.lua`);
});

test("kitten.lua ships with exact keys off", () => {
  assert.match(fs.readFileSync(path.join(__dirname, "../kitten.lua"), "utf8"), /^local EXACT_KEYS = false$/m);
});

test("anything the compositor can send lands on a key", () => {
  for (const what of ["L", "R", "S", "38", "9", "111", "255", "nonsense"]) assert.ok(Cat.resolveKey(what).quad, what);
  assert.equal(Cat.resolveKey("38").label, "A");
});

test("a key press moves a paw, then the cat comes to rest", () => {
  const s = Cat.create(0);
  run(s, 0, 1);
  Cat.key(s, "38", 1);
  run(s, 1, 0.08);
  assert.ok(Math.abs(s.x.lx - Cat.KEYS[38].x) < 6 && s.x.ly > Cat.B, "left paw is on A");
  assert.equal(run(s, 1.08, 8), false, "still drawing with nothing happening");
  assert.deepEqual([s.x.lx, s.x.ly, s.x.hy], [200, Cat.B + 2, 160]);
});

test("springs survive a long pause between frames", () => {
  const s = Cat.create(0);
  Cat.grab(s, 1); Cat.drag(s, 4000, -4000, 1);
  for (let t = 1; t < 400; t += 5) Cat.tick(s, t, home);
  for (const n in s.x) assert.ok(Number.isFinite(s.x[n]) && Math.abs(s.x[n]) < 2000, n);
});

test("dozes off when left alone, wakes on a key", () => {
  const s = Cat.create(0);
  Cat.fidget(s, Cat.SLEEP - 1); assert.equal(s.asleep, false);
  Cat.fidget(s, Cat.SLEEP + 1); run(s, Cat.SLEEP + 1, 1); assert.equal(s.asleep, true);
  Cat.key(s, "L", Cat.SLEEP + 3); run(s, Cat.SLEEP + 3, 0.1); assert.equal(s.asleep, false);
});

test("coats: every name comes round, and your own colours work", () => {
  let name = Cat.COAT_NAMES[0]; const seen = new Set();
  do { seen.add(name); name = Cat.nextCoat(name); } while (!seen.has(name));
  assert.equal(seen.size, 16);
  assert.equal(Cat.nextCoat({ fur: "#fff" }), Cat.COAT_NAMES[0]);
  assert.equal(Cat.coat({ fur: "#123456" }).fur, "#123456");
  assert.ok(Cat.coat("no such coat").fur);
});

test("festive in December and on New Year's Day only", () => {
  const on = (m, d) => Cat.festiveNow("auto", new Date(2026, m - 1, d));
  assert.deepEqual([on(11, 30), on(12, 1), on(12, 31), on(1, 1), on(1, 2)], [false, true, true, true, false]);
  assert.equal(Cat.festiveNow("off", new Date(2026, 11, 25)), false);
});

test("each mouse button lights its own side, the way kitten.lua names them", () => {
  const lua = fs.readFileSync(path.join(__dirname, "../kitten.lua"), "utf8"), lit = {};
  for (const [, code, side] of lua.matchAll(/\["mouse:(\d+)"\] = "(\w)"/g)) {
    const s = Cat.create(0), c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === "fillRect" ? x => { lit[code] = x; } : () => {}, set: (t, k, v) => (t[k] = v, true) });
    Cat.click(s, side, 1);
    Cat.draw(c, s, Cat.COATS.black, { mouse: "#fff", caps: Cat.KEYCAPS.cream, phones: Cat.HEADPHONES.orange });
  }
  assert.ok(lit[273] < lit[272], "right is on our left: the cat faces us");
});

test("every coat draws in every pose without unbalancing the canvas", () => {
  let depth = 0;
  const c = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { a.forEach(v => typeof v === "number" && assert.ok(Number.isFinite(v), k)); if (k === "save") depth++; if (k === "restore") depth--; }, set: (t, k, v) => (t[k] = v, true) });
  const poses = {
    sit() {}, type(s, t) { Cat.key(s, "L", t); }, mouse(s, t) { Cat.move(s, t * 99, t, t); Cat.click(s, "L", t); }, pet: Cat.pet, held: Cat.grab,
    shut: Cat.shut, yarn(s, t) { s.yarn = t; }, sleep(s) { s.active = -99; s.asleep = true; }, music(s) { s.playing = true; }, swap(s, t) { Cat.swap(s, Cat.coat("cow"), t); }
  };
  for (const name of [...Cat.COAT_NAMES, { fur: "#ffd9e6" }]) for (const pose in poses) for (const festive of [true, false]) {
    const s = Cat.create(0), opt = { highlight: true, outline: festive, festive, mouse: "#fff", caps: Cat.KEYCAPS.cream, phones: Cat.HEADPHONES.orange };
    let done = false;
    run(s, 0, 1, t => { if (!done && t > 0.3) { done = true; poses[pose](s, t); } });
    Cat.draw(c, s, Cat.coat(name), opt); Cat.drawDesk(c, opt.caps, true);
    assert.equal(depth, 0, `${JSON.stringify(name)} ${pose}`);
  }
});
