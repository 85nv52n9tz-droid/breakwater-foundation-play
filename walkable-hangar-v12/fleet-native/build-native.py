"""Export installed native packed hulls, keeping authored positions/normals/paint,
surface values binned into PBR material groups; no model substitution."""
import struct,gzip,json,numpy as np
from pathlib import Path
root=Path(__file__).parent
for f in sorted((root/'../../ember-frontier/fleet-gl/meshes').resolve().glob('*.mesh')):
 if f.stem.startswith(('ai-','redwing')):continue
 raw=f.read_bytes();b=gzip.decompress(raw) if raw[:2]==b'\x1f\x8b' else raw
 n,c,bits,p=struct.unpack_from('<4I',b);off=16+p*12
 v=np.frombuffer(b,dtype='u1',offset=off,count=n*18).reshape(n,18)
 verts=v[:,:6].copy().view('<i2').astype('f4')/16000*6.63
 # Keep native silhouettes uniformly scaled inside the reviewed bay's horizontal
 # Redwing envelope. Align the lowest landing contact; never stretch axes.
 footprint=max(1.,np.max(np.abs(verts[:,0]))/5.68,np.max(np.abs(verts[:,2]))/6.99)
 verts/=footprint
 verts[:,1]-=verts[:,1].min()+.89
 norms=v[:,6:9].copy().view('i1').astype('f4')/127
 norms/=np.maximum(1e-8,np.linalg.norm(norms,axis=1,keepdims=True))
 colors=v[:,9:12].astype("f4")/255
 em=v[:,12:15].astype('f4')/255
 surf=v[:,15:17].astype('f4')/255
 ix=np.frombuffer(b,dtype='<u2' if bits==16 else '<u4',offset=off+n*18,count=c).reshape(-1,3)
 sm=surf[ix].mean(axis=1); es=em[ix].mean(axis=1)
 # Bound material count to 15, preserve vertex paint exactly.
 key=np.clip(np.floor(sm[:,0]*4),0,3).astype(int)*3+np.clip(np.floor(sm[:,1]*3),0,2).astype(int);key[es.max(axis=1)>.15]=12
 binbuf=bytearray();views=[];acc=[]
 def accessor(a,target,ctype,ty,norm=False,bounds=False):
  while len(binbuf)%4:binbuf.append(0)
  pos=len(binbuf);binbuf.extend(a.tobytes());views.append(dict(buffer=0,byteOffset=pos,byteLength=a.nbytes,target=target))
  x=dict(bufferView=len(views)-1,componentType=ctype,count=len(a),type=ty)
  if norm:x['normalized']=True
  if bounds:x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  acc.append(x);return len(acc)-1
 pa=accessor(verts,34962,5126,'VEC3',bounds=True);na=accessor(norms,34962,5126,'VEC3');ca=accessor(colors,34962,5126,'VEC3')
 mats=[];ps=[]
 for k in sorted(set(key)):
  mask=key==k;inds=ix[mask].ravel().copy()
  ia=accessor(inds,34963,5123 if bits==16 else 5125,'SCALAR')
  m=sm[mask].mean(axis=0).tolist()
  mat={'name':'Installed hull surface '+str(k),'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':m[0],'roughnessFactor':max(.1,m[1])}}
  if k==12:mat['emissiveFactor']=es[mask].mean(axis=0).tolist()
  mats.append(mat);ps.append(dict(attributes={'POSITION':pa,'NORMAL':na,'COLOR_0':ca},indices=ia,material=len(mats)-1))
 gltf=dict(asset={'version':'2.0','generator':'Breakwater native geometry'},scene=0,scenes=[{'nodes':[0]}],nodes=[{'mesh':0,'name':f.stem}],meshes=[{'primitives':ps}],materials=mats,accessors=acc,bufferViews=views,buffers=[{'byteLength':len(binbuf)}])
 j=json.dumps(gltf,separators=(',',':')).encode();j+=b' '*(-len(j)%4);binbuf+=b'\0'*(-len(binbuf)%4)
 (root/(f.stem+'.glb')).write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(binbuf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(binbuf),b'BIN\0')+binbuf)
 print(f.stem,len(ix),len(ps))
