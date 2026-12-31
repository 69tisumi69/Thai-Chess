#!/bin/sh
SRCS="benchmark.cpp bitbase.cpp bitboard.cpp endgame.cpp engine.cpp evaluate.cpp main.cpp material.cpp misc.cpp movegen.cpp movepick.cpp pawns.cpp position.cpp psqt.cpp search.cpp thread.cpp timeman.cpp tt.cpp uci.cpp ucioption.cpp tune.cpp syzygy/tbprobe.cpp nnue/network.cpp nnue/nnue_accumulator.cpp nnue/nnue_misc.cpp partner.cpp parser.cpp piece.cpp variant.cpp xboard.cpp nnue/features/half_ka_v2_variants.cpp nnue/features/half_kp_shogi.cpp memory.cpp"
F="-O3 -std=c++17 -DNDEBUG -DNNUE_EMBEDDING_OFF -DUSE_POPCNT -DIS_64BIT -fno-exceptions $X"
mkdir -p o; for f in $SRCS; do echo $f; done | xargs -P 4 -I{} sh -c 'emcc '"$F"' -c {} -o o/$(basename {} .cpp).o' || exit 1
emcc -O3 o/*.o -o fairy.js -s MODULARIZE=1 -s EXPORT_NAME=FairyModule -s ENVIRONMENT=worker,node -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=64MB -s TOTAL_STACK=8MB -s EXPORTED_RUNTIME_METHODS=ccall -s FILESYSTEM=0 --no-entry
