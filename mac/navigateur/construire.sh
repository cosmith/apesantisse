#!/bin/sh
# Fabrique le jeu pour le navigateur, dans mac/sortie/web : un dossier à servir tel quel.
# Garde aussi une copie dans navigateur/jeu.wasm, pour --deja : la mettre dans le commit quand le jeu change.
# Il faut Blood 0.0.25 et clang avec wasm-ld (sur un Mac : brew install llvm lld).
set -e
cd "$(dirname "$0")/.."
S=sortie/web
mkdir -p $S/polices
if [ "$1" = "--deja" ]; then cp navigateur/jeu.wasm $S/jeu.wasm   # jeu.wasm déjà fabriqué ailleurs
else BLOOD_WASM_LD="$PWD/navigateur/lie.sh" blood build . --target wasm32-unknown-unknown --emit cdylib --release -o $S/jeu.wasm; cp $S/jeu.wasm navigateur/jeu.wasm; fi
cp navigateur/index.html navigateur/pont.js navigateur/son.js $S/
cp polices/*.ttf $S/polices/
rm -rf $S/assets && cp -R ../web/assets $S/assets
echo "Prêt : mac/$S"
