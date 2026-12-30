import {
  sources,
  targets,
  specs,
  names,
  value,
  fraction,
  factory,
  valid,
} from "./state.mjs";
import { Engine, download } from "./audio.mjs";
const $ = (id) => document.getElementById(id),
  on = (id, f) => ($(id).onclick = f);
const engine = new Engine(),
  send = (d) => engine.send(d),
  status = (t) => ($("status").textContent = t);
let state = factory(),
  color = 2,
  learning = false,
  target = -1,
  recording = false,
  oct = 3,
  wheel = 0,
  expression = 1;
const knobs = [],
  pins = [],
  held = new Map();
function paint(i) {
  const el = knobs[i],
    v = state.p[i],
    k = specs[i][3];
  el.style.setProperty("--angle", -145 + 290 * fraction(i, v) + "deg");
  el.querySelector("b").textContent = Array.isArray(k)
    ? k[v]
    : k === 1 || v >= 10
      ? Math.round(v)
      : v.toFixed(v < 0.1 && v > 0 ? 3 : 2);
  el.setAttribute("aria-valuenow", v);
}
function change(i, v) {
  state.p[i] = v;
  paint(i);
  send({ param: [i, v] });
}
function refresh() {
  knobs.forEach((_, i) => paint(i));
  pins.forEach((el, i) => (el.dataset.c = state.pins[i]));
  send(state);
}
function group(title, ids, hue) {
  const box = document.createElement("article");
  box.innerHTML = "<h2>" + title + "</h2>";
  box.style.setProperty("--cap", hue);
  box.style.setProperty("--controls", ids.length);
  for (const i of ids) {
    const [name, a, b, k] = specs[i];
    const el = (knobs[i] = document.createElement("div"));
    el.className = "knob";
    el.tabIndex = 0;
    el.setAttribute("role", "slider");
    el.setAttribute("aria-label", title + " " + name);
    el.setAttribute("aria-valuemin", a);
    el.setAttribute("aria-valuemax", b);
    el.innerHTML = name + "<i></i><b></b>";
    let y, t, pointer;
    el.onpointerdown = (e) => {
      if (learning) {
        target = i;
        status("CC → " + title + " " + name);
        return;
      }
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      y = e.clientY;
      t = fraction(i, state.p[i]);
    };
    el.onpointermove = (e) => {
      if (pointer === e.pointerId && el.hasPointerCapture(pointer))
        change(i, value(i, t + (y - e.clientY) / (e.shiftKey ? 700 : 135)));
    };
    el.onpointerup = (e) => {
      if (
        pointer === e.pointerId &&
        Math.abs(y - e.clientY) < 4 &&
        Array.isArray(k)
      )
        change(i, (state.p[i] + 1) % (b + 1));
      pointer = null;
    };
    el.ondblclick = () => {
      if (!Array.isArray(k)) change(i, factory($("bank").selectedIndex).p[i]);
    };
    el.onkeydown = (e) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      change(
        i,
        value(
          i,
          fraction(i, state.p[i]) +
            (["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1) *
              (k && k !== "log" ? 1 / (b - a) : 0.01),
        ),
      );
    };
    box.append(el);
  }
  $("rack").append(box);
}
group("Oscillator 1", [0, 1, 2, 24, 29, 3], "#bf3726");
group("Oscillator 2", [4, 5, 6, 25, 30, 27, 7], "#186a98");
group("Oscillator 3", [8, 9, 10, 26, 31, 28, 11], "#29836a");
group("Noise / Ring / Filter", [12, 32, 13, 14, 15, 33], "#d4911c");
group("Trapezoid", [16, 17, 18, 34, 35, 19], "#933831");
group("Spring / VCA / Output", [20, 21, 22, 36, 23], "#44474a");
$("rack").insertAdjacentHTML(
  "beforeend",
  '<article class="meters"><div><h2>Monitor <span>L / R</span></h2><canvas width="600" height="210" id="scope"></canvas></div><div><h2>Joystick</h2><div id="xy"><i></i></div></div></article>',
);
const ctx = $("scope").getContext("2d");
let last = 0;
function scope(data) {
  if (performance.now() - last < 25) return;
  last = performance.now();
  ctx.clearRect(0, 0, 600, 210);
  for (let c = 1; c >= 0; c--) {
    ctx.strokeStyle = c ? "#e7ba62" : "#8af5bb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = c; i < data.length; i += 2)
      ctx.lineTo(((i - c) * 600) / (data.length - 2), 105 - data[i] * 120);
    ctx.stroke();
  }
}
const touches = new Map();
function joystick() {
  const [x, y] = Array.from(touches.values()).at(-1) || [0, 0];
  $("xy").firstChild.style.cssText =
    "left:" + (50 + x * 40) + "%;top:" + (50 - y * 40) + "%";
  send({ xy: [x, y] });
}
const xy = $("xy");
xy.onpointerdown = (e) => {
  xy.setPointerCapture(e.pointerId);
  xy.onpointermove(e);
};
xy.onpointermove = (e) => {
  if (!xy.hasPointerCapture(e.pointerId)) return;
  const r = xy.getBoundingClientRect(),
    axis = (v) => Math.min(1, Math.max(-1, (v - 0.5) * 2.5));
  touches.set(e.pointerId, [
    axis((e.clientX - r.left) / r.width),
    -axis((e.clientY - r.top) / r.height),
  ]);
  joystick();
};
xy.onlostpointercapture = (e) => {
  touches.delete(e.pointerId);
  joystick();
};
["2,7 kΩ ±5 %", "2,7 kΩ ±1 %", "68 kΩ"].forEach((name, i) => {
  const b = document.createElement("button");
  b.innerHTML = '<i data-c="' + (i + 1) + '"></i>' + name;
  b.onclick = () => {
    color = i + 1;
    for (const el of $("colors").children)
      el.classList.toggle("chosen", el === b);
  };
  $("colors").append(b);
  if (i === 1) b.click();
});
const board = $("board");
board.innerHTML =
  "<em>↓ →</em>" + targets.map((t) => "<em>" + t + "</em>").join("");
sources.forEach((src, r) => {
  const label = document.createElement("strong");
  label.textContent = src;
  board.append(label);
  targets.forEach((dst, c) => {
    const i = r * 16 + c,
      el = (pins[i] = document.createElement("button"));
    el.title = src + " → " + dst;
    el.setAttribute("aria-label", el.title);
    el.onpointerenter = () => {
      $("route").textContent = el.title;
    };
    el.onclick = () => {
      state.pins[i] = state.pins[i] === color ? 0 : color;
      refresh();
      el.onpointerenter();
    };
    board.append(el);
  });
});
on("wipe", () => {
  state.pins.fill(0);
  refresh();
});
on("sound", () => {
  specs.forEach((_, i) => {
    if (![3, 7, 11, 13, 19, 22, 23, 29, 30, 36].includes(i))
      state.p[i] = value(i, 0.1 + Math.random() * 0.8);
  });
  refresh();
});
on("patch", () => {
  const pins = (state.pins = factory(Math.floor(Math.random() * 8)).pins);
  for (const c of [0, 1, 2, 3, 4, 8, 9, 13])
    pins[16 * Math.floor(Math.random() * 16) + c] =
      c < 3 ? 3 : 1 + Math.floor(Math.random() * 3);
  refresh();
});
const bank = $("bank"),
  slot = () => "pinbeast1-" + bank.selectedIndex;
names.forEach((n, i) =>
  bank.add(new Option(String(i + 1).padStart(2, "0") + "  /  " + n)),
);
function restore(original = false) {
  state = factory(bank.selectedIndex);
  try {
    const saved = JSON.parse(localStorage.getItem(slot()));
    if (!original && valid(saved)) state = saved;
  } catch {}
  refresh();
  status(original ? "Werk geladen" : "Geladen");
}
bank.onchange = () => restore();
on("reset", () => restore(true));
on("save", () => {
  try {
    localStorage.setItem(slot(), JSON.stringify(state));
    status("Gespeichert");
  } catch {
    status("Speicher gesperrt");
  }
});
on("load", () => $("file").click());
$("file").onchange = async (e) => {
  try {
    const s = JSON.parse(await e.target.files[0].text());
    if (!valid(s)) throw Error();
    state = s;
    refresh();
    status("Importiert");
  } catch {
    status("Ungültige Datei");
  }
  e.target.value = "";
};
on("dump", () =>
  download(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
    "Pinbeast.json",
  ),
);
function play() {
  const note = Array.from(held.values()).at(-1);
  send({ key: note || [0, 0] });
  for (const el of $("keys").children)
    el.classList.toggle("active", +el.dataset.note === note?.[0]);
}
function press(id, n, v = 1) {
  held.delete(id);
  held.set(id, [n, v]);
  play();
}
function release(id) {
  const latest = Array.from(held.keys()).at(-1);
  if (held.delete(id) && latest === id) play();
}
function keyboard() {
  $("keys").replaceChildren();
  $("octave").textContent = "C" + oct;
  let w = 0;
  for (let i = 0; i < 25; i++) {
    const el = document.createElement("button"),
      n = (oct + 1) * 12 + i;
    el.dataset.note = n;
    if ([1, 3, 6, 8, 10].includes(i % 12)) {
      el.className = "black";
      el.style.left = (w * 100) / 15 + "%";
    } else w++;
    if (i % 12 === 0) el.textContent = "C" + (oct + i / 12);
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      press(e.pointerId, n);
    };
    el.onlostpointercapture = (e) => release(e.pointerId);
    $("keys").append(el);
  }
}
for (const [id, d] of [
  ["up", 1],
  ["down", -1],
])
  on(id, () => {
    panic();
    oct = Math.max(0, Math.min(7, oct + d));
    keyboard();
  });
