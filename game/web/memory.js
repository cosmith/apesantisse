// Reading and writing the memory of the game, which lives in WebAssembly.
let exports = null;
export function useMemoryOf(wasmExports) { exports = wasmExports; }

// A view is only good until the game runs again: its memory can grow, and move.
export const bytesAt = (address, count) => new Uint8Array(exports.memory.buffer, address >>> 0, count);
export const floatsAt = (address, count) => new Float32Array(exports.memory.buffer, address >>> 0, count);
export const intsAt = (address, count) => new Int32Array(exports.memory.buffer, address >>> 0, count);
export const wordsAt = (address, count) => new Uint32Array(exports.memory.buffer, address >>> 0, count);
export const textAt = (address, count) => new TextDecoder().decode(bytesAt(address, count));
// A text that ends with a zero, as in C.
export function cStringAt(address) {
  const memory = new Uint8Array(exports.memory.buffer), start = address >>> 0;
  return new TextDecoder().decode(memory.subarray(start, memory.indexOf(0, start)));
}
