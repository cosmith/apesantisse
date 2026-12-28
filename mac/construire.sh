#!/bin/sh
# Prépare les bibliothèques (raylib, libwebp), puis fabrique le jeu. À lancer depuis n'importe où.
#   mac/construire.sh            fabrique mac/sortie/apesantisse (et mac/sortie/Apesantisse.app sur un Mac)
# Il faut Blood 0.0.25 (https://github.com/anomalyco/blood), git, cmake et un compilateur C.
set -e
cd "$(dirname "$0")"
mkdir -p lib/sources sortie

if [ ! -f lib/libraylib.a ]; then
    [ -d lib/sources/raylib ] || git clone -q --depth 1 --branch 5.5 https://github.com/raysan5/raylib lib/sources/raylib
    cmake -S lib/sources/raylib -B lib/sources/raylib/b -DCMAKE_BUILD_TYPE=Release -DBUILD_EXAMPLES=OFF -DBUILD_SHARED_LIBS=OFF -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 > lib/sources/raylib.log
    cmake --build lib/sources/raylib/b -j 4 >> lib/sources/raylib.log
    cp lib/sources/raylib/b/raylib/libraylib.a lib/
    mkdir -p lib/include && cp lib/sources/raylib/src/raylib.h lib/sources/raylib/src/rlgl.h lib/sources/raylib/src/raymath.h lib/sources/raylib/src/external/stb_truetype.h lib/include/
fi
if [ ! -f lib/libwebpdecoder.a ]; then
    [ -d lib/sources/libwebp ] || git clone -q --depth 1 --branch v1.5.0 https://github.com/webmproject/libwebp lib/sources/libwebp
    cmake -S lib/sources/libwebp -B lib/sources/libwebp/b -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 \
        -DWEBP_BUILD_ANIM_UTILS=OFF -DWEBP_BUILD_CWEBP=OFF -DWEBP_BUILD_DWEBP=OFF -DWEBP_BUILD_GIF2WEBP=OFF -DWEBP_BUILD_IMG2WEBP=OFF \
        -DWEBP_BUILD_VWEBP=OFF -DWEBP_BUILD_WEBPINFO=OFF -DWEBP_BUILD_WEBPMUX=OFF -DWEBP_BUILD_EXTRAS=OFF > lib/sources/libwebp.log
    cmake --build lib/sources/libwebp/b -j 4 --target webpdecoder >> lib/sources/libwebp.log
    cp lib/sources/libwebp/b/libwebpdecoder.a lib/
    mkdir -p lib/include/webp && cp lib/sources/libwebp/src/webp/*.h lib/include/webp/
fi
# les sources ne servent plus
rm -rf lib/sources

blood build bureau.main --release -o sortie/apesantisse

if [ "$(uname)" = Darwin ]; then
    A=sortie/Apesantisse.app
    rm -rf "$A"
    mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
    cp sortie/apesantisse "$A/Contents/MacOS/Apesantisse"
    cp bureau/Info.plist "$A/Contents/"
    cp -R ../web/assets "$A/Contents/Resources/assets"
    cp -R polices "$A/Contents/Resources/polices"
    [ -f bureau/icone.icns ] && cp bureau/icone.icns "$A/Contents/Resources/"
    codesign --force --deep -s - "$A"
    echo "Prêt : mac/$A"
fi
