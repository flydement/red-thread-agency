"""Bake fit points for 360x480 portrait atlas cells. Models are build-time only.

Usage: python tools/calibrate-portrait-fit.py FACE_LANDMARKER.task POSE_LITE.task SELFIE_MULTICLASS.tflite
Optionally pass atlas group names after the model paths to update only those groups.
Requires mediapipe, numpy and Pillow. It never loads user saves or photos.
"""
from pathlib import Path
import json
import subprocess
import sys
from PIL import Image
import mediapipe as mp
import numpy as np

root = Path(__file__).resolve().parents[1]
maps = json.loads(subprocess.check_output([
    'node','-e',"""global.window=global;require('./js/portraitCatalog');require('./js/portraitSummer');
console.log(JSON.stringify({...PORTRAIT_ATLAS,...Object.fromEntries(Object.values(PORTRAIT_NPC).map(e=>[e.template,e.tile])),
 ...Object.fromEntries(Object.entries({...PORTRAIT_SUMMER,...window.PORTRAIT_RETRO}).map(([k,e])=>[k,e.tile]))}));"""
], cwd=root))
groups=set(sys.argv[4:])
if groups:
    unknown=groups-{value[0] for value in maps.values()}
    if unknown:
        sys.exit('Unknown atlas group: '+', '.join(sorted(unknown)))
    maps={key:value for key,value in maps.items() if value[0] in groups}
vision = mp.tasks.vision
model = lambda p: mp.tasks.BaseOptions(model_asset_path=p)
face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=model(sys.argv[1]), min_face_detection_confidence=.3))
pose = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
    base_options=model(sys.argv[2]), min_pose_detection_confidence=.35))
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=model(sys.argv[3]), output_category_mask=True, output_confidence_masks=False))
images={}
fit={}
no_face=[]
def pix(p): return np.array([p.x*360,p.y*480])
def ints(*xs): return [int(round(v)) for v in xs]
def clamp(x,lo,hi): return min(hi,max(lo,x))
def find_spans(row):
    q=np.r_[False,row,False].astype(np.int8)
    z=np.flatnonzero(q[1:]!=q[:-1]);return list(zip(z[::2],z[1::2]))
