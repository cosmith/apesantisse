#!/bin/sh
# Builds the desktop game: game/build/native/apesantisse, and Apesantisse.app next to it on a Mac.
# The first time, it also builds the libraries (raylib, libwebp) into game/lib.
# Needs Blood 0.0.25 (https://github.com/anomalyco/blood), git, cmake and a C compiler.
set -e
cd "$(dirname "$0")/.."
OUT=build/native
SOURCES=lib/sources
mkdir -p "$OUT" lib/include

if [ ! -f lib/libraylib.a ]; then
    [ -d $SOURCES/raylib ] || git clone -q --depth 1 --branch 5.5 https://github.com/raysan5/raylib $SOURCES/raylib
    cmake -S $SOURCES/raylib -B $SOURCES/raylib/b -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 \
        -DBUILD_EXAMPLES=OFF -DBUILD_SHARED_LIBS=OFF > $SOURCES/raylib.log
    cmake --build $SOURCES/raylib/b -j 4 >> $SOURCES/raylib.log
    cp $SOURCES/raylib/src/raylib.h $SOURCES/raylib/src/rlgl.h $SOURCES/raylib/src/raymath.h $SOURCES/raylib/src/external/stb_truetype.h lib/include/
    cp $SOURCES/raylib/b/raylib/libraylib.a lib/
fi
if [ ! -f lib/libwebpdecoder.a ]; then
    [ -d $SOURCES/libwebp ] || git clone -q --depth 1 --branch v1.5.0 https://github.com/webmproject/libwebp $SOURCES/libwebp
    cmake -S $SOURCES/libwebp -B $SOURCES/libwebp/b -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 -DBUILD_SHARED_LIBS=OFF \
        -DWEBP_BUILD_ANIM_UTILS=OFF -DWEBP_BUILD_CWEBP=OFF -DWEBP_BUILD_DWEBP=OFF -DWEBP_BUILD_GIF2WEBP=OFF -DWEBP_BUILD_IMG2WEBP=OFF \
        -DWEBP_BUILD_VWEBP=OFF -DWEBP_BUILD_WEBPINFO=OFF -DWEBP_BUILD_WEBPMUX=OFF -DWEBP_BUILD_EXTRAS=OFF > $SOURCES/libwebp.log
    cmake --build $SOURCES/libwebp/b -j 4 --target webpdecoder >> $SOURCES/libwebp.log
    mkdir -p lib/include/webp && cp $SOURCES/libwebp/src/webp/*.h lib/include/webp/
    cp $SOURCES/libwebp/b/libwebpdecoder.a lib/
fi
rm -rf $SOURCES

blood build platform.main --release -o "$OUT/apesantisse"

if [ "$(uname)" = Darwin ]; then
    APP="$OUT/Apesantisse.app"
    rm -rf "$APP"
    mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
    cp "$OUT/apesantisse" "$APP/Contents/MacOS/Apesantisse"
    cp native/Info.plist "$APP/Contents/"
    cp native/icon.icns "$APP/Contents/Resources/"
    cp -R assets "$APP/Contents/Resources/assets"
    cp -R fonts "$APP/Contents/Resources/fonts"
    codesign --force --deep -s - "$APP"
    echo "Ready: game/$APP"
else
    echo "Ready: game/$OUT/apesantisse"
fi
