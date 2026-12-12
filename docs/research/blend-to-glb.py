import pickle,struct,json
exec(open('extract.py').read().split("pickle.dump")[0].replace("print(","(lambda *a,**k:None)("))
MAL=layout('Material')
matcol={}
for b in blocks:
    if b[0]==b'MA\x00\x00':
        o=b[5]; matcol[idname(o)]=rd('ffff',o+MAL['r'][0])
print(matcol)
nodes=[];meshes_g=[];accessors=[];views=[];binbuf=bytearray();mats=[];matidx={}
def addview(data,target):
    while len(binbuf)%4: binbuf.append(0)
    off=len(binbuf); binbuf.extend(data); views.append(dict(buffer=0,byteOffset=off,byteLength=len(data),target=target)); return len(views)-1
allpos=[]
for ob in objs.values():
    if ob['data'] not in meshes: continue
    m=meshes[ob['data']]; lx,ly,lz=ob['loc']
    V=[(x+lx, z+lz, -(y+ly)) for (x,y,z) in m['P']]  # Z-up -> Y-up
    allpos+=V
    tris=[]
    for f in range(len(m['offs'])-1):
        a,b=m['offs'][f],m['offs'][f+1]; c=m['C'][a:b]
        for k in range(1,len(c)-1): tris+= [c[0],c[k],c[k+1]]
    mn=m['mats'][0] if m['mats'] else 'none'
    if mn not in matidx:
        r,g,b_,a=matcol.get(mn,(1,1,1,1)); matidx[mn]=len(mats)
        mats.append(dict(name=mn[2:],pbrMetallicRoughness=dict(baseColorFactor=[r,g,b_,1],metallicFactor=0.6,roughnessFactor=0.35)))
    pv=addview(b''.join(struct.pack('<fff',*v) for v in V),34962)
    mnx=[min(v[i] for v in V) for i in range(3)]; mxx=[max(v[i] for v in V) for i in range(3)]
    accessors.append(dict(bufferView=pv,componentType=5126,count=len(V),type='VEC3',min=mnx,max=mxx))
    iv=addview(struct.pack('<%dI'%len(tris),*tris),34963)
    accessors.append(dict(bufferView=iv,componentType=5125,count=len(tris),type='SCALAR'))
    meshes_g.append(dict(name=ob['name'][2:],primitives=[dict(attributes=dict(POSITION=len(accessors)-2),indices=len(accessors)-1,material=matidx[mn])]))
    nodes.append(dict(name=ob['name'][2:],mesh=len(meshes_g)-1))
    print(ob['name'],len(V),len(tris)//3,mn)
gl=dict(asset=dict(version='2.0',generator='HOI blend extractor'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes_g,materials=mats,accessors=accessors,bufferViews=views,buffers=[dict(byteLength=len(binbuf))])
js=json.dumps(gl).encode();
while len(js)%4: js+=b' '
while len(binbuf)%4: binbuf.append(0)
out=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(binbuf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(binbuf),0x004E4942)+bytes(binbuf)
open('/tmp/blend/hoi-logo.glb','wb').write(out); print('glb',len(out))
xs=[v[0] for v in allpos]; ys=[v[1] for v in allpos]; zs=[v[2] for v in allpos]
print('bounds',min(xs),max(xs),min(ys),max(ys),min(zs),max(zs))
# preview
from PIL import Image,ImageDraw
W=600; img=Image.new('RGB',(W,W),'black'); dr=ImageDraw.Draw(img)
s=W/ (max(max(xs)-min(xs),max(ys)-min(ys))*1.1); cx=(max(xs)+min(xs))/2; cy=(max(ys)+min(ys))/2
for ob in objs.values():
    if ob['data'] not in meshes: continue
    m=meshes[ob['data']]; lx,ly,lz=ob['loc']; col=(236,182,2) if 'Gold' in (m['mats'] or [''])[0] else (140,60,220)
    for f in range(len(m['offs'])-1):
        a,b=m['offs'][f],m['offs'][f+1]; pts=[ (W/2+(m['P'][c][0]+lx-cx)*s, W/2-(m['P'][c][2]+lz-cy)*s) for c in m['C'][a:b]]
        if len(pts)>2: dr.polygon(pts,fill=col)
img.save('/tmp/blend/preview.png')
