import { factory, valid, specs, value } from "../web/state.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const module = new WebAssembly.Module(readFileSync("web/engine.wasm"));
function run(s, rate = 48000, seconds = 1) {
  assert(valid(s));
  const e = new WebAssembly.Instance(module).exports;
  const b = new Float32Array(e.memory.buffer, e.init(rate), 256);
  s.p.forEach((v, i) => e.param(i, v));
  s.pins.forEach((v, i) => e.connectPin(i, v));
  e.key(60, 1);
  e.stick(0.8, -0.4);
  e.cc(0.2, 1);
  let peak = 0,
    ms = 0;
  for (let j = 0; j < (seconds * rate) / 128; j++) {
    if (j === 200) e.key(60, 0);
    const t = performance.now();
    e.render(128);
    ms += performance.now() - t;
    for (const x of b) peak = Math.max(peak, Math.abs(x));
  }
  assert(peak <= 0.851);
  return [peak, ms / seconds];
}
for (let i = 0; i < 32; i++) {
  const s = factory(i),
    copy = JSON.parse(JSON.stringify(s));
  assert.deepEqual(s, copy);
  const [peak] = run(copy);
  assert(peak > 0.005, i + " silent");
  assert.equal(run(s)[0], peak);
}
const s = factory();
console.log("32 OK, peak / ms per audio second", run(s, 48000, 10));
s.pins.fill(1);
s.p[15] = 1;
s.p[21] = 1;
for (const rate of [44100, 48000, 96000, 192000])
  console.log("dense", rate, run(s, rate, 10));
let seed = 123;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (let i = 0; i < 200; i++) {
  s.p = specs.map((_, j) => value(j, rand()));
  s.pins = s.pins.map(() => (rand() < 0.7 ? 0 : 1 + Math.floor(rand() * 3)));
  run(s, 48000, 0.5);
}
console.log("200 random OK");

// Compare the same excitation through individual modules.
function probe(source, settings = {}, routes = []) {
  const s = factory();
  s.pins.fill(0);
  s.pins[source * 16 + 14] = 2;
  for (const [r, c] of routes) s.pins[r * 16 + c] = 2;
  Object.assign(s.p, settings);
  const e = new WebAssembly.Instance(module).exports;
  const samples = new Float32Array(e.memory.buffer, e.init(48000), 256);
  s.p.forEach((v, i) => e.param(i, v));
  s.pins.forEach((v, i) => e.connectPin(i, v));
  e.key(65, 0.77);
  e.stick(0.8, -0.4);
  let energy = 0;
  for (let block = 0; block < 120; block++) {
    e.render(128);
    for (const x of samples) energy += x * x;
  }
  return energy;
}
for (let i = 0; i < 3; i++) {
  const energies = [0, 1, 2, 3].map((w) =>
    probe(i, { [4 * i + 2]: w, [29 + i]: 0 }),
  );
  assert.equal(new Set(energies).size, 4);
  assert(energies.every((x) => x > 0));
}
assert.notEqual(probe(0, { 2: 3 }), probe(0, { 2: 3 }, [[9, 3]]));
assert.notEqual(probe(1), probe(1, { 27: 1 }));
assert.notEqual(probe(3), probe(3, { 32: 0 }));
assert.equal(probe(4, {}, [[0, 5]]), 0);
assert(
  probe(4, {}, [
    [0, 5],
    [1, 6],
  ]) > 0,
);
assert.equal(
  new Set([0, 1, 2].map((mode) => probe(5, { 33: mode }, [[0, 7]]))).size,
  3,
);
assert.equal(probe(7, {}, [[0, 11]]), 0);
assert(
  probe(7, {}, [
    [0, 11],
    [6, 12],
  ]) > 0,
);
assert(probe(8, { 21: 1 }, [[0, 13]]) > probe(8, { 21: 0 }, [[0, 13]]));
assert.equal(probe(0, { 36: 1 }), 0);
assert(!valid({ ...factory(), pins: [22] }));
console.log("Module checks OK");
