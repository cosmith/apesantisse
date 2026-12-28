// The page itself: its canvas, its hidden text field, and the message shown over the game.
export const SCREEN_W = 1920, SCREEN_H = 1080;
export const canvas = document.getElementById('game');
export const typingField = document.getElementById('typing');
export const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });

const message = document.getElementById('message');
export function showMessage(text) { message.textContent = text; message.hidden = false; }
export function hideMessage() { message.hidden = true; }
