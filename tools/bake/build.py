import bpy,bmesh,math,sys
from mathutils import Vector
from plan import *
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.render.threads_mode='AUTO';s.cycles.use_denoising=True;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.004,.005,.012,1);return s
def mat(name,col,rough=.9,spec=.1,emit=None,st=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Specular IOR Level'].default_value=spec
    if emit:b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=st
    return m
def mesh(name,quads,m):
    me=bpy.data.meshes.new(name);v=[];f=[]
    for q in quads:f.append(tuple(range(len(v),len(v)+len(q))));v+=q
    me.from_pydata(v,[],f);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);me.materials.append(m);return o
def edges(l):
    for ring in [l['p']]+([l['h']] if 'h' in l else []):
        for k in range(len(ring)):yield Vector(ring[k]),Vector(ring[(k+1)%len(ring)])
def doors(i,a,b):
    out=[];o=i*ADV
    for x0,x1,y in P:
        for x in(x0,x1):
            A=a+Vector((o,0));B=b+Vector((o,0));d=B-A;ln=d.length
            if abs(d.y)<.1:continue
            t=(y-A.y)/d.y
            if 0<t<1 and abs(A.x+d.x*t-x)<1.0:out.append((t*ln-DW/2,t*ln+DW/2))
    return sorted(out)
def inward(l,a,b):
    d=(b-a).normalized();n=Vector((-d.y,d.x));hole='h' in l and a in [Vector(q) for q in l['h']] and b in [Vector(q) for q in l['h']]
    def area(r):return sum(r[k][0]*r[(k+1)%len(r)][1]-r[(k+1)%len(r)][0]*r[k][1] for k in range(len(r)))
    r=l['h'] if hole else l['p'];s=1 if area(r)>0 else -1
    return n*(-s if hole else s)
def strip_mat(l,o):
    m=bpy.data.materials.new('strip');m.use_nodes=True;n=m.node_tree;n.nodes.clear();out=n.nodes.new('ShaderNodeOutputMaterial');e=n.nodes.new('ShaderNodeEmission');g=n.nodes.new('ShaderNodeNewGeometry');s=n.nodes.new('ShaderNodeSeparateXYZ');mr=n.nodes.new('ShaderNodeMapRange');mx=n.nodes.new('ShaderNodeMix');mx.data_type='RGBA'
    mr.inputs[1].default_value=o;mr.inputs[2].default_value=o+22;mx.inputs[6].default_value=(*l['a'],1);mx.inputs[7].default_value=(*l['b'],1)
    n.links.new(g.outputs['Position'],s.inputs[0]);n.links.new(s.outputs[0],mr.inputs[0]);n.links.new(mr.outputs[0],mx.inputs[0]);n.links.new(mx.outputs[2],e.inputs[0]);e.inputs[1].default_value=l.get('pow',16);n.links.new(e.outputs[0],out.inputs[0]);return m
def letter(i,wall,floor):
    l=L[i];o=i*ADV;Wq=[];Sq=[]
    for a,b in edges(l):
        d=(b-a);ln=d.length;d=d/ln;n=inward(l,a,b);at=0;segs=[]
        for u,v in doors(i,a,b):segs.append((at,u,0));segs.append((u,v,DH));at=v
        segs.append((at,ln,0))
        P2=lambda t,z,k=0:(a.x+d.x*t+n.x*k+o,a.y+d.y*t+n.y*k,z)
        for u,v,z in segs:
            z0=z or .0
            Wq.append([P2(u,z0 if z else .16),P2(v,z0 if z else .16),P2(v,H),P2(u,H)])
            if not z:Sq.append([P2(u,.0,-.03),P2(v,.0,-.03),P2(v,.16,-.03),P2(u,.16,-.03)])
    from mathutils.geometry import tessellate_polygon
    rings=[[Vector((x+o,y,0)) for x,y in l['p']]]+([[Vector((x+o,y,0)) for x,y in l['h']]] if 'h' in l else [])
    flat=[v for r in rings for v in r];tri=[[tuple(flat[k]) for k in t] for t in tessellate_polygon(rings)]
    return mesh(f'wall{i}',Wq,wall),mesh(f'floor{i}',tri,floor),mesh(f'strip{i}',Sq,strip_mat(l,o))
def cam(pos,look,fov=40,roll=0):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(fov);o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(look)-Vector(pos)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def shot(path,w=960,h=540,spp=48):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=spp;s.render.image_settings.file_format='JPEG';s.render.filepath=path;bpy.ops.render.render(write_still=True)
