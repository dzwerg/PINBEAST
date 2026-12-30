export function wav(chunks, rate) {
  const bytes = chunks.reduce((n, c) => n + c.length * 2, 0);
  const v = new DataView(new ArrayBuffer(44 + bytes));
  const word = (i, w) => v.setUint16(i, w, true),
    long = (i, w) => v.setUint32(i, w, true);
  const tag = (i, s) =>
    [...s].forEach((c, j) => v.setUint8(i + j, c.charCodeAt(0)));
  tag(0, "RIFF");
  long(4, 36 + bytes);
  tag(8, "WAVEfmt ");
  long(16, 16);
  word(20, 1);
  word(22, 2);
  long(24, rate);
  long(28, rate * 4);
  word(32, 4);
  word(34, 16);
  tag(36, "data");
  long(40, bytes);
  let i = 44;
  for (const c of chunks)
    for (const x of c) {
      v.setInt16(i, x * 32767, true);
      i += 2;
    }
  return new Blob([v], { type: "audio/wav" });
}
export function download(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export class Engine {
  send(d) {
    this.node?.port.postMessage(d);
  }
  async start(scope) {
    this.ctx ??= new AudioContext({ latencyHint: "interactive" });
    await this.ctx.resume();
    if (this.node) return;
    const [module] = await Promise.all([
      fetch("./engine.wasm")
        .then((r) => r.arrayBuffer())
        .then((b) => WebAssembly.compile(b)),
      this.ctx.audioWorklet.addModule("./worklet.js"),
    ]);
    const node = (this.node = new AudioWorkletNode(this.ctx, "pinbeast", {
      outputChannelCount: [2],
      processorOptions: { module },
    }));
    let chunks = [];
    node.port.onmessage = ({ data: { data, rec, done } }) => {
      if (done) {
        download(wav(chunks, this.ctx.sampleRate), "Pinbeast.wav");
        chunks = [];
        return;
      }
      if (rec) chunks.push(data);
      scope(data);
    };
    node.connect(this.ctx.destination);
  }
}
