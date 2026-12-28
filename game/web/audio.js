// Sound: recorded music in two layers (base and danger), and the short synthesized notes of the sound effects.
// Same settings as the Mac host, native/audio.c.
import { cStringAt } from './memory.js';

const MUSIC_VOLUME = 0.5, EFFECTS_VOLUME = 2.2;
const OVERHANG = 0.5;          // each file runs half a second past both ends of its loop
const OPEN_CUTOFF = 20000, MUFFLED_CUTOFF = 700;
const FILES_IN_MEMORY = 6;
const WAVEFORMS = ['sine', 'square', 'triangle', 'sawtooth'];
const NOTHING = -1;

// The browser gives no context before a key or a click; until then we only remember what the game wants.
let context = null, filter, muffleGain, musicOut, effectsOut;
let muted = false, muffled = false, danger = 0;
let wantedTrack = NOTHING, wantedFade = 0.8;
let current = null;            // the music being played: { track, gain, dangerGain, sources, startedAt }
const tracks = [];             // { name, seconds, hasDanger }
const files = new Map();       // file -> promise of its decoded sound, the least recently used first

function slide(param, target, seconds) {
  param.cancelScheduledValues(context.currentTime);
  param.setTargetAtTime(target, context.currentTime, Math.max(0.01, seconds / 3));
}

async function download(file) {
  const response = await fetch(`assets/musique/${file}.mp3`);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}
function load(file) {
  let sound = files.get(file);
  if (sound) files.delete(file);
  else {
    sound = download(file);
    sound.catch(() => files.delete(file));     // no network: try again next time
  }
  files.set(file, sound);
  while (files.size > FILES_IN_MEMORY) files.delete(files.keys().next().value);
  return sound;
}
const loadBase = (track) => load(tracks[track].name + '_base');
const loadDanger = (track) => load(tracks[track].name + '_danger');

function fadeOut(music, seconds) {
  slide(music.gain.gain, 0, seconds);
  for (const source of music.sources) source.stop(context.currentTime + seconds * 2);
  setTimeout(() => music.gain.disconnect(), seconds * 2000 + 200);
}
// Starts a layer in step with the music, even when it arrives late.
function startLayer(music, sound, output) {
  const source = context.createBufferSource(), { seconds } = tracks[music.track];
  source.buffer = sound;
  source.loop = true;
  source.loopStart = OVERHANG;
  source.loopEnd = OVERHANG + seconds;
  source.connect(output);
  const at = Math.max(music.startedAt, context.currentTime + 0.03);
  source.start(at, OVERHANG + (at - music.startedAt) % seconds);
  music.sources.push(source);
}
async function startMusic(track, fade) {
  let base;
  try { base = await loadBase(track); } catch { return; }          // the game goes on without music
  if (wantedTrack !== track || current?.track === track) return;   // the game has changed its mind meanwhile
  const music = { track, gain: context.createGain(), dangerGain: context.createGain(), sources: [], startedAt: context.currentTime + 0.05 };
  music.gain.connect(filter);
  music.dangerGain.connect(music.gain);
  music.gain.gain.value = 0;
  music.dangerGain.gain.value = danger;
  if (current) fadeOut(current, fade);
  current = music;
  startLayer(music, base, music.gain);
  slide(music.gain.gain, 1, Math.min(fade, 0.5));
  if (!tracks[track].hasDanger) return;
  try {
    const sound = await loadDanger(track);
    if (current === music) startLayer(music, sound, music.dangerGain);
  } catch { /* the base is enough */ }
}

// Call it on every key and click: browsers only allow sound after one.
export function wakeAudio() {
  if (context) { if (context.state !== 'running' && !document.hidden) context.resume(); return; }
  try { context = new AudioContext(); } catch { return; }
  filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: muffled ? MUFFLED_CUTOFF : OPEN_CUTOFF });
  muffleGain = new GainNode(context, { gain: muffled ? 0.5 : 1 });
  musicOut = new GainNode(context, { gain: muted ? 0 : MUSIC_VOLUME });
  effectsOut = new GainNode(context, { gain: EFFECTS_VOLUME });
  filter.connect(muffleGain).connect(musicOut).connect(context.destination);
  effectsOut.connect(context.destination);
  context.resume();
  if (wantedTrack >= 0) startMusic(wantedTrack, wantedFade);
}
document.addEventListener('visibilitychange', () => {
  if (!context) return;
  if (document.hidden) context.suspend(); else context.resume();
});

function setMuffled(on) {
  muffled = on;
  if (!context) return;
  slide(filter.frequency, on ? MUFFLED_CUTOFF : OPEN_CUTOFF, 0.3);
  slide(muffleGain.gain, on ? 0.5 : 1, 0.3);
}

export const audioHost = {
  host_register_track: (name, seconds, hasDanger) => tracks.push({ name: cStringAt(name), seconds, hasDanger: !!hasDanger }) - 1,
  // change: how much the frequency moves by the end of the note, in Hz.
  host_play_note(frequency, duration, waveform, volume, change, delay) {
    if (!context) return;
    const start = context.currentTime + delay, end = start + duration;
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = WAVEFORMS[waveform];
    oscillator.frequency.setValueAtTime(frequency, start);
    if (change) oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency + change), end);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain).connect(effectsOut);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  },
  host_play_music(track, fade) {
    setMuffled(false);
    if (wantedTrack === track) return;
    wantedTrack = track;
    wantedFade = fade;
    danger = 0;
    if (!context) return;
    if (current) slide(current.dangerGain.gain, 0, 0.1);
    startMusic(track, fade);
  },
  host_stop_music(fade) {
    wantedTrack = NOTHING;
    if (current) { fadeOut(current, fade); current = null; }
  },
  // 0: base layer alone, 1: danger layer at full volume. It comes fast and goes slowly.
  host_set_danger(level) {
    if (level === danger) return;
    if (current) slide(current.dangerGain.gain, level, level > danger ? 0.5 : 2.5);
    danger = level;
  },
  host_muffle_music(on) { setMuffled(!!on); },
  host_preload_music(track) {
    if (!context) return;
    loadBase(track).catch(() => {});
    if (tracks[track].hasDanger) loadDanger(track).catch(() => {});
  },
  // Plays a track once, over the music, which comes back before the end.
  async host_play_jingle(track) {
    if (!context) return;
    let sound;
    try { sound = await loadBase(track); } catch { return; }
    const source = context.createBufferSource(), { seconds } = tracks[track], music = current;
    source.buffer = sound;
    source.connect(musicOut);
    source.start(context.currentTime + 0.02, OVERHANG, seconds);
    if (!music) return;
    slide(music.gain.gain, 0, 0.15);
    setTimeout(() => { if (current === music) slide(music.gain.gain, 1, 2.5); }, seconds * 600);
  },
  // Mutes the music and the jingles, not the sound effects.
  host_set_muted(on) { muted = !!on; if (context) slide(musicOut.gain, muted ? 0 : MUSIC_VOLUME, 0.2); },
};

// For test scripts.
export const audioState = () => ({
  context: context?.state, wanted: tracks[wantedTrack]?.name, playing: current && tracks[current.track].name,
  layers: current?.sources.length ?? 0, danger, muted,
});
