# The game's music

The notes are written by hand in the scores, and played with real recorded instruments by a small sampler in Python.

- `sky.py`, `worlds.py`: the ten worlds. `bosses.py`: the ten fights. `screens.py`: the map, the village, the magician, the ending, the fanfare.
- `composer.py`: chords, accompaniments, the seamless loop and the mix. `ROLE` gives the level aimed at for each role (melody, bass, drums…).
- `sampler.py`, `orchestra.py`: the sampler and the list of instruments.
- `export.py`: makes the mp3s of `game/assets/musique/` and prints the lines of `game/content/music.blood`.
- `inspect_audio.py`: a picture of the sound and some figures, to check a piece.

A melody is written `D4:.5 A4:.5 D5:1 r:2 | …` (note:length in beats, `r` for a rest, `!` for an accent, `|` between bars). The program refuses a bar that is too long or too short, and points out long notes outside the chord and notes too far from the recorded ones.

## Rendering the pieces again

```bash
pip install numpy scipy soundfile soxr pyloudnorm opencv-python-headless
git clone --depth 1 -b SFZ https://github.com/sgossner/VSCO-2-CE ~/samples/VSCO-2-CE
git clone --depth 1 https://github.com/sgossner/VCSL ~/samples/VCSL
bash render_all.sh && python3 export.py
```

`ffmpeg` is needed too. `SAMPLES=/another/folder` changes where the sound libraries are (11 GB in all).

## The sound libraries

VSCO 2 Community Edition and VCSL (Versilian), both under CC0 1.0: public domain, no credit required.
