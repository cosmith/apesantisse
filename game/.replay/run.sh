#!/bin/sh
# Temporary, for the refactoring: replays 240,540 recorded frames and compares everything drawn, heard and saved
# with the game as it was before. Takes about 20 s. Prints IDENTICAL, or the first frame that differs in each tape.
set -e
WHAT=${1:-txt}   # txt: the picture too. rules: only what the rules decide.
R=/tmp/claude-0/b/rejoue3
cd "$(dirname "$0")/.."
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
for d in app content core engine events levels model save screens systems ui; do cp -R $d "$W/"; done
rm -f "$W"/*/*_tests.blood
cp .replay/replay.blood "$W/app/replay.blood"
echo 'Package { name: "apesantisse", entry: "app.main", toolchain: "0.0.25" }' > "$W/package.blood"
cd "$W"
blood build app.main --release -o r 2>&1 | grep -v dbg_in_release | grep -v '^ok' || true
mkdir traces; printf "${EVERY:-0}" > every; ln -s $R/bandes bandes
ls bandes/ | sed 's/.txt//' | xargs -P 3 -n 1 ./r
ok=1
[ -n "$KEEP" ] && rm -rf "$KEEP" && cp -R traces "$KEEP"
for f in $R/t1/*.$WHAT; do
    n=$(basename "$f")
    if ! cmp -s "$f" "traces/$n"; then ok=0; echo "$n: $(cmp "$f" "traces/$n" 2>&1 | grep -o 'line [0-9]*' || echo 'missing or shorter')"; fi
done
[ $ok = 1 ] && echo "IDENTICAL" || exit 1
