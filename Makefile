CXXW ?= clang++
web/engine.wasm: engine.cpp matrix.h
	$(CXXW) --target=wasm32-freestanding -O3 -nostdlib -ffreestanding -fno-exceptions -fno-rtti -Wl,--no-entry -std=c++17 -Wl,--export=reset,--export=init,--export=param,--export=key,--export=stick,--export=cc,--export=render,--export=connectPin,--export=clearPins -Wl,--strip-all $< -o $@
