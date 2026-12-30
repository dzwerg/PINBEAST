struct Matrix {
  struct Edge {
    int src, dst;
    float gain;
  } edges[256];
  int count;
  bool wired[16];
  void clear() {
    count = 0;
    for (auto &w : wired)
      w = false;
  }
  void pin(int i, int color) {
    if (!color || count >= 256 || unsigned(i) >= 256)
      return;
    float err = ((i * 137 + 59) % 257 - 128) / 128.f;
    float resistance =
        color == 3 ? 68000 : 2700 * (1 + err * (color == 1 ? .05f : .01f));
    edges[count++] = {i / 16, i % 16, 2700 / resistance};
    wired[i % 16] = true;
  }
  void sum(const float *s, float *m) {
    for (int i = 0; i < count; i++) {
      auto e = edges[i];
      m[e.dst] += s[e.src] * e.gain;
    }
  }
};
