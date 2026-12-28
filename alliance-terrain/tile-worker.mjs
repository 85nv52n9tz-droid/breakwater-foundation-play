import {terrainField} from './terrain-detail.mjs';
import {tilePixels} from './tile-render.mjs';
let field,meta;
self.onmessage=e=>{
 const o=e.data;if(o.type==='init'){meta=o.meta;field=terrainField(meta,o.buf);self.postMessage({type:'ready'});return}
 if(!field)return;
 const {id,l,nx,nz,i,j,T}=o;
 try {const p=tilePixels(meta,field,l,nx,nz,i,j,T);self.postMessage({id,p,size:T+2},[p.buffer])}
 catch(err){self.postMessage({id,error:String(err)})}
}
