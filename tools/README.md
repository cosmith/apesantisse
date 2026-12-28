# Tools

What made the game's pictures and music. None of it runs when the game is built: the results are in `game/assets/`, and most sources in `art/`.

- `pictures/key_out_sheet.py`: removes the green background of a generated sheet and lays it out on an even grid.
- `pictures/split_objects.py`: splits a transparent sheet into one file for each object.
- `pictures/make_seamless.py`: makes the left and right edges of a backdrop meet.
- `pictures/cliffs.py`: makes the cliffs from `art/objets/falaises/`.
- `propeller/`: the flying boat's propeller, rendered with Blender.
- `music/`: the scores and the sampler that plays them. See its [README](music/README.md).

After changing a picture, run `node game/scripts/pictures.mjs`: it measures the pictures again for the game.
