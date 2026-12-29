# What hangs in each room. Shared by the light bake and the page. Metres; 'at' is the centre, 'n' the way it faces.
import json,math
from plan import *
from PIL import Image
M='../../src/media/'
pan=[]
def asp(img):
    w,h=Image.open(M+img+'.webp').size;return w/h
def p(room,img,x,y,z,n,w=None,h=None,s=1.6,kind='pic',**k):
    a=asp(img)
    if w is None:w=h*a
    else:h=w/a
    l=math.hypot(*n);pan.append(dict(room=room,img=img,at=[round(X(room,x),3),y,z],n=[n[0]/l,n[1]/l],w=round(w,3),h=round(h,3),s=s,kind=kind,**k))
# H: ArtBloom
p(1,'hero-306',5.93,10.5,3.05,(-1,0),h=5.4,kind='hero');p(1,'hero-266',3,30,3.05,(0,-1),h=5.4,kind='hero');p(1,'hero-296',21.93,18,3.05,(-1,0),h=5.4,kind='hero');p(1,'hero-29',19,35.9,3.1,(0,-1),w=5.3,kind='hero')
W=['63','142','serum','88','222','234','86','254','309','278','110','259','64','33','bottle','13','297','84','69','42','51','157','345','detective']
def rows(names,y,n):
    k=len(names)//2
    for r in range(2):
        part=names[r*k:r*k+k];hh=2.35
        ws=[hh*asp('wall-'+q) for q in part];tot=sum(ws)+.14*(k-1);sc=min(1,9.6/tot);x=11-tot*sc/2
        for q,w in zip(part,ws):p(1,'wall-'+q,x+w*sc/2,y,1.75+r*(hh*sc+.14),n,h=hh*sc,s=1.2,kind='wall');x+=(w+.14)*sc
rows(W[:12],20.94,(0,-1));rows(W[12:],15.06,(0,1))
# R: ui.artbloom
T='sprig assembly the-descent developer-room folio umbra solstice monolith-atelier sillage momentum'.split()
spots=[(5.9,25.5,2.5,(-1,0),5.4),(1.3,33.6,2.5,(.75,-.66),3.6),(8.4,35.2,2.45,(-.45,-.89),3.4),(11.4,30.8,2.4,(-.45,.89),3.0),(14.6,35.2,2.45,(-.45,-.89),3.4),(21.0,29.5,2.5,(-.93,.36),4.4),(16.9,24.4,2.4,(.85,.52),3.2),(20.72,20.1,2.45,(-.86,.51),3.2),(16.95,12.4,2.4,(.85,.52),3.2),(19,.3,2.6,(0,1),5.2)]
for t,(x,y,z,n,w) in zip(T,spots):p(2,'t-'+t,x,y,z,n,w=w,s=1.5,kind='ui',name=t)
# Y: Design Craft
p(4,'before-rabbit',6.45,25.4,4.05,(.37,-.93),w=4.9,s=1.5,kind='craft');p(4,'after-rabbit',15.6,25.4,4.05,(-.37,-.93),w=4.9,s=1.5,kind='craft')
# S: certificates on the end wall
for i,(y,z,w) in enumerate([(4.42,3.75,2.45),(1.72,3.75,2.45),(4.42,1.62,2.45),(1.72,1.62,2.45)]):pass
C=[(4.45,4.25,2.3),(1.55,4.25,2.3),(4.45,2.75,2.3),(1.55,2.75,2.3),(3,1.12,1.95)]
for i,(y,z,w) in enumerate(C):p(6,f'cert{i+1}',21.9,y,z,(-1,0),h=1.38,s=1.0,kind='cert')
man=dict(at=[17.2,3.0],h=1.46)
switch=dict(at=[X(3,5.95),10.5,2.55],w=2.5,h=3.9)
if __name__=='__main__':
    json.dump(dict(panels=pan,man=man,switch=switch,letters=[dict(c=l['c'],p=l['p'],h=l.get('h'),a=l['a'],b=l['b']) for l in L],passages=P,adv=ADV,H=H,DW=DW,DH=DH),open('out/scene.json','w'));print(len(pan),'panels')
