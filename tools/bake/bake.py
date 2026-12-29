import sys,time;sys.path.insert(0,'.')
from build import *
from things import pan,man,switch
import numpy as np
RES=2048
def emit_img(img,s):
    m=bpy.data.materials.new(img);m.use_nodes=True;n=m.node_tree;n.nodes.clear();o=n.nodes.new('ShaderNodeOutputMaterial');e=n.nodes.new('ShaderNodeEmission');t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(f'tex/{img}.png');n.links.new(t.outputs[0],e.inputs[0]);e.inputs[1].default_value=s;n.links.new(e.outputs[0],o.inputs[0]);return m
def panel(q):
    x,y,z=q['at'];nx,ny=q['n'];r=(-ny,nx);w,h=q['w']/2,q['h']/2
    c=lambda a,b:(x+r[0]*a*w,y+r[1]*a*w,z+b*h)
    o=mesh('p',[[c(-1,-1),c(1,-1),c(1,1),c(-1,1)]],emit_img(q['img'],q['s']));uv=o.data.uv_layers.new()
    for k,u in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[k].uv=u
    return o
def box(name,c,s,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.scale=s;o.data.materials.append(m);return o
def passage(k):
    x0,x1,y=P[k];w=DW/2;dk=mat('dark',(.05,.05,.055))
    return mesh(f'pass{k}',[[(x0,y-w,0),(x1,y-w,0),(x1,y+w,0),(x0,y+w,0)],[(x0,y-w,0),(x1,y-w,0),(x1,y-w,DH),(x0,y-w,DH)],[(x0,y+w,0),(x1,y+w,0),(x1,y+w,DH),(x0,y+w,DH)],[(x0,y-w,DH),(x1,y-w,DH),(x1,y+w,DH),(x0,y+w,DH)]],dk)
def room(i,off=False):
    wall=mat('wall',(.80,.80,.80),1,0);floor=mat('floor',(.42,.42,.43),1,0);l=L[i];l["pow"]=.12 if off else 14
    w,f,st=letter(i,wall,floor);o=i*ADV
    # a soft fill from above, tinted like the room, so the floor glows too
    if not off:
        me=mesh('sky',[[(x+o,y,H+3) for x,y in l['p']]] ,None) if False else None
        for t,c in((.25,l['a']),(.75,l['b'])):
            d=bpy.data.lights.new('fill','AREA');d.shape='RECTANGLE';d.size=11;d.size_y=38;d.energy=560;d.color=[min(1,v*.92+.05) for v in c];ob=bpy.data.objects.new('fill',d);bpy.context.collection.objects.link(ob);ob.location=(o+22*t,18,H+5)
    for q in pan:
        if q['room']==i:panel(q)
    for k in range(len(P)):
        if k in(i-1,i):passage(k)
    if i==0:
        x,y=man['at'];dk=mat('chair',(.35,.28,.2))
        box('seat',(x+.35,y,.34),(.72,.9,.36),dk);box('back',(x+.66,y,.62),(.16,.86,.62),dk);box('body',(x+.42,y,.85),(.3,.46,.6),dk)
        for a in(-.36,.36):
            for b in(.05,.6):box('leg',(x+b,y+a,.08),(.05,.05,.16),dk)
        for a in(-.27,.27):box('shoe',(x-.08,y+a,.05),(.3,.12,.1),dk)
    if i==3:
        x,y,z=switch['at'];box('plate',(x-.09,y,z),(.18,switch['w'],switch['h']),mat('plate',(.8,.8,.8)))
        if off:
            d=bpy.data.lights.new('moon','AREA');d.size=6;d.energy=60;d.color=(.45,.6,1);ob=bpy.data.objects.new('moon',d);bpy.context.collection.objects.link(ob);ob.location=(o+3,30,9)
    return w,f
def bake(i,off=False,res=RES,spp=96):
    s=reset();s.world.node_tree.nodes['Background'].inputs[1].default_value=.6;s.cycles.samples=spp;s.cycles.max_bounces=7;s.cycles.diffuse_bounces=6;s.cycles.sample_clamp_indirect=6
    w,f=room(i,off);bpy.ops.object.select_all(action='DESELECT')
    for o in(w,f):o.select_set(True)
    bpy.context.view_layer.objects.active=w;bpy.ops.object.join();o=w
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0005);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    # every face must look into the room: walls by their own inward side, floors up
    bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table()
    l=L[i];E=[(a+Vector((i*ADV,0)),b+Vector((i*ADV,0)),inward(l,a,b)) for a,b in edges(l)]
    for fc in bm.faces:
        c=fc.calc_center_median();fc.normal_update()
        if abs(fc.normal.z)>.5:want=Vector((0,0,1))
        else:
            best=min(E,key=lambda e:abs((c.xy-e[0]).dot(e[2]))+max(0,-(c.xy-e[0]).dot((e[1]-e[0]).normalized()),(c.xy-e[1]).dot((e[1]-e[0]).normalized()))*5);want=Vector((*best[2],0))
        if fc.normal.dot(want)<0:fc.normal_flip()
    bm.to_mesh(o.data);bm.free()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(40),island_margin=.004,scale_to_bounds=False);bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.004,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    im=bpy.data.images.new('lm',res,res,float_buffer=True)
    for m in o.data.materials:
        n=m.node_tree;t=n.nodes.new('ShaderNodeTexImage');t.image=im;n.nodes.active=t
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    s.render.bake.margin=10;s.render.bake.use_pass_direct=True;s.render.bake.use_pass_indirect=True;s.render.bake.use_pass_color=True
    t0=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'},margin=10)
    px=np.array(im.pixels[:],dtype=np.float32).reshape(res,res,4)[::-1,:,:3];tag=f'{i}{"off" if off else ""}';np.save(f'out/lm{tag}.npy',px.astype(np.float16))
    # geometry: positions, uv, floor flag
    me=o.data;me.calc_loop_triangles();uv=me.uv_layers.active.data;pos=[];tuv=[];fl=[]
    for t in me.loop_triangles:
        z=abs(t.normal.z)>.5
        for li,vi in zip(t.loops,t.vertices):
            v=me.vertices[vi].co;pos+=[round(v.x,3),round(v.y,3),round(v.z,3)];tuv+=[round(uv[li].uv.x,5),round(uv[li].uv.y,5)];fl.append(int(z))
    import json;json.dump(dict(pos=pos,uv=tuv,floor=fl),open(f'out/geo{tag}.json','w'));print('BAKED',tag,res,round(time.time()-t0),'s max',px.max(),'p50',np.median(px[px.sum(2)>0]),'p99',np.percentile(px,99),flush=True)
if __name__=='__main__':
    res=int(sys.argv[2]) if len(sys.argv)>2 else RES;spp=int(sys.argv[3]) if len(sys.argv)>3 else 96
    for a in sys.argv[1].split(','):bake(int(a[0]),a.endswith('o'),res,spp)
