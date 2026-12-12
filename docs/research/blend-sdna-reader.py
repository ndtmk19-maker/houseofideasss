import struct,sys
d=open('/tmp/attachments/logo.blend','rb').read()
hs=int(d[7:9]); print('header',d[:hs])
off=hs
blocks=[]
while off<len(d):
    code=d[off:off+4]; sdna,=struct.unpack_from('<i',d,off+4); old,ln,nr=struct.unpack_from('<QqQ',d,off+8)
    off+=32
    blocks.append((code,sdna,old,ln,nr,off)); off+=ln
    if code==b'ENDB': break
print(len(blocks))
from collections import Counter
print(Counter(b[0] for b in blocks).most_common(20))
# SDNA
dna=[b for b in blocks if b[0]==b'DNA1'][0]; p=dna[5]
assert d[p:p+4]==b'SDNA'; p+=4
base0=p-4
def al(p): return base0+((p-base0+3)&~3)
assert d[p:p+4]==b'NAME'; p+=4; n,=struct.unpack_from('<i',d,p); p+=4
names=[]
for i in range(n):
    e=d.index(b'\0',p); names.append(d[p:e].decode()); p=e+1
p=al(p); assert d[p:p+4]==b'TYPE',d[p:p+4]; p+=4; n,=struct.unpack_from('<i',d,p); p+=4
types=[]
for i in range(n):
    e=d.index(b'\0',p); types.append(d[p:e].decode()); p=e+1
p=al(p); assert d[p:p+4]==b'TLEN'; p+=4
tlen=list(struct.unpack_from('<%dH'%n,d,p)); p+=2*n; p=al(p)
assert d[p:p+4]==b'STRC'; p+=4; ns,=struct.unpack_from('<i',d,p); p+=4
structs=[]
for i in range(ns):
    t,nf=struct.unpack_from('<hh',d,p); p+=4
    fs=[]
    for j in range(nf):
        ft,fn=struct.unpack_from('<hh',d,p); p+=4; fs.append((types[ft],names[fn]))
    structs.append((types[t],fs))
sidx={s[0]:i for i,s in enumerate(structs)}
tl={types[i]:tlen[i] for i in range(len(types))}
import re
def fsize(t,nm):
    if nm.startswith('*') or nm.startswith('(*'): base=8
    else: base=tl[t]
    m=re.findall(r'\[(\d+)\]',nm); k=1
    for x in m: k*=int(x)
    return base*k
def layout(sname):
    o=0;res={}
    for t,nm in structs[sidx[sname]][1]:
        s=fsize(t,nm); res[re.sub(r'\[.*','',nm.lstrip('*').replace('(*','').replace(')()',''))]=(o,t,nm); o+=s
    return res
import pickle
pickle.dump(dict(blocks=blocks,structs=structs,tl=tl,names=names,types=types),open('/tmp/blend/sdna.pkl','wb'))
for s in ['Mesh','CustomData','CustomDataLayer','Object','ID','Material']:
    L=layout(s); print(s, {k:v[:2] for k,v in L.items() if k in ('id','vert_data','edge_data','face_data','corner_data','face_offset_indices','verts_num','edges_num','faces_num','corners_num','mat','totcol','layers','totlayer','type','name','data','object_to_world','loc','rot','scale','size','parent','r','g','b','a','obmat','totlayer','maxlayer','runtime','rotmode','quat','attributes_array','attributes_num','attribute_storage')})
for s in ['Mesh','AttributeStorage','Attribute','AttributeArray','AttributeSingle','Object']:
    if s in sidx: print(s, [(k,v[0],v[1],v[2]) for k,v in layout(s).items()][:80 if s!='Object' else 40])
print([s[0] for s in structs if 'ttrib' in s[0]])
