#!/bin/sh
# Builds the browser game into game/build/web, a folder to serve as it is.
#   build.sh              compiles the game. Needs Blood 0.0.25 and wasm-ld (on a Mac: brew install lld).
#                         Also refreshes web/game.wasm: commit it when the game changes, for --prebuilt.
#   build.sh --prebuilt   uses web/game.wasm, for a machine without wasm-ld.
set -e
cd "$(dirname "$0")/.."
OUT=build/web
rm -rf "$OUT"
mkdir -p "$OUT"
if [ "$1" != "--prebuilt" ]; then
    BLOOD_WASM_LD="$PWD/web/link.sh" blood build . --target wasm32-unknown-unknown --emit cdylib --release -o web/game.wasm
fi
cp web/game.wasm web/index.html web/*.js "$OUT/"
cp -R fonts assets "$OUT/"
echo "Ready: game/$OUT"
