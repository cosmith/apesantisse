#!/bin/sh
# Runs the tests of the game in a copy without the platform layer, so that they need neither raylib nor a C compiler.
# Extra arguments go to `blood test`.
set -e
cd "$(dirname "$0")/.."
COPY=$(mktemp -d)
trap 'rm -rf "$COPY"' EXIT
for layer in */; do
    case "$layer" in platform/ | lib/ | build/ | assets/) continue ;; esac
    if [ -n "$(find "$layer" -name '*.blood' -print -quit)" ]; then cp -R "$layer" "$COPY/$layer"; fi
done
mkdir "$COPY/platform"
echo 'fn main() {}' > "$COPY/platform/main.blood"
echo 'Package { name: "apesantisse", entry: "platform.main" }' > "$COPY/package.blood"
cd "$COPY"
blood test "$@"
