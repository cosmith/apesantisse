"""Range les images de helice.py sur la feuille du jeu : 24 cases de 104 x 104, de gauche à droite."""
from PIL import Image; import os
ICI=os.path.dirname(os.path.abspath(__file__)); N,T=24,104
f=Image.new('RGBA',(N*T,T))
for n in range(N): f.paste(Image.open(f'{ICI}/images/{n:02d}.png').convert('RGBa').resize((T,T),Image.LANCZOS).convert('RGBA'),(n*T,0))
f.save(ICI+'/../../web/assets/objets/helice.webp',quality=92,method=6)
