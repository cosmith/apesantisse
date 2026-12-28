# Turns the rendered pieces into the game's files: mp3s that overflow by half a second on each side of the loop.
# Prints the lines of game/content/music.blood.
#   python3 export.py [../../game/assets/musique]
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyloudnorm, soundfile
from composer import SR

OUTPUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets/musique')
WORLDS = ['ciel', 'volcans', 'espace', 'sous_terre', 'mer', 'glace', 'jungle', 'chateau', 'bonbons', 'ville']
PIECES = WORLDS + ['boss_' + world for world in WORLDS] + ['carte', 'village', 'magicien', 'fin', 'victoire']
PLAYED_ONCE = 'victoire'
# Target loudness (LUFS).
QUIETER = dict(carte=-19, village=-21, magicien=-20, victoire=-15)
BASE, BASE_BOSS, DANGER, DANGER_BOSS = -17.8, -16.5, -19, -17.6
OVERFLOW = SR // 2
METER = pyloudnorm.Meter(SR)

def set_loudness(sound, target): return sound * 10 ** ((target - METER.integrated_loudness(sound)) / 20)

def write_mp3(name, sound, bitrate):
    silence = np.zeros((OVERFLOW, 2))
    before, after = (silence, silence) if name.startswith(PLAYED_ONCE) else (sound[-OVERFLOW:], sound[:OVERFLOW])
    sound = np.vstack([before, sound, after]); peak = np.abs(sound).max()
    if peak > .99: print(name, 'clipped, peak', round(peak, 2), file=sys.stderr)
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        soundfile.write(wav.name, np.clip(sound, -.99, .99), SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-c:a', 'libmp3lame', '-b:a', bitrate, '-ar', str(SR), f'{OUTPUT}/{name}.mp3'], check=True)

def export(piece):
    is_boss = piece.startswith('boss_'); danger = f'output/{piece}_danger.wav'; has_danger = os.path.exists(danger)
    base, _ = soundfile.read(f'output/{piece}_base.wav', always_2d=True)
    write_mp3(f'{piece}_base', set_loudness(base, QUIETER.get(piece, BASE_BOSS if is_boss else BASE)), '112k')
    if has_danger:
        layer, _ = soundfile.read(danger, always_2d=True); assert len(layer) == len(base), piece
        write_mp3(f'{piece}_danger', set_loudness(layer, DANGER_BOSS if is_boss else DANGER), '80k')
    return f'        Track {{ name: "{piece}", seconds: {float(f"{len(base) / SR:.5f}")}, has_danger_layer: {str(has_danger).lower()} }}'

os.makedirs(OUTPUT, exist_ok=True)
with ThreadPoolExecutor(4) as pool: print('\n'.join(pool.map(export, PIECES)))
