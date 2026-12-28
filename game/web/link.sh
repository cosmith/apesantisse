#!/bin/sh
# The linker for the browser build. The functions the game leaves undefined (host_*) come from the page: see host.js.
exec wasm-ld --allow-undefined "$@"