window.onkeydown = (e) => {
  const i = "awsedftgzhujk".indexOf(e.key.toLowerCase());
  if (!e.repeat && !e.ctrlKey && !e.metaKey && i >= 0 && e.target !== bank)
    press(e.code, 12 * (oct + 1) + i);
};
window.onkeyup = (e) => release(e.code);
function panic() {
  held.clear();
  play();
  engine.send({ reset: true });
  refresh();
  send({ cc: [wheel, expression] });
  joystick();
  status("Stumm bis Note");
}
window.onblur = () => {
  held.clear();
  play();
};
on("panic", panic);
on("power", async () => {
  const b = $("power");
  b.disabled = true;
  try {
    if (engine.ctx?.state === "running" && engine.node) {
      if (recording) $("record").click();
      panic();
      await engine.ctx.suspend();
      b.textContent = "● Audio an";
      b.classList.remove("lit");
    } else {
      await engine.start(scope);
      refresh();
      joystick();
      send({ cc: [wheel, expression] });
      play();
      b.textContent = "● Audio aus";
      b.classList.add("lit");
      status("Audio aktiv");
    }
  } catch (e) {
    status("Audio-Fehler");
    console.error(e);
  }
  b.disabled = false;
});
on("record", () => {
  if (!engine.node || engine.ctx.state !== "running")
    return status("Audio starten");
  recording = !recording;
  send({ rec: recording });
  $("record").classList.toggle("lit", recording);
  $("record").textContent = recording ? "■ Stop" : "● WAV";
});
on("learn", () => {
  learning = !learning;
  target = -1;
  $("learn").classList.toggle("lit", learning);
  status(learning ? "Regler wählen" : "Bereit");
});
function message({ data: [cmd, n, v] }) {
  const op = cmd >> 4,
    id = "m" + (cmd & 15) + "-" + n;
  if (op === 9 && v) press(id, n, v / 127);
  if (op === 8 || (op === 9 && !v)) release(id);
  if (op !== 11) return;
  if (n === 123 || n === 120) return panic();
  if (n === 1) wheel = v / 127;
  if (n === 11) expression = v / 127;
  send({ cc: [wheel, expression] });
  if (learning && target >= 0) {
    state.learn[n] = target;
    $("learn").click();
    status("CC " + n + " gelernt");
  }
  const i = state.learn[n];
  if (Number.isInteger(i)) change(i, value(i, v / 127));
}
on("midi", async () => {
  try {
    const access = await navigator.requestMIDIAccess();
    access.onstatechange = () => {
      for (const input of access.inputs.values()) input.onmidimessage = message;
      status(access.inputs.size + " MIDI In");
    };
    access.onstatechange();
    $("midi").classList.add("lit");
  } catch {
    status("MIDI gesperrt");
  }
});
keyboard();
restore();

on("help", () => $("guide").showModal());
const root = document.documentElement;
function updateFullscreen() {
  const active = !!(
    document.fullscreenElement || document.webkitFullscreenElement
  );
  $("full").setAttribute("aria-pressed", String(active));
  $("full").textContent = active ? "Zurück" : "Vollbild";
}
for (const event of ["fullscreenchange", "webkitfullscreenchange"])
  document.addEventListener(event, updateFullscreen);
on("full", async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(
        document,
      );
    else
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    updateFullscreen();
  } catch {
    status("Vollbild nicht verfügbar");
  }
});
