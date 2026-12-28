"""The flying boat's propeller, seen from the side: it turns around its axis (horizontal), one frame for each step.

    pip install bpy pillow
    python3 tools/propeller/render.py all    # images/NN.png; "test" renders only four of them
    python3 tools/propeller/sheet.py         # the game's sheet, game/assets/objets/helice.webp
"""
import bpy, math, sys, os, numpy as np
from mathutils import Vector, Matrix
HERE=os.path.dirname(os.path.abspath(__file__)); FRAMES=24
bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
def linear(h): return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5)))+(1,)
def copper(name,a,b,c,scale):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']
    p.inputs['Metallic'].default_value=.45; p.inputs['Roughness'].default_value=.42
    co=t.nodes.new('ShaderNodeTexCoord'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=2
    r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[0].color=linear(a); r.color_ramp.elements[1].position=.66; r.color_ramp.elements[1].color=linear(c); e=r.color_ramp.elements.new(.5); e.color=linear(b)
    bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.12; bu.inputs['Distance'].default_value=.05
    t.links.new(co.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs['Fac'],r.inputs['Fac']); t.links.new(r.outputs['Color'],p.inputs['Base Color']); t.links.new(n.outputs['Fac'],bu.inputs['Height']); t.links.new(bu.outputs['Normal'],p.inputs['Normal']); return m
BLADE=copper('blade','#c4784a','#e0a066','#efc27c',2.0); HUB=copper('hub','#b8633f','#d07a50','#dd8f62',1.5); SHAFT=copper('shaft','#8a6a35','#b08a45','#c79f55',2)
def mesh_object(name,V,F,mat):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.update(); o=bpy.data.objects.new(name,me); scene.collection.objects.link(o); me.materials.append(mat)
    for p in me.polygons: p.use_smooth=True
    return o
def lathe(name,profile,mat,m=48):   # solid of revolution around X
    V=[(x,r*math.cos(2*math.pi*k/m),r*math.sin(2*math.pi*k/m)) for x,r in profile for k in range(m)]
    F=[(i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k) for i in range(len(profile)-1) for k in range(m)]
    return mesh_object(name,V,F,mat)
# the axis is X; the boat's bow is to the right (+X), the tip of the hub to the left
RADIUS=1.0
hub=lathe('hub',[(-.36+.27*(1-math.cos(a)),max(.001,.215*math.sin(a))) for a in np.linspace(0,math.pi/2,14)]+[(-.07,.25),(-.02,.262),(.16,.262),(.2,.24),(.22,.2),(.22,.001)],HUB)
shaft=lathe('shaft',[(.2,.001),(.2,.085),(1.5,.085),(1.5,.001)],SHAFT)
ring=lathe('ring',[(.30,.001),(.30,.12),(.32,.14),(.40,.14),(.42,.12),(.42,.001)],SHAFT)
def blade(k):
    nu,nv=26,18; V=[]
    for i in range(nu+1):
        u=i/nu; r=.16+(RADIUS-.16)*u
        w=.13+.27*math.sin(math.pi*min(1,u**1.05*.80))**1.2
        if u>.72: w*=math.sqrt(max(0,1-((u-.72)/.28)**2.3))
        pitch=math.radians(58-30*u)                     # the blade is twisted, so it shows from the side too
        for j in range(nv+1):
            s=-1+2*j/nv; c=s*w+.05*u                 # chord
            x=c*math.sin(pitch)+.05*u; y=c*math.cos(pitch); V.append((x,y,r))
    F=[(i*(nv+1)+j,i*(nv+1)+j+1,(i+1)*(nv+1)+j+1,(i+1)*(nv+1)+j) for i in range(nu) for j in range(nv)]
    o=mesh_object(f'blade{k}',V,F,BLADE); a=o.modifiers.new('e','SOLIDIFY'); a.thickness=.075; a.offset=0
    b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=3; s=o.modifiers.new('s','SUBSURF'); s.levels=1; s.render_levels=2
    o.matrix_world=Matrix.Rotation(k*2*math.pi/3,4,'X'); return o
blades=[blade(k) for k in range(3)]
W=bpy.data.worlds.new('w'); scene.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=linear('#e6e2ea'); W.node_tree.nodes['Background'].inputs[1].default_value=.75
def sun(d,f,c,t):
    l=bpy.data.lights.new('l','SUN'); l.energy=f; l.color=linear(c)[:3]; l.angle=t; o=bpy.data.objects.new('l',l); scene.collection.objects.link(o); o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler()
sun((.45,.8,-.9),3.2,'#fff0dc',.5); sun((-.7,.6,.1),.6,'#cfe0ff',1)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2.3; c=bpy.data.objects.new('c',cam); scene.collection.objects.link(c); scene.camera=c
c.location=(.22,-6,0); c.rotation_euler=(math.pi/2,0,0)      # exactly from the side, like the hull
scene.render.engine='CYCLES'; scene.cycles.device='CPU'; scene.cycles.samples=48; scene.cycles.use_denoising=True; scene.render.film_transparent=True; scene.view_settings.view_transform='Standard'
scene.render.resolution_x=scene.render.resolution_y=416; scene.render.image_settings.file_format='PNG'; scene.render.image_settings.color_mode='RGBA'
os.makedirs(HERE+'/images',exist_ok=True)
for n in ([0,6,12,18] if sys.argv[1]=='test' else range(FRAMES)):
    a=n*2*math.pi/3/FRAMES                                   # three identical blades: a third of a turn is enough to loop
    for k,o in enumerate(blades): o.matrix_world=Matrix.Rotation(k*2*math.pi/3+a,4,'X')
    scene.render.filepath=f'{HERE}/images/{n:02d}.png'; bpy.ops.render.render(write_still=True)
