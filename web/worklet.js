class Instrument extends AudioWorkletProcessor {
  constructor({ processorOptions: { module } }) {
    super();
    const e = (this.e = new WebAssembly.Instance(module).exports);
    this.buf = new Float32Array(e.memory.buffer, e.init(sampleRate), 2048);
    this.frame = 0;
    this.port.onmessage = ({ data: d }) => {
      if (d.reset) {
        this.muted = true;
        e.reset();
      } else if (d.p) {
        d.p.forEach((v, i) => e.param(i, v));
        e.clearPins();
        d.pins.forEach((c, i) => {
          if (c) e.connectPin(i, c);
        });
      } else if (d.rec !== undefined) {
        this.rec = d.rec;
        if (!d.rec) this.port.postMessage({ done: true });
      } else if (d.key) {
        if (d.key[1]) this.muted = false;
        e.key(...d.key);
      } else if (d.xy) e.stick(...d.xy);
      else if (d.cc) e.cc(...d.cc);
      else if (d.param) e.param(...d.param);
    };
  }
  process(_, [[l, r]]) {
    const n = l.length;
    if (this.muted) this.buf.fill(0, 0, n * 2);
    else this.e.render(n);
    for (let i = 0; i < n; i++) {
      l[i] = this.buf[i * 2];
      r[i] = this.buf[i * 2 + 1];
    }
    if (this.rec || this.frame++ % 12 === 0) {
      const data = this.buf.slice(0, n * 2);
      this.port.postMessage({ data, rec: this.rec }, [data.buffer]);
    }
    return true;
  }
}
registerProcessor("pinbeast", Instrument);
