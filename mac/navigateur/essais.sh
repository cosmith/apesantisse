#!/bin/sh
# Lance les essais du jeu sans raylib ni partie en C, dans une copie à part. Il faut Blood 0.0.25.
set -e
cd "$(dirname "$0")/.."
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
mkdir "$D/bureau"
cp -R jeu "$D/jeu"
echo 'fn main() {}' > "$D/bureau/main.blood"
echo 'Package { name: "apesantisse", entry: "bureau.main" }' > "$D/package.blood"
cd "$D"
blood test