for k,(file,x,y) in maps.items():
    if file not in images:
        images[file]=Image.open(root/'assets/portraits/unified'/f'{file}.webp').convert('RGB')
    raw=np.array(images[file].crop((x*360,y*480,(x+1)*360,(y+1)*480)))
    img=mp.Image(image_format=mp.ImageFormat.SRGB,data=raw)
    f=face.detect(img).face_landmarks
    if not f:
        no_face.append(k)
        continue
    f=f[0]; L,R=sorted([pix(f[468]),pix(f[473])],key=lambda q:q[0]); center=(L+R)*.5
    tip=pix(f[152]); mid=pix(f[168])
    span=clamp(R[0]-L[0],34,108)
    categories=seg.segment(img).category_mask.numpy_view().copy().squeeze()
    skin=(categories==2)|(categories==3)
    hair=categories==1
    shape=categories!=0
    po=pose.detect(img).pose_landmarks
    shoulders=None
    if po and all(po[0][i].visibility>.40 for i in (11,12)):
        shoulders=sorted([pix(po[0][11]),pix(po[0][12])],key=lambda q:q[0])
    sy=clamp(float(np.mean([p[1] for p in shoulders])) if shoulders else tip[1]+span*.75,tip[1]+span*.46,360)
    sx=float(np.mean([p[0] for p in shoulders])) if shoulders else tip[0]
    nx=clamp(sx,tip[0]-span*.36,tip[0]+span*.36)
    ny=clamp(tip[1]+span*.30,tip[1]+12,sy-7)
    neck_top=int(max(0,tip[1] + span*.1))
    near=range(int(ny)-2,int(ny)+10)
    centers=[]
    for yy in near:
        for a,b in find_spans(skin[yy]):
            if b-a>=span*.43 and a<=nx+span*.25 and b>=nx-span*.25:
                centers.append((max(0,a),min(359,b)))
    if centers:
        nx=clamp(np.median([(a+b)/2 for a,b in centers]),tip[0]-span*.43,tip[0]+span*.43)
    hw=clamp((np.median([b-a for a,b in centers])*.44 if centers else span*.58),span*.36,span*.70)
    # Fitted V shape follows shoulders but keeps the clasp above the rim of the neckline.
    startY=clamp(ny-span*.16,neck_top,ny)
    chain_angle=clamp(float((shoulders[1][1]-shoulders[0][1])*.23) if shoulders else (R[1]-L[1])*.14,-span*.22,span*.22)
    ends=[nx-hw,startY-chain_angle,nx+hw,startY+chain_angle]
    # Per-row clip path hides chains behind hair or outside the silhouette.
    corridor=[]
    for yy in range(max(0,int(startY)-22),min(479,int(ny+span*2.05)),5):
        openmask=shape[yy]&~hair[yy]
        runs=[(a,b) for a,b in find_spans(openmask) if b-a>span*.21 and a<=nx+span*.37 and b>=nx-span*.37]
        if runs:
            a,b=min(runs,key=lambda r:max(0,r[0]-nx,nx-r[1]))
        else:
            a,b=max(0,round(nx)-1),min(360,round(nx)+1)
        corridor.append(ints(yy,a,b))
    # Earrings are drawn only where the corresponding ear rim is clear of hair.
    ear=[]
    for path,sign in [((234,132),-1),((454,361),1)]:
        a,b=(pix(f[ii]) for ii in path)
        p=.43*a+.57*b+[sign*span*.11,span*.065]
        xe,ye=(clamp(int(v),4,m-5) for v,m in zip(p,[360,480]))
        tile=categories[ye-4:ye+5,xe-3:xe+4]
        # A visible earlobe can straddle the background, but never put an earring over a curtain of hair.
        visible=np.mean((tile==2)|(tile==3))>.22 and np.mean(tile==1)<.48
        ear.extend([xe,ye,int(visible)])
    head=shape[:max(1,int(center[1]-span*.37))]
    top_hits=np.flatnonzero(head[:, max(0,int(center[0]-span*.58)):min(360,int(center[0]+span*.58))].sum(axis=1)>8)
    top=int(top_hits[0]) if len(top_hits) else max(6,int(center[1]-span*1.25))
    # Draw a clip only over a projected patch of hair, not over the temple or empty backdrop.
    pins=[]
    for sign in [-1,1]:
        hits=[]
        for yy in range(max(top+8,int(center[1]-span*.85)),max(top+9,int(center[1]-span*.24)),4):
            for xx in range(max(8,int(center[0]+sign*span*.83-18)),min(352,int(center[0]+sign*span*.83+18)),4):
                if np.mean(hair[yy-5:yy+6,xx-5:xx+6])>.76:
                    hits.append((xx,yy))
        pin=min(hits,key=lambda p:abs(p[0]-center[0]-sign*span*.76)+abs(p[1]-center[1]+span*.50)*1.2) if hits else (0,0)
        pins.extend(pin)
    fit[k]={'eye':ints(*L,*R),'ear':ear,'neck':ints(*ends,nx,ny,sy),'top':top,'pin':pins,'clip':corridor}
face.close();pose.close();seg.close()
print(f'{len(fit)} / {len(maps)} calibrated; missing: {", ".join(no_face)}')
if no_face:
    sys.exit('No output replaced: unresolved landmark(s).')
target=root/'js/portraitFit.js'
if groups:
    prior=json.loads(subprocess.check_output([
        'node','-e',"global.window=global;require('./js/portraitFit');console.log(JSON.stringify(PORTRAIT_FIT));"
    ],cwd=root))
    prior.update(fit)
    fit=prior
target.write_text("'use strict';\n// Measured portrait accessory landmarks, in 360×480 cell coordinates. No model runs in the browser.\nwindow.PORTRAIT_FIT = Object.freeze({\n"+'\n'.join('  '+json.dumps(k)+':'+json.dumps(v,separators=(',',':'))+',' for k,v in fit.items())+'\n});\n')
