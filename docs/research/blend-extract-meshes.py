import pickle,struct,re,math,json
P=pickle.load(open('sdna.pkl','rb')); d=open('/tmp/attachments/logo.blend','rb').read()
blocks=P['blocks']; structs=P['structs']; tl=P['tl']
sidx={s[0]:i for i,s in enumerate(structs)}
def fsize(t,nm):
    base=8 if (nm.startswith('*') or nm.startswith('(*')) else tl[t]
    k=1
    for x in re.findall(r'\[(\d+)\]',nm): k*=int(x)
    return base*k
def layout(s):
    o=0;r={}
    for t,nm in structs[sidx[s]][1]:
        r[re.sub(r'\[.*','',nm.lstrip('*').replace('(*','').replace(')()',''))]=(o,t,nm); o+=fsize(t,nm)
    return r
byold={b[2]:b for b in blocks if b[0]!=b'DATA'}
scope={}
cur=None
for i,b in enumerate(blocks):
    if b[0]!=b'DATA': cur={}; scope[b[5]]=cur
    else:
        if cur is not None: cur.setdefault(b[2],b)
SC=[None]
def blk(ptr):
    if SC[0] is not None and ptr in SC[0]: return SC[0][ptr]
    return byold.get(ptr)
def rd(fmt,o): return struct.unpack_from('<'+fmt,d,o)
def cstr(ptr):
    b=blk(ptr); 
    if not b: return None
    s=d[b[5]:b[5]+b[3]]; return s.split(b'\0')[0].decode()
ML=layout('Mesh'); OL=layout('Object'); AL=layout('Attribute'); AAL=layout('AttributeArray'); IDL=layout('ID')
def idname(o): return d[o+IDL['name'][0]:o+IDL['name'][0]+66].split(b'\0')[0].decode()
meshes={}
for b in blocks:
    if b[0]!=b'ME\x00\x00': continue
    o=b[5]; name=idname(o); SC[0]=scope[o]
    tv,te,tp,tlp=rd('iiii',o+ML['totvert'][0])
    pofs,=rd('Q',o+ML['poly_offset_indices'][0])
    ap,an=rd('Qi',o+ML['attribute_storage'][0])
    attrs={}
    ab=blk(ap)
    for i in range(an):
        ao=ab[5]+i*24
        nptr,dt,dom,st=rd('Qhbb',ao); dptr,=rd('Q',ao+16)
        nm=cstr(nptr); arr=blk(dptr)
        inner,=rd('Q',arr[5]); size,=rd('q',arr[5]+16)
        ib=blk(inner)
        attrs[nm]=(dt,dom,st,size,ib)
    totcol,=rd('h',o+ML['totcol'][0])
    matp,=rd('Q',o+ML['mat'][0])
    mats=[]
    if matp and blk(matp):
        mb=blk(matp)
        for i in range(totcol):
            mp,=rd('Q',mb[5]+8*i); m=byold.get(mp); mats.append(idname(m[5]) if m else None)
    pb=blk(pofs)
    offs=list(rd('%di'%(tp+1),pb[5])) if pb else None
    pos=attrs['position'][4]; P3=[rd('fff',pos[5]+12*i) for i in range(tv)]
    cv=attrs['.corner_vert'][4]; C=list(rd('%di'%tlp,cv[5]))
    mi=None
    if 'material_index' in attrs: mi=list(rd('%di'%tp,attrs['material_index'][4][5]))
    meshes[b[2]]=dict(name=name,P=P3,C=C,offs=offs,mi=mi,mats=mats,attrs={k:(v[0],v[1],v[3]) for k,v in attrs.items()})
    print(name,tv,tp,tlp,mats,{k:(v[0],v[1],v[3]) for k,v in attrs.items()})
objs={}
for b in blocks:
    if b[0]!=b'OB\x00\x00': continue
    o=b[5]; SC[0]=scope[o]
    typ,=rd('h',o+OL['type'][0]); par,=rd('Q',o+OL['parent'][0]); data,=rd('Q',o+OL['data'][0])
    loc=rd('fff',o+OL['loc'][0]); size=rd('fff',o+OL['size'][0]); rot=rd('fff',o+OL['rot'][0]); rm,=rd('h',o+OL['rotmode'][0]); q=rd('ffff',o+OL['quat'][0])
    totcol,=rd('i',o+OL['totcol'][0])
    mods,=rd('Q',o+OL['modifiers'][0])
    mnames=[]
    while mods and blk(mods):
        mb=blk(mods); mnames.append((d[mb[5]+16:mb[5]+16+64].split(b'\0')[0].decode(), rd('i',mb[5]+80)))
        mods,=rd('Q',mb[5])
    objs[b[2]]=dict(name=idname(o),type=typ,parent=par,data=data,loc=loc,size=size,rot=rot,rm=rm,q=q,mods=mnames)
    print(idname(o),typ,loc,size,[round(math.degrees(r)) for r in rot],rm,'parent',objs.get(par,{}).get('name') if par in objs else par, 'mesh' if data in meshes else '', mnames)
pickle.dump((meshes,objs),open('geo.pkl','wb'))
