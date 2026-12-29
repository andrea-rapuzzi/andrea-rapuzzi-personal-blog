# Renderizza la pila di libri con Blender (Cycles). Istruzioni nel README.
import bpy,json,math,sys,random,os
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__))
B=json.load(open(os.path.join(HERE,'../../src/data/books.json'))); RES=int(sys.argv[1]); SPP=int(sys.argv[2]); OUT=os.path.abspath(sys.argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def N(t,ty,**k):
    n=t.nodes.new(ty)
    for a,v in k.items():
        if a in n.inputs: n.inputs[a].default_value=v
        else: setattr(n,a,v)
    return n
def mix(t,fac,a,b,mode='MIX'):
    n=t.nodes.new('ShaderNodeMixRGB'); n.blend_type=mode
    for s,v in zip(n.inputs,(fac,a,b)):
        if hasattr(v,'is_output'): t.links.new(v,s)
        else: s.default_value=v
    return n.outputs[0]
def ramp(t,src,a,b):
    n=N(t,'ShaderNodeMapRange'); n.inputs['From Min'].default_value=a; n.inputs['From Max'].default_value=b
    t.links.new(src,n.inputs['Value']); return n.outputs[0]
def math_(t,op,a,b):
    n=N(t,'ShaderNodeMath'); n.operation=op
    for s,v in zip(n.inputs,(a,b)):
        if hasattr(v,'is_output'): t.links.new(v,s)
        else: s.default_value=v
    return n.outputs[0]
def cover_mat(k,spine,seed):
    m=bpy.data.materials.new(k['id']+str(spine)); m.use_nodes=True; t=m.node_tree; L=t.links
    p=t.nodes['Principled BSDF']; hard=k['kind']=='hard'
    co=N(t,'ShaderNodeTexCoord').outputs['Object']
    mp=N(t,'ShaderNodeMapping'); L.new(co,mp.inputs[0]); mp.inputs['Location'].default_value=(seed*3.1,seed*1.7,seed)
    big=N(t,'ShaderNodeTexNoise',Scale=.35,Detail=5); L.new(mp.outputs[0],big.inputs['Vector'])
    fine=N(t,'ShaderNodeTexNoise',Scale=6,Detail=8,Roughness=.7); L.new(mp.outputs[0],fine.inputs['Vector'])
    base=lin(k['color']); dark=tuple(x*.72 for x in base[:3])+(1,); lite=tuple(min(1,x*.45+.42) for x in base[:3])+(1,)
    c=mix(t,ramp(t,big.outputs[0],.3,.7),dark,base)
    # bordi consumati: dove la normale smussata si stacca da quella vera
    bv=N(t,'ShaderNodeBevel',samples=6); bv.inputs['Radius'].default_value=.07 if hard else .09
    g=N(t,'ShaderNodeNewGeometry'); d=N(t,'ShaderNodeVectorMath',operation='DOT_PRODUCT')
    L.new(bv.outputs[0],d.inputs[0]); L.new(g.outputs['Normal'],d.inputs[1])
    e=ramp(t,d.outputs['Value'],.995,.85); w=math_(t,'MULTIPLY',e,ramp(t,fine.outputs[0],.42,.62))
    c=mix(t,math_(t,'MULTIPLY',w,.3 if hard else .5),c,lite)
    height=math_(t,'MULTIPLY',fine.outputs[0],.25 if hard else .12)
    if hard:
        wx=N(t,'ShaderNodeTexWave',bands_direction='X',Scale=5.5,Distortion=.6); wz=N(t,'ShaderNodeTexWave',bands_direction='Z',Scale=5.5,Distortion=.6)
        L.new(co,wx.inputs['Vector']); L.new(co,wz.inputs['Vector'])
        weave=math_(t,'MULTIPLY',wx.outputs[1],wz.outputs[1]); height=math_(t,'ADD',height,weave)
        c=mix(t,math_(t,'MULTIPLY',weave,.16),c,lite)
    if spine:
        uv=N(t,'ShaderNodeTexCoord').outputs['UV']; im=N(t,'ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.join(HERE,'.art',k['id']+'.png')); im.extension='CLIP'
        L.new(uv,im.inputs[0]); a=im.outputs['Alpha']
        a=math_(t,'MULTIPLY',a,ramp(t,fine.outputs[0],.27,.36))
        if k.get('creases'):
            sx=N(t,'ShaderNodeSeparateXYZ'); L.new(co,sx.inputs[0])
            r=random.Random(seed); tot=None
            wob=math_(t,'MULTIPLY',math_(t,'SUBTRACT',big.outputs[0],.5),.35)
            zz=math_(t,'ADD',sx.outputs['Z'],wob)
            for i in range(k['creases']):
                z=k['T']*(i+1)/(k['creases']+1)+r.uniform(-.25,.25)
                ln=ramp(t,math_(t,'ABSOLUTE',math_(t,'SUBTRACT',zz,z),0),.035,.0)
                tot=ln if tot is None else math_(t,'MAXIMUM',tot,ln)
            cr=math_(t,'MULTIPLY',tot,ramp(t,big.outputs[0],.38,.6))
            height=math_(t,'SUBTRACT',height,math_(t,'MULTIPLY',cr,.7))
            c=mix(t,math_(t,'MULTIPLY',cr,.3),c,lite); a=math_(t,'MULTIPLY',a,math_(t,'SUBTRACT',1,math_(t,'MULTIPLY',cr,.35)))
        c=mix(t,a,c,lin(k['ink']))
        if k.get('foil'): L.new(math_(t,'MULTIPLY',a,.75),p.inputs['Metallic'])
        ro=math_(t,'SUBTRACT',.85 if hard else .48,math_(t,'MULTIPLY',a,.45 if k.get('foil') else 0)); L.new(ro,p.inputs['Roughness'])
        height=math_(t,'SUBTRACT',height,math_(t,'MULTIPLY',a,.5 if k.get('foil') else 0))
    else: p.inputs['Roughness'].default_value=.85 if hard else .48
    if hard: p.inputs['Sheen Weight'].default_value=.25
    bp=N(t,'ShaderNodeBump',Strength=.35 if hard else .22,Distance=.05); L.new(height,bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal'])
    L.new(c,p.inputs['Base Color']); return m
def page_mat(seed):
    m=bpy.data.materials.new('pages'); m.use_nodes=True; t=m.node_tree; L=t.links; p=t.nodes['Principled BSDF']
    co=N(t,'ShaderNodeTexCoord').outputs['Object']; mp=N(t,'ShaderNodeMapping'); L.new(co,mp.inputs[0]); mp.inputs['Scale'].default_value=(.25,.25,26); mp.inputs['Location'].default_value=(seed,seed,seed)
    n=N(t,'ShaderNodeTexNoise',Scale=1,Detail=3); L.new(mp.outputs[0],n.inputs['Vector'])
    L.new(mix(t,ramp(t,n.outputs[0],.32,.6),lin('#a8977a'),lin('#ece1c8')),p.inputs['Base Color']); p.inputs['Roughness'].default_value=.95
    bp=N(t,'ShaderNodeBump',Strength=.6,Distance=.04); L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],p.inputs['Normal']); return m
def book(k,z0,i):
    L,T,D=k['L'],k['T'],k['D']; hard=k['kind']=='hard'
    if hard:
        th=.26; b=.75; n=18; arc=[(b*(1-math.sin(math.pi*j/n))**1.0*1.0+0, T-.05-(T-.1)*j/n) for j in range(n+1)]
        # dorso tondo: ellisse schiacciata
        arc=[(b-b*math.sqrt(max(0,1-((2*j/n)-1)**2*.86))+.0, T-.05-(T-.1)*j/n) for j in range(n+1)]
        g=[(D,T),(1.15,T),(.98,T-.03),(.84,T-.11),(.68,T-.09)]
        P=g+arc+[(y,T-z) for y,z in reversed(g)]; s0=len(g); s1=s0+n
    else:
        th=.05; r=.13; n=6
        c1=[(r-r*math.sin(a),T-r+r*math.cos(a)) for a in [math.pi/2*j/n for j in range(n+1)]]
        mid=[(-.05*math.sin(math.pi*j/8),T-r-(T-2*r)*j/8) for j in range(1,8)]
        P=[(D,T)]+c1+mid+[(y,T-z) for y,z in reversed(c1)]+[(D,0)]; s0=1; s1=len(P)-2
    m=len(P); I=[]
    for j in range(m):
        a=Vector(P[max(0,j-1)]); c=Vector(P[min(m-1,j+1)]); d=(c-a).normalized(); I.append((P[j][0]-d.y*th*1.0,P[j][1]+d.x*th) )
    # la normale interna punta verso le pagine
    cy,cz=D/2,T/2
    if (Vector(I[m//2])-Vector((cy,cz))).length>(Vector(P[m//2])-Vector((cy,cz))).length:
        I=[(2*P[j][0]-I[j][0],2*P[j][1]-I[j][1]) for j in range(m)]
    V=[];F=[];mi=[]; arcL=[0]
    for j in range(1,m): arcL.append(arcL[-1]+(Vector(P[j])-Vector(P[j-1])).length)
    for x in(-L/2,L/2):
        V+=[(x,y,z) for y,z in P]+[(x,y,z) for y,z in I]
    q=2*m; uv=[]
    A0,A1=arcL[s0],arcL[s1]
    def vv(j): return 1-(arcL[j]-A0)/(A1-A0)
    for j in range(m-1):
        F.append((j,j+1,q+j+1,q+j)); sp=s0<=j<s1; mi.append(1 if sp else 0); uv.append([(0,vv(j)),(0,vv(j+1)),(1,vv(j+1)),(1,vv(j))])
        F.append((m+j+1,m+j,q+m+j,q+m+j+1)); mi.append(0); uv.append([(-1,-1)]*4)
        F.append((j+1,j,m+j,m+j+1)); mi.append(0); uv.append([(-1,-1)]*4)
        F.append((q+j,q+j+1,q+m+j+1,q+m+j)); mi.append(0); uv.append([(-1,-1)]*4)
    for j,fl in((0,0),(m-1,1)):
        f=(j,q+j,q+m+j,m+j); F.append(f if not fl else f[::-1]); mi.append(0); uv.append([(-1,-1)]*4)
    me=bpy.data.meshes.new(k['id']); me.from_pydata(V,[],F); me.materials.append(cover_mat(k,False,i)); me.materials.append(cover_mat(k,True,i))
    ul=me.uv_layers.new()
    for f,mm,u in zip(me.polygons,mi,uv):
        f.material_index=mm; f.use_smooth=True
        for li,c in zip(f.loop_indices,u): ul.data[li].uv=c
    o=bpy.data.objects.new(k['id'],me); S.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    md=o.modifiers.new('b','BEVEL'); md.width=.05 if hard else .015; md.segments=3; md.limit_method='ANGLE'; md.angle_limit=math.radians(50)
    me.set_sharp_from_angle(angle=math.radians(50))
    ins=.32 if hard else .04; y0=.3 if hard else .1
    bpy.ops.mesh.primitive_cube_add(size=1); pg=bpy.context.object; pg.scale=(L-2*ins,D-ins-y0,T-2*th-.0); bpy.ops.object.transform_apply(location=False,rotation=False)
    pg.location=(0,(D-ins+y0)/2,T/2); pg.data.materials.append(page_mat(i*7)); pg.parent=o
    o.location=(k['x'],0,z0); o.rotation_euler=(0,0,math.radians(k['rot']))
    # ruota intorno al centro del libro, non al dorso
    c=Vector((0,D/2)); a=math.radians(k['rot']); o.location.x+=c.y*math.sin(a); o.location.y+=c.y*(1-math.cos(a))+ (i%3)*.18
    return o
z=0; 
for i,k in enumerate(B):
    book(k,z,i); z+=k['T']+.015
bpy.ops.mesh.primitive_plane_add(size=300); fl=bpy.context.object; fl.is_shadow_catcher=True
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.23,.25,.42,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
def area(loc,tgt,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-26,-52,52),(0,0,z*.45),24,62000,(1,.93,.82))
area((45,-30,18),(0,0,z*.4),30,9000,(.72,.8,1))
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam
el=math.radians(11); dist=130; tg=Vector((0,0,z*.5+.25)); cam.location=tg+Vector((0,-dist*math.cos(el),dist*math.sin(el))); cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); cd.lens=35
W,H=25.4,z+4.6; cd.sensor_width=36; cd.lens=36*dist/W*.985
S.render.resolution_x=RES; S.render.resolution_y=round(RES*H/W); S.render.film_transparent=True
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.device='CPU'
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=.0
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=OUT
bpy.ops.render.render(write_still=True)
# L'ombra arriva al bordo dell'immagine: va sfumata, altrimenti si vede il taglio.
# I libri (alfa pieno) restano intatti.
def soften(path):
    import numpy as np
    im=bpy.data.images.load(path); w_,h_=im.size; px=np.empty(w_*h_*4,'f4'); im.pixels.foreach_get(px); px=px.reshape(h_,w_,4)
    x=np.linspace(0,1,w_); f=np.clip(np.minimum(x,1-x)/.09,0,1); f=f*f*(3-2*f)
    a=px[...,3]; px[...,3]=np.where(a>.9,a,a*f[None,:]); im.pixels.foreach_set(px.ravel()); im.filepath_raw=path; im.file_format='PNG'; im.save()
soften(OUT)
