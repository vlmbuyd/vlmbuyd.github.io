"""글 목록의 빈 칸(src/components/FeedScene.tsx)에 띄우는 달, 고리 행성, 은하수를 점으로 찍어 만듭니다.

사용법: python3 scripts/feed-sky.py  (numpy, pillow 필요). 어두운 화면과 밝은 화면에서 쓸 그림을 public/cosmos/feed 에 저장합니다.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT=Path(__file__).resolve().parent.parent/"public/cosmos/feed"
OUT.mkdir(parents=True,exist_ok=True)
R=np.random.default_rng(4)
def splat(W,H,x,y,r,col,a,S=3):
    """작은 점을 하나씩 찍는다. col: (n,3) 0..1"""
    buf=np.zeros((H*S,W*S,4)); 
    for xi,yi,ri,c,ai in zip(x*S,y*S,r*S,col,a):
        x0,x1=int(xi-ri-1),int(xi+ri+2);y0,y1=int(yi-ri-1),int(yi+ri+2)
        if x0<0 or y0<0 or x1>=W*S or y1>=H*S: continue
        yy,xx=np.mgrid[y0:y1,x0:x1];m=np.clip(ri+.5-np.hypot(xx-xi,yy-yi),0,1)*ai
        b=buf[y0:y1,x0:x1];k=1-m
        b[...,:3]=b[...,:3]*k[...,None]+c*m[...,None];b[...,3]=b[...,3]*k+m
    b=buf.reshape(H,S,W,S,4).mean((1,3));return b
def out(b,name):
    a=np.clip(b[...,3],0,1);rgb=np.where(a[...,None]>1e-4,b[...,:3]/np.maximum(a,1e-4)[...,None],0)
    Image.fromarray((np.dstack([np.clip(rgb,0,1),a])*255+.5).astype('uint8')).save(OUT/name,quality=86,alpha_quality=88,method=6)
def over(a,b):
    k=1-b[...,3:];return np.dstack([a[...,:3]*k+b[...,:3],a[...,3:]*k+b[...,3:]])
def h(s): return np.array([int(s[i:i+2],16)/255 for i in (0,2,4)])
def noise(H,W,cell,oct=4,seed=0):
    r=np.random.default_rng(seed);o=np.zeros((H,W));amp=1;tot=0
    for k in range(oct):
        c=max(2,cell/2**k);g=r.random((int(H/c)+3,int(W/c)+3)).astype('float32')
        im=np.array(Image.fromarray(g).resize((int(g.shape[1]*c),int(g.shape[0]*c)),Image.BICUBIC))[:H,:W];o+=im*amp;tot+=amp;amp*=.55
    return o/tot
TH={'dark':dict(core=h('ffe9bd'),mid=h('d8b27c'),arm=h('a9b4ea'),far=h('8a86b8'),pink=h('d99a9a'),glow=.42),
    'light':dict(core=h('b98436'),mid=h('b4803f'),arm=h('5f6bb0'),far=h('8784ad'),pink=h('b9696b'),glow=.2)}
def galaxy(t):
    p=TH[t];W=520;c=W/2;n=12000
    arm=R.integers(0,2,n);u=R.random(n)**.72;th=u*3.05*np.pi*.92;rr=16*np.exp(th*.292)
    sp=R.normal(0,1,n)*(.09+.17*R.random(n)**2);ang=th+arm*np.pi+sp;rr=rr*(1+R.normal(0,.055,n))
    x=c+rr*np.cos(ang);y=c+rr*np.sin(ang)
    # 옅게 흩어진 별과 가운데 빽빽한 별
    m=2300;q=R.random(m)**.6*235;w=R.random(m)*2*np.pi;x=np.r_[x,c+q*np.cos(w)];y=np.r_[y,c+q*np.sin(w)];rr=np.r_[rr,q]
    k=2600;q=np.abs(R.normal(0,23,k));w=R.random(k)*2*np.pi;x=np.r_[x,c+q*np.cos(w)];y=np.r_[y,c+q*np.sin(w)];rr=np.r_[rr,q]
    N=len(x);size=.5+R.random(N)**4*1.5;f=np.clip(rr/235,0,1)
    col=np.where((f<.16)[:,None],p['core'],np.where((f<.34)[:,None],p['mid']*(1-f[:,None])+p['arm']*f[:,None],p['arm']*(1-f[:,None])+p['far']*f[:,None]))
    s=R.random(N)<.035;col[s&(f>.25)]=p['pink'];s=R.random(N)<.05;col[s]=p['core']
    a=(.5+.5*R.random(N))*np.clip(1.4-f,.2,1);a[len(arm):len(arm)+m]*=.45
    d=splat(W,W,x,y,size,col,a)
    # 먼지 구름: 같은 점들을 크게 번지게
    g=np.dstack([np.array(Image.fromarray((np.clip(d[...,i],0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(11)))/255 for i in range(4)])
    yy,xx=np.mgrid[:W,:W];q=np.hypot(xx-c,yy-c);co=np.exp(-(q/26)**1.3)*.75*(1 if t=='dark' else .5)
    base=over(g*p['glow']*2.0,np.dstack([p['core']*co[...,None],co]))
    out(over(np.clip(base,0,1),d),f'galaxy-{t}.webp')
def sphere(W,rad,cx,cy):
    yy,xx=np.mgrid[:W[1],:W[0]]*1.0;x=(xx-cx)/rad;y=(yy-cy)/rad;r2=x*x+y*y
    return xx,yy,x,y,np.sqrt(np.clip(1-r2,0,1)),np.clip((1-np.sqrt(r2))*rad+.5,0,1)
def grain(b,mask,lum,ink,hi,n,t):
    """밝기에 맞춰 어두운 점과 밝은 점을 찍어 결을 만든다"""
    H,W=mask.shape;x=R.random(n)*W;y=R.random(n)*H;ix,iy=x.astype(int),y.astype(int);keep=mask[iy,ix]>.95;x,y,ix,iy=x[keep],y[keep],ix[keep],iy[keep]
    l=lum[iy,ix];dark=R.random(len(x))<np.clip(1.05-l,0,1);light=~dark&(R.random(len(x))<l*.55)
    for s,c,al in((dark,ink,.5),(light,hi,.55)):
        b=over(b,splat(W,H,x[s],y[s],.35+R.random(s.sum())**3*.75,np.repeat(c[None],s.sum(),0),al*(.4+.6*R.random(s.sum()))))
    return b
def moon(t):
    W=300;rad=112;cx=cy=150;xx,yy,x,y,z,m=sphere((W,W),rad,cx,cy)
    n=noise(W,W,46,5,3);maria=np.clip((noise(W,W,90,3,8)-.5)*5,0,1)
    hgt=n*5.5
    for _ in range(95):
        a=R.random()*6.283;q=R.random()**.5*.96;px,py=cx+rad*q*np.cos(a),cy+rad*q*np.sin(a);cr=2.2+R.random()**4*17
        fs=max(.35,np.sqrt(max(0,1-q*q)));ca,sa=np.cos(a),np.sin(a);dx=((xx-px)*ca+(yy-py)*sa)/fs;dy=-(xx-px)*sa+(yy-py)*ca;d=np.hypot(dx,dy)/cr
        hgt+=np.where(d<1,(d*d-1)*cr*.34,0)+np.exp(-((d-1)/.22)**2)*cr*.14
    gy,gx=np.gradient(hgt);nx,ny,nz=x-gx*.62,y-gy*.62,z;L=np.sqrt(nx*nx+ny*ny+nz*nz)+1e-6
    lx,ly,lz=.86,-.34,.10;s=np.hypot(np.hypot(lx,ly),lz);lam=np.clip((nx*lx+ny*ly+nz*lz)/L/s,0,1);term=np.clip((x*lx+y*ly+z*lz)/s*5+.35,0,1)
    lum=np.clip(lam**.72*term*(1-.3*maria),0,1)
    lo,mi,hi=(h('24221f'),h('a8895a'),h('f8e8c4')) if t=='dark' else (h('8a8172'),h('cfae78'),h('fbeccb'))
    c=np.where(lum[...,None]<.5,lo+(mi-lo)*(lum*2)[...,None],mi+(hi-mi)*(lum*2-1)[...,None])
    al=m*(np.clip(.16+lum*2.4,0,1) if t=='dark' else np.clip(.03+lum*2.4,0,1))
    b=np.dstack([c*al[...,None],al]);b=grain(b,m*(lum>.06),lum,h('4a3b28') if t=='dark' else h('6b5434'),h('fff6df'),15000,t)
    q=np.hypot(xx-cx,yy-cy);gl=np.exp(-np.clip(q-rad,0,99)/13)*np.clip(x*.86-y*.34,0,1)*(1-m)*(.26 if t=='dark' else .2);gc=h('f2d9a0') if t=='dark' else h('d9a94e')
    out(over(np.dstack([gc*gl[...,None],gl]),b),f'moon-{t}.webp')
def planet(t):
    W,H=520,340;rad=92;cx,cy=260,172;xx,yy,x,y,z,m=sphere((W,H),rad,cx,cy);ti=-.36;u=x*np.cos(ti)+y*np.sin(ti);v=-x*np.sin(ti)+y*np.cos(ti)
    n=noise(H,W,60,5,21);w=v+.16*z*1.0+(n-.5)*.16;band=.5+.28*np.sin(w*13)+.18*np.sin(w*31+1)+.1*np.sin(w*57)
    band=np.clip(band+(n-.5)*.7,0,1);spot=np.exp(-(((u-.3)/.2)**2+((v-.33)/.09)**2));
    lam=np.clip((x*.55-y*.5+z*.67),0,1)**.85;lum=lam
    A,B,C=(h('6f6a9c'),h('c9b6d8'),h('e8cfae')) if t=='dark' else (h('8b84ba'),h('cfc0de'),h('ecd3ac'))
    c=A+(B-A)*np.clip(band*1.6,0,1)[...,None];c=c+(C-c)*(np.clip(band*2-1.15,0,1)*.9)[...,None];c=c+(h('c98a72')-c)*(spot*.75)[...,None]
    sh=h('1d1b26') if t=='dark' else h('5d587c');k=np.clip(lam*1.15+.05,0,1)[...,None];c=sh+(c-sh)*k
    # 고리의 그림자
    e=.235;ru=np.hypot(u,(v-.13)/e);c=c*(1-.34*((ru>1.32)&(ru<2.0)&(v>.02))[...,None])
    b=np.dstack([c*m[...,None],m]);b=grain(b,m,np.clip(lum*.75+band*.25,0,1),h('2a2740') if t=='dark' else h('514b74'),h('fff3dd'),15000,t)
    # 고리: 알갱이 하나하나
    N=15000;q=1.32+R.random(N)*.98;den=.55+.35*np.sin(q*21)+.25*np.sin(q*47+2);den*=~((q>1.83)&(q<1.92));den*=np.clip((2.3-q)*7,0,1);kp=R.random(N)<den;q=q[kp];a=R.random(len(q))*6.2832
    ru,rv=q*np.cos(a)*rad,q*np.sin(a)*rad*e;px=cx+ru*np.cos(ti)-rv*np.sin(ti);py=cy+ru*np.sin(ti)+rv*np.cos(ti)+R.normal(0,.5,len(q))
    cs=[h('f1ddb4'),h('cda873'),h('b7a6cf')] if t=='dark' else [h('b98d4d'),h('a57b45'),h('8178a8')]
    col=np.array(cs)[R.choice(3,len(q),p=[.45,.35,.2])];al=.35+.6*R.random(len(q));front=np.sin(a)>0
    shade=(~front)&(ru<-.15*rad)&(ru>-1.75*rad);al=np.where(shade,al*.4,al);sz=.4+R.random(len(q))**4*1.15
    g=lambda s:splat(W,H,px[s],py[s],sz[s],col[s],al[s])
    out(over(over(g(~front),b),g(front)),f'planet-{t}.webp')
for t in TH: galaxy(t);moon(t);planet(t)
