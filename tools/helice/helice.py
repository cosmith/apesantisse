"""L'hélice du bateau volant, vue de côté : elle tourne autour de son axe (horizontal), une case par pas.
pip install bpy pillow, puis : python3 helice.py tout (images/NN.png), et python3 planche.py (la feuille du jeu, web/assets/objets/helice.webp)."""
import bpy, math, sys, os, numpy as np
from mathutils import Vector, Matrix
ICI=os.path.dirname(os.path.abspath(__file__)); N=24
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def lin(h): return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5)))+(1,)
def cuivre(nom,a,b,c,ech):
    m=bpy.data.materials.new(nom); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']
    p.inputs['Metallic'].default_value=.45; p.inputs['Roughness'].default_value=.42
    co=t.nodes.new('ShaderNodeTexCoord'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=ech; n.inputs['Detail'].default_value=2
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[0].color=lin(a); r.color_ramp.elements[1].position=.66; r.color_ramp.elements[1].color=lin(c); e=r.color_ramp.elements.new(.5); e.color=lin(b)
    bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.05
    t.links.new(co.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs['Fac'],r.inputs['Fac']); t.links.new(r.outputs['Color'],p.inputs['Base Color']); t.links.new(n.outputs['Fac'],bu.inputs['Height']); t.links.new(bu.outputs['Normal'],p.inputs['Normal']); return m
PALE=cuivre('pale','#c4784a','#e0a066','#efc27c',2.0); MOYEU=cuivre('moyeu','#b8633f','#d07a50','#dd8f62',1.5); ARBRE=cuivre('arbre','#8a6a35','#b08a45','#c79f55',2)
def objet(nom,V,F,mat):
    me=bpy.data.meshes.new(nom); me.from_pydata([tuple(v) for v in V],[],F); me.update(); o=bpy.data.objects.new(nom,me); S.collection.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth=True
    return o
def tour(nom,profil,mat,m=48):   # solide de révolution autour de X
    V=[(x,r*math.cos(2*math.pi*k/m),r*math.sin(2*math.pi*k/m)) for x,r in profil for k in range(m)]
    F=[(i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k) for i in range(len(profil)-1) for k in range(m)]
    return objet(nom,V,F,mat)
# l'axe est X ; l'avant du bateau est à droite (+X), le bout du moyeu à gauche
R=1.0
moyeu=tour('moyeu',[(-.36+.27*(1-math.cos(a)),max(.001,.215*math.sin(a))) for a in np.linspace(0,math.pi/2,14)]+[(-.07,.25),(-.02,.262),(.16,.262),(.2,.24),(.22,.2),(.22,.001)],MOYEU)
arbre=tour('arbre',[(.2,.001),(.2,.085),(1.5,.085),(1.5,.001)],ARBRE)
bague=tour('bague',[(.30,.001),(.30,.12),(.32,.14),(.40,.14),(.42,.12),(.42,.001)],ARBRE)
def pale(k):
    nu,nv=26,18; V=[]
    for i in range(nu+1):
        u=i/nu; r=.16+(R-.16)*u
        w=.13+.27*math.sin(math.pi*min(1,u**1.05*.80))**1.2
        if u>.72: w*=math.sqrt(max(0,1-((u-.72)/.28)**2.3))
        pas=math.radians(58-30*u)                     # la pale est vrillée : on la voit donc aussi de côté
        for j in range(nv+1):
            s=-1+2*j/nv; c=s*w+.05*u                 # corde
            x=c*math.sin(pas)+.05*u; y=c*math.cos(pas); V.append((x,y,r))
    F=[(i*(nv+1)+j,i*(nv+1)+j+1,(i+1)*(nv+1)+j+1,(i+1)*(nv+1)+j) for i in range(nu) for j in range(nv)]
    o=objet(f'pale{k}',V,F,PALE); a=o.modifiers.new('e','SOLIDIFY'); a.thickness=.075; a.offset=0
    b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=3; s=o.modifiers.new('s','SUBSURF'); s.levels=1; s.render_levels=2
    o.matrix_world=Matrix.Rotation(k*2*math.pi/3,4,'X'); return o
P=[pale(k) for k in range(3)]
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=lin('#e6e2ea'); W.node_tree.nodes['Background'].inputs[1].default_value=.75
def soleil(d,f,c,t):
    l=bpy.data.lights.new('l','SUN'); l.energy=f; l.color=lin(c)[:3]; l.angle=t; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
soleil((.45,.8,-.9),3.2,'#fff0dc',.5); soleil((-.7,.6,.1),.6,'#cfe0ff',1)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.3; c=bpy.data.objects.new('c',cam); S.collection.objects.link(c); S.camera=c
c.location=(.22,-6,0); c.rotation_euler=(math.pi/2,0,0)      # exactement de côté, comme la coque
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=48; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'
S.render.resolution_x=S.render.resolution_y=416; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
os.makedirs(ICI+'/images',exist_ok=True)
for n in ([0,6,12,18] if sys.argv[1]=='essai' else range(N)):
    a=n*2*math.pi/3/N                                   # trois pales pareilles : un tiers de tour suffit à boucler
    for k,o in enumerate(P): o.matrix_world=Matrix.Rotation(k*2*math.pi/3+a,4,'X')
    S.render.filepath=f'{ICI}/images/{n:02d}.png'; bpy.ops.render.render(write_still=True)
