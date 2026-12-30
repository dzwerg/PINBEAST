#include "../engine.cpp"
#include <cassert>
#include <cmath>
#include <cstdio>
#include <initializer_list>

int main() {
  init(48000);
  for (int i = 0; i < 256; i++) {
    for (int c = 1; c <= 3; c++) {
      clearPins();
      connectPin(i, c);
      float src[16] = {}, dst[16] = {};
      src[i / 16] = 1;
      voice.matrix.sum(src, dst);
      float ohms = 2700 / dst[i % 16];
      assert(c == 3 ? std::abs(ohms - 68000) < .1
                    : std::abs(ohms - 2700) <= (c == 1 ? 135.01 : 27.01));
    }
  }
  reset();
  param(16, .01);
  param(17, .02);
  param(18, .03);
  param(19, 1);
  param(34, .04);
  param(35, 1);
  key(69, 1);
  for (int stage : {1, 2, 3, 4, 1}) {
    render(1);
    assert(voice.stage == stage);
    if (stage == 1 && voice.phase[0] > .9f)
      break;
    int i = 0;
    while (voice.stage == stage && ++i < 2200)
      render(1);
    assert(i < 2200);
  }
  reset();
  param(16, .01);
  param(18, .02);
  param(3, 1);
  param(23, 1);
  key(69, 1);
  connectPin(14, 2);
  int crossings = 0;
  float prev = 0;
  for (int i = 0; i < 48000; i++) {
    render(1);
    assert(buffer[1] == 0);
    if (prev < 0 && buffer[0] >= 0)
      crossings++;
    prev = buffer[0];
  }
  assert(std::abs(crossings - 440) <= 1);
  printf("Pins, repeat, stereo, A4 OK (%d crossings)\n", crossings);
}
