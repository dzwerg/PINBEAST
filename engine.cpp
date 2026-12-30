#include "matrix.h"
// Single voice, fixed storage. All matrix edges delayed by one sample.
namespace beast {
float clamp(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
float sat(float x) { return x / __builtin_sqrtf(1 + x * x); }
float power(float x) {
  x = clamp(x, -16, 16);
  int i = int(__builtin_floorf(x));
  float t = x - i;
  return float(1 << (16 + i)) / 65536 *
         (1 + t * (.693147f + t * (.24023f + t * (.0555f + t * .01112f))));
}
float sine(float p) {
  float x = 4 * p - 2;
  float y = x * (__builtin_fabsf(x) - 2);
  return y * (.775f + .225f * __builtin_fabsf(y));
}
float blep(float p, float d) {
  if (p < d) {
    float t = p / d - 1;
    return -t * t;
  }
  if (p > 1 - d) {
    float t = (p - 1) / d + 1;
    return t * t;
  }
  return 0;
}
struct Spring {
  float buf[16384], ap[8], lp;
  int pos;
  float tick(float x, int len, float decay) {
    float y = buf[(pos - len) & 16383];
    for (float &z : ap) {
      float v = z - .61f * y;
      z = y + .61f * v;
      y = v;
    }
    lp += .46f * (y - lp);
    buf[pos] = sat(x + lp * decay);
    pos = (pos + 1) & 16383;
    return lp;
  }
};
struct Voice {
  Matrix matrix;
  int stage;
  float wheel, expression, trigger, right, dcR, pink[3];
  unsigned seed;
  float sr, p[40], s[16], phase[4], env, hold, gate, note, velocity, x, y, dc,
      volume;
  Spring a, b;
  void tick() {
    float m[16] = {};
    matrix.sum(s, m);
    bool sync = false;
    for (int i = 0; i < 3; i++) {
      float *k = p + 4 * i;
      float d =
          clamp(440 / sr *
                    power(((p[29 + i] ? -12.f : note) - 69 + k[0] + k[1]) / 12 +
                          2 * m[i]),
                .0000001f, .42f);
      if (i && sync && p[26 + i])
        phase[i] = 0;
      float t = phase[i] + d;
      if (!i)
        sync = t >= 1;
      phase[i] = t -= int(t);
      float pw = clamp(p[24 + i] + (i < 2 ? m[3 + i] * .45f : 0), .04f, .96f);
      float u = t + 1 - pw;
      u -= int(u);
      float wave = k[2] < .5f    ? sine(t)
                   : k[2] < 1.5f ? 1 - 4 * __builtin_fabsf(t - .5f)
                   : k[2] < 2.5f
                       ? 2 * t - 1 - blep(t, d)
                       : (t < pw ? 1.f : -1.f) + blep(t, d) - blep(u, d);
      float amp = clamp(k[3], 0, 1);
      s[i] = wave * amp;
    }
    seed = seed * 1664525u + 1013904223u;
    float n = float(seed >> 8) / 8388608 - 1;
    pink[0] = .99765f * pink[0] + n * .099046f;
    pink[1] = .963f * pink[1] + n * .2965164f;
    pink[2] = .57f * pink[2] + n * 1.0526913f;
    s[3] = (p[32] ? sat(.3f * (pink[0] + pink[1] + pink[2] + n * .1848f)) : n) *
           p[12];
    s[4] = sat(m[5]) * sat(m[6]) * p[13] * 2;
    // TPT state variable lowpass, polynomial approximation of tan(pi*f/fs).
    float f = clamp(p[14] * power(m[8] * 4) / sr, .0001f, .34f);
    float g = f * (3.14159f + f * f * (10.34f + f * f * 70));
    float r = 2 - 1.94f * clamp(p[15] + m[9], 0, 1);
    float v = (band + g * (sat(m[7]) - low)) / (1 + g * (g + r));
    float l = low + g * v;
    band = clamp(2 * v - band, -4, 4);
    low = clamp(2 * l - low, -4, 4);
    s[5] = sat(p[33] == 0 ? l : p[33] == 1 ? sat(m[7]) - r * v - l : v);
    float tr = matrix.wired[10] ? m[10] : gate;
    if (tr > .2f && trigger <= .2f)
      stage = 1;
    trigger = tr;
    if (stage == 1 && (env += 1 / (sr * p[16])) >= 1) {
      env = 1;
      stage = 2;
      hold = p[17] * sr;
    }
    if (stage == 2 && (p[35] || tr <= .2f) && --hold <= 0)
      stage = 3;
    if (stage == 3 && (env -= 1 / (sr * p[18])) <= 0) {
      stage = 4;
      env = 0;
      hold = p[34] * sr;
    }
    if (stage == 4 && --hold <= 0)
      stage = p[35] && tr > .2f ? 1 : 0;
    s[6] = env * p[19];
    s[7] = sat(m[11]) * clamp(m[12] + p[22], 0, 1);
    float decay = .3f + .68f * p[21];
    s[8] = p[20] * (a.tick(.6f * m[13], int(sr * .0371f), decay) +
                    b.tick(.6f * m[13], int(sr * .0523f), decay));
    s[9] = x;
    s[10] = y;
    s[11] = (note - 60) / 60;
    s[12] = gate;
    s[13] = velocity;
    s[14] = wheel;
    s[15] = expression;
    volume += (p[23] - volume) * .003f;
    float left = sat(m[14]), rr = sat(m[15]);
    dc += (left - dc) * 30 / sr;
    dcR += (rr - dcR) * 30 / sr;
    right = .85f * sat((rr - dcR) * volume * __builtin_sqrtf(1 + p[36]));
    output = .85f * sat((left - dc) * volume * __builtin_sqrtf(1 - p[36]));
  }
  float output, band, low;
};
} // namespace beast
static beast::Voice voice;
static float buffer[2048];
extern "C" {
void reset() {
  float rate = voice.sr;
  volatile unsigned char *bytes = reinterpret_cast<unsigned char *>(&voice);
  for (unsigned i = 0; i < sizeof(voice); ++i)
    bytes[i] = 0;
  voice.sr = rate;
  voice.note = 60;
}
float *init(float sr) {
  voice.sr = sr;
  voice.note = 60;
  return buffer;
}
void param(int i, float value) { voice.p[i] = value; }
void clearPins() { voice.matrix.clear(); }
void connectPin(int i, int c) { voice.matrix.pin(i, c); }
void key(float n, float vel) {
  voice.gate = vel > 0;
  if (vel) {
    voice.note = n;
    voice.velocity = vel;
    if (!voice.matrix.wired[10])
      voice.stage = 1;
  }
}
void stick(float x, float y) {
  voice.x = x;
  voice.y = y;
}
void cc(float w, float e) {
  voice.wheel = w;
  voice.expression = e;
}
void render(int n) {
  for (int i = 0; i < n; i++) {
    voice.tick();
    buffer[2 * i] = voice.output;
    buffer[2 * i + 1] = voice.right;
  }
}
}
