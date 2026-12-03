(function(root){
'use strict';
const project=([lat,lon])=>[(lon+59.1367)*88420,(-37.329-lat)*111195];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
class Heap {
  a=[];
  push(v){let i=this.a.length;this.a.push(v);while(i>0){let p=(i-1)>>1;if(this.a[p][0]<=v[0])break;this.a[i]=this.a[p];i=p;}this.a[i]=v;}
  pop(){let a=this.a, r=a[0], v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let k=i*2+1;if(k+1<a.length&&a[k+1][0]<a[k][0])k++;if(a[k][0]>=v[0])break;a[i]=a[k];i=k;}a[i]=v;}return r;}
}
function terrainSignature(points){
 let hash=2166136261;
 for(const point of points)for(const v of point)hash=Math.imul(hash^Math.round(v*1e7),16777619);
 return hash>>>0;
}
function makeGraph(data,terrain){
 const z=terrain?.signature===terrainSignature(data.points)&&terrain.elevation?.length===data.points.length&&terrain.elevation.every(Number.isFinite)?terrain.elevation:null;
 const xy=data.points.map(project), adj=xy.map(()=>[]);
 const grades=data.edges.map(([i,j,m,s,dir],k)=>{
  const slope=z?clamp((z[j]-z[i])/m,-.35,.35):0;
  if(dir>=0)adj[i].push([j,m,s,slope,k]);if(dir<=0)adj[j].push([i,m,s,-slope,k]);
  return slope;
 });
 return {xy,adj,edges:data.edges,grades,hasTerrain:!!z};
}
function snap(g,x,y,accept=()=>true,acceptIndex=()=>true){
 let best={d:Infinity};
 for(let k=0;k<g.edges.length;k++){
  if(!accept(g.edges[k])||!acceptIndex(k))continue;
  const [i,j]=g.edges[k], a=g.xy[i], b=g.xy[j], dx=b[0]-a[0],dy=b[1]-a[1];
  const f=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
  const px=a[0]+f*dx,py=a[1]+f*dy,d=(x-px)**2+(y-py)**2;
  if(d<best.d)best={k,f,x:px,y:py,d};
 }
 best.d=Math.sqrt(best.d);return best;
}
// Tobler's walking curve normalized to the user's selected speed on flat ground.
function seconds(m,speed,slope=0){return m/speed*Math.exp(3.5*(Math.abs(slope+.05)-.05));}
function steep(g,k,maxGrade){return Math.abs(g.grades?.[k]??0)>maxGrade+1e-10;}
function route(g,o,speed,limit,stairs,terrain=false,maxGrade=Infinity){
 const grade=k=>terrain?(g.grades?.[k]??0):0;
 const [i,j,m,steps,dir]=g.edges[o.k], d=new Float64Array(g.xy.length).fill(Infinity), heap=new Heap();
 function set(n,t){if(t<=limit&&t<d[n]){d[n]=t;heap.push([t,n]);}}
 if(o.f<1e-7)set(i,0);if(o.f>1-1e-7)set(j,0);
 const ok=(stairs||!steps)&&!steep(g,o.k,maxGrade);
 if(ok){if(dir<=0)set(i,o.f*seconds(m,speed,-grade(o.k)));if(dir>=0)set(j,(1-o.f)*seconds(m,speed,grade(o.k)));}
 while(heap.a.length){
  const [t,u]=heap.pop();if(t!==d[u])continue;
  for(const [v,l,s,slope,k] of g.adj[u])if((stairs||!s)&&!steep(g,k,maxGrade))set(v,t+seconds(l,speed,terrain?slope:0));
 }
 const reached=g.edges.map(([a,b,l,s,w],k)=>{
  if((s&&!stairs)||steep(g,k,maxGrade))return [];
  const fwd=seconds(l,speed,grade(k)), rev=seconds(l,speed,-grade(k));
  // Each interval is parameterized by time at its first endpoint and seconds per unit.
  const segments=[];
  function add(f,t,slope){
   if(!Number.isFinite(t)||t>=limit)return;
   const end=clamp(f+(limit-t)/slope,0,1);
   if(Math.abs(end-f)>1e-9)segments.push({lo:Math.min(f,end),hi:Math.max(f,end),f,t,slope});
  }
  if(w>=0)add(0,d[a],fwd);
  if(w<=0)add(1,d[b],-rev);
  if(k===o.k){if(w>=0)add(o.f,0,fwd);if(w<=0)add(o.f,0,-rev);}
  return segments;
 });
 Object.defineProperty(reached,'distances',{value:d});
 return reached;
}
// Time at a projected destination, including the point exactly at a network node.
function arrivalTime(graph,routes,target){
 const edge=graph.edges[target.k];if(!edge)return Infinity;
 const [a,b]=edge, f=target.f;
 let best=f<1e-8?routes.distances[a]:f>1-1e-8?routes.distances[b]:Infinity;
 for(const r of routes[target.k])if(f>=r.lo-1e-8&&f<=r.hi+1e-8)best=Math.min(best,r.t+(f-r.f)*r.slope);
 return Math.max(0,best);
}
function styleSegments(now,ref,limit){
 const all=[0,1];
 function breaks(xs,isCurrent){
  for(const s of xs){
   all.push(s.lo,s.hi);
   if(isCurrent)for(const t of [300,600])if(t<limit){const f=s.f+(t-s.t)/s.slope;if(f>s.lo&&f<s.hi)all.push(f);}
  }
 }
 breaks(now,true);breaks(ref,false);all.sort((a,b)=>a-b);
 const out=[];
 for(let j=1;j<all.length;j++){
  const a=all[j-1],b=all[j];if(b-a<1e-8)continue;
  const f=(a+b)/2;
  const t=now.reduce((min,s)=>f>=s.lo&&f<=s.hi?Math.min(min,s.t+(f-s.f)*s.slope):min,Infinity);
  const mode=t<=limit?(t<=300?0:t<=600?1:2):ref.some(s=>f>=s.lo&&f<=s.hi)?3:-1;
  if(mode>=0){
   if(out.length&&out.at(-1)[2]===mode&&Math.abs(out.at(-1)[1]-a)<1e-8)out.at(-1)[1]=b;
   else out.push([a,b,mode]);
  }
 }
 return out;
}
const api={project,snap,makeGraph,route,styleSegments,seconds,terrainSignature,arrivalTime,steep};
if(typeof module==='object')module.exports=api;else root.TandilCore=api;
})(globalThis);
