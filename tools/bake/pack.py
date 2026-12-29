# lightmaps: a light denoise, then square-root encoding into webp
import numpy as np,glob,os,json,shutil
from PIL import Image
R=6.0;D='../../src/'
def den(a):
    # edge-aware blur at growing distances; m keeps the empty space between walls out of it
    m=(a.sum(2)>0).astype(np.float32)[...,None];l=np.sqrt(np.clip(a,0,None))
    for step,tol in((1,.10),(2,.07),(4,.045),(8,.03),(1,.03)):
        s=l*1.0;w=np.ones_like(m)
        for dy in(-2,-1,0,1,2):
            for dx in(-2,-1,0,1,2):
                if dx==dy==0:continue
                sh=(dy*step,dx*step);q=np.roll(l,sh,(0,1));qm=np.roll(m,sh,(0,1));k=np.exp(-((q-l)**2).sum(2,keepdims=True)/(2*tol**2))*np.exp(-(dx*dx+dy*dy)/3.)*qm;s+=q*k;w+=k
        l=s/w
    return l
os.makedirs(D+'light',exist_ok=True);os.makedirs(D+'building',exist_ok=True)
for f in sorted(glob.glob('out/lm*.npy')):
    t=os.path.basename(f)[2:-4];a=np.load(f).astype(np.float32)
    if a.shape[0]<1024:continue
    l=den(a)/np.sqrt(R);o=(np.clip(l,0,1)*255+.5).astype('uint8');n=f'room{t}'.replace('off','')+('off' if 'off' in t else '')
    p=D+f'light/{n}.webp';Image.fromarray(o).save(p,lossless=True,quality=80,method=5);print(n,os.path.getsize(p)//1024,'KB',end='  ')
    if 'off' not in t:shutil.copy(f'out/geo{t}.json',D+f'building/geo{t}.json')
