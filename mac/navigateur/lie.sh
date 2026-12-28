#!/bin/sh
# L'éditeur de liens pour le navigateur : ce que le jeu demande au dehors (les « ap_… ») est donné par la page, dans pont.js.
exec wasm-ld --allow-undefined "$@"
