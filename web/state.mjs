export const sources = [
  "OSC 1",
  "OSC 2",
  "OSC 3",
  "Noise",
  "Ring Mod",
  "Filter",
  "Trapezoid",
  "VCA",
  "Spring",
  "Stick X",
  "Stick Y",
  "Pitch",
  "Gate",
  "Velocity",
  "Wheel",
  "Expression",
];
export const targets =
  "Pitch 1|Pitch 2|Pitch 3|Width 1|Width 2|Ring A|Ring B|Filter in|Cutoff|Reson.|Trigger|VCA in|VCA CV|Spring|Out L|Out R".split(
    "|",
  );
const toggle = ["Off", "On"],
  wave = ["Sine", "Tri", "Saw", "Pulse"];
export const specs = [
  ...Array.from({ length: 3 }, () => [
    ["Tune", -48, 48, 1],
    ["Fine", -1, 1],
    ["Wave", 0, 3, wave],
    ["Level", 0, 1],
  ]).flat(),
  ["Noise", 0, 1],
  ["Ring", 0, 1],
  ["Cutoff", 35, 17000, "log"],
  ["Res.", 0, 1],
  ["Attack", 0.002, 6, "log"],
  ["On", 0, 3],
  ["Decay", 0.005, 8, "log"],
  ["Level", 0, 1],
  ["Spring", 0, 1],
  ["Time", 0, 1],
  ["Bias", 0, 1],
  ["Master", 0, 1],
  ...Array(3).fill(["Width", 0.04, 0.96]),
  ...Array(2).fill(["Sync", 0, 1, toggle]),
  ...Array(3).fill(["Range", 0, 1, ["Audio", "Low"]]),
  ["Colour", 0, 1, ["White", "Pink"]],
  ["Mode", 0, 2, ["LP", "HP", "BP"]],
  ["Off", 0, 4],
  ["Repeat", 0, 1, toggle],
  ["Pan", -1, 1],
];
export function value(i, t) {
  const [, a, b, k] = specs[i];
  t = Math.max(0, Math.min(1, t));
  return k === "log"
    ? a * (b / a) ** t
    : k
      ? Math.round(a + (b - a) * t)
      : a + (b - a) * t;
}
export function fraction(i, v) {
  const [, a, b, k] = specs[i];
  return k === "log" ? Math.log(v / a) / Math.log(b / a) : (v - a) / (b - a);
}
export const names = [
  "Amber Lead",
  "Dock Bass",
  "Tin Bells",
  "Orbit Pulse",
  "Velvet Reed",
  "Rust Drone",
  "Coil Pluck",
  "Ghost Train",
  "Wire Choir",
  "Valve Bass",
  "Copper Gong",
  "Clock Relay",
  "Dust Flute",
  "Polar Saw",
  "Glass Wire",
  "Night Ferry",
  "Solar Brass",
  "Deep Shaft",
  "Steel Rain",
  "Motorik",
  "Soft Current",
  "Furnace",
  "Relay Click",
  "Cold Signal",
  "Transit",
  "Black Oil",
  "Alloy",
  "Telegraph",
  "Bamboo",
  "Crane",
  "Quartz",
  "Last Light",
];
export function factory(i = 0) {
  const j = i % 8,
    k = i >> 3;
  const p = [
    j === 1 ? -12 : 0,
    0,
    [2, 3, 0, 3, 1, 2, 2, 3][j],
    0.72,
    [7, -12, 19, 12, 0, 0, 24, 7][j] + k,
    0.08,
    k,
    0.37,
    k * 6 - 18,
    0,
    0,
    0.62,
    0.12,
    0.8,
    [1850, 640, 5200, 1250, 2200, 800, 4000, 1600][j] * (1 + k * 0.26),
    0.32 + k * 0.16,
    [0.014, 0.005, 0.002, 0.01, 0.14, 0.6, 0.003, 0.32][j],
    0.04,
    0.24 + k * 0.22,
    0.95,
    0.24 + j * 0.06,
    0.56,
    0,
    0.68,
    0.38,
    0.54,
    0.5,
    0,
    0,
    0,
    0,
    1,
    1,
    j === 7 ? 2 : 0,
    0.14,
    j === 3 ? 1 : 0,
    0,
  ];
  const pins = Array(256).fill(0);
  const pin = (r, c, color = 2) => (pins[16 * r + c] = color);
  if (j === 2 || j === 6) {
    pin(0, 5);
    pin(1, 6);
    pin(4, 7);
  } else {
    pin(0, 7);
    pin(1, 7, 1);
  }
  if (j === 4 || j === 7) pin(3, 7, 1);
  pin(5, 11);
  pin(6, 12);
  pin(7, 14);
  pin(7, 15);
  pin(7, 13, 1);
  pin(8, 14, 1);
  pin(8, 15, 1);
  pin(9, 8, 1);
  pin(10, 0, 3);
  pin(2, j === 3 ? 3 : 1, 3);
  pin(14, 8, 1);
  if (k) pin(6, 8, k === 1 ? 3 : 1);
  return { version: 1, p, pins, learn: {} };
}
export function valid(s) {
  return (
    s?.version === 1 &&
    Array.isArray(s.p) &&
    s.p.length === specs.length &&
    s.p.every((v, i) => {
      const [, a, b, k] = specs[i];
      return (
        Number.isFinite(v) &&
        v >= a &&
        v <= b &&
        (!k || k === "log" || Number.isInteger(v))
      );
    }) &&
    Array.isArray(s.pins) &&
    s.pins.length === 256 &&
    s.pins.every((c) => [0, 1, 2, 3].includes(c)) &&
    s.learn?.constructor === Object &&
    Object.entries(s.learn).every(
      ([c, i]) =>
        /^\d{1,3}$/.test(c) &&
        +c < 128 &&
        Number.isInteger(i) &&
        i >= 0 &&
        i < specs.length,
    )
  );
}
