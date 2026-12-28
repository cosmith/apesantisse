// The saved game, kept by the browser.
import { bytesAt, cStringAt, textAt } from './memory.js';

const PREFIX = 'apesantisse-blood-';
// The first version of the game, written in JavaScript, saved under this key at the same address.
const LEGACY_FILE = 'ancienne.json', LEGACY_KEY = 'apesantisse-partie';

export const storageHost = {
  host_write_file(name, address, size) {
    try { localStorage.setItem(PREFIX + cStringAt(name), textAt(address, size)); return 1; } catch { return 0; }
  },
  // Returns how many bytes were read, -1 when there is no such file.
  host_read_file(name, address, size) {
    const file = cStringAt(name);
    let text = null;
    try { text = localStorage.getItem(file === LEGACY_FILE ? LEGACY_KEY : PREFIX + file); } catch { /* storage is refused */ }
    if (text === null) return -1;
    const data = new TextEncoder().encode(text).subarray(0, size);
    bytesAt(address, size).set(data);
    return data.length;
  },
};
