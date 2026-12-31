# เอนจิน Fairy-Stockfish สำหรับเบราว์เซอร์

ระดับยากและเซียนใช้ [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) (GPLv3) คอมมิต `3ce52ddf10ba3be07a3a20be26fec0eebdd026f8` แก้ให้ทำงานเธรดเดียวแล้วคอมไพล์เป็น WebAssembly

สร้างใหม่เอง (ต้องมี Emscripten)

```sh
git clone https://github.com/fairy-stockfish/Fairy-Stockfish.git
cd Fairy-Stockfish && git checkout 3ce52ddf10ba3be07a3a20be26fec0eebdd026f8
git apply /path/to/Thai-Chess/fairy/single-thread-wasm.patch
cd src && sh /path/to/Thai-Chess/fairy/build_wasm.sh
cp fairy.js fairy.wasm /path/to/Thai-Chess/fairy/
cd /path/to/Thai-Chess && node build.js
```

`node build.js` จะรวมสองไฟล์นี้เป็น `fairy-engine.js` ที่หน้าเกมโหลด
