'use strict';
(function(root){
 const ROOT='https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/mapabase_gris@EPSG%3A3857@png';
 const svgNS='http://www.w3.org/2000/svg';
 const clip=(v,a,b)=>Math.max(a,Math.min(v,b));
 function tileXY(lat,lon,z){
  const scale=2**z, rad=clip(lat,-85.05112878,85.05112878)*Math.PI/180;
  return [(lon+180)/360*scale,(1-Math.asinh(Math.tan(rad))/Math.PI)/2*scale];
 }
 function corner(x,y,z){
  const scale=2**z;
  return [Math.atan(Math.sinh(Math.PI*(1-2*y/scale)))*180/Math.PI,360*x/scale-180];
 }
 function localInverse(x,y){return [-37.329-y/111195,x/88420-59.1367];}
 const url=(z,x,y)=>ROOT+'/'+z+'/'+x+'/'+(2**z-1-y)+'.png';
 function create(group, status, project){
  let timer, active=false, wanted='', entries=new Map();
  function updateStatus(){
   if(!active)return;
   const all=[...entries.values()], ok=all.filter(a=>a.state==='ok').length, bad=all.filter(a=>a.state==='bad').length;
   status.textContent=ok&&bad?'Argenmap parcial · respaldo local':ok?'Argenmap gris · IGN':bad===all.length&&bad?'Argenmap no disponible · base local':'Cargando Argenmap…';
   group.dataset.loaded=String(ok);
  }
  function draw(args){
   if(!active)return;
   const [view,width]=args, [x,y,w,h]=view;
   const z=clip(Math.round(Math.log2(156543.03*Math.cos(-37.329*Math.PI/180)*width/w)),3,18);
   const [xt,yt]=tileXY(...localInverse(x,y),z),[xb,yb]=tileXY(...localInverse(x+w,y+h),z);
   const n=2**z-1, a=clip(Math.floor(xt),0,n),b=clip(Math.floor(xb),0,n), c=clip(Math.floor(yt),0,n),d=clip(Math.floor(yb),0,n);
   const key=[z,a,b,c,d].join('/');
   if(key===wanted)return;
   wanted=key;
   const keep=new Set();
   for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
    const id=z+'/'+i+'/'+j;
    keep.add(id);
    if(entries.has(id))continue;
    const [x0,y0]=project(corner(i,j,z)),[x1,y1]=project(corner(i+1,j+1,z));
    const node=document.createElementNS(svgNS,'image'), row={node,state:'pending'};
    entries.set(id,row);
    for(const [k,v] of Object.entries({x:x0,y:y0,width:x1-x0+.5,height:y1-y0+.5,preserveAspectRatio:'none'}))node.setAttribute(k,v);
    node.addEventListener('load',()=>{if(entries.get(id)===row){row.state='ok';updateStatus();}});
    node.addEventListener('error',()=>{if(entries.get(id)===row){row.state='bad';updateStatus();}});
    node.setAttribute('href',url(z,i,j));group.append(node);
   }
   for(const [k,v] of entries)if(!keep.has(k)){v.node.remove();entries.delete(k);}
   updateStatus();
  }
  return { update(view,width,show){
   clearTimeout(timer);active=show;
   if(!show){for(const v of entries.values())v.node.remove();entries.clear();wanted='';group.dataset.loaded='0';status.textContent='Base local · OpenStreetMap';return;}
   timer=setTimeout(()=>draw([view,width]),70);
  }, retry(){wanted='';for(const [k,v] of entries)if(v.state==='bad'){v.node.remove();entries.delete(k);}} };
 }
 const api={tileXY,corner,url,create};
 if(typeof module==='object')module.exports=api;else root.TandilBasemap=api;
})(globalThis);
