(function(root){
'use strict';
const R=typeof module==='object'?require('./routing.js'):root.TandilCore;
const limit=900,eps=1e-8;
class Heap{
 a=[];
 push(q){let i=this.a.length;this.a.push(q);while(i){const p=(i-1)>>1;if(this.a[p][0]<=q[0])break;this.a[i]=this.a[p];i=p;}this.a[i]=q;}
 pop(){const first=this.a[0],last=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let j=i*2+1;if(j+1<this.a.length&&this.a[j+1][0]<this.a[j][0])j++;if(last[0]<=this.a[j][0])break;this.a[i]=this.a[j];i=j;}this.a[i]=last;}return first;}
}
function make(g,mode){
 const {speed,stairs,terrain}=mode;
 const reverse=g.xy.map(()=>[]);
 const costs=g.edges.map(([a,b,m,s,dir],k)=>{
  const slope=terrain?g.grades[k]:0,f=R.seconds(m,speed,slope),r=R.seconds(m,speed,-slope);
  if(stairs||!s){if(dir>=0)reverse[b].push([a,f]);if(dir<=0)reverse[a].push([b,r]);}
  return [f,r];
 });
 return function fromTarget(target){
  const d=new Float64Array(g.xy.length).fill(Infinity),q=new Heap();
  const [a,b,,steps,dir]=g.edges[target.k], [f,r]=costs[target.k],p=target.f;
  function set(i,t){if(t<=limit+eps&&t<d[i]){d[i]=t;q.push([t,i]);}}
  if(p<eps)set(a,0);
  if(p>1-eps)set(b,0);
  if(stairs||!steps){if(dir>=0)set(a,p*f);if(dir<=0)set(b,(1-p)*r);}
  while(q.a.length){
   const [t,i]=q.pop();if(t!==d[i])continue;
   for(const [j,w] of reverse[i])set(j,t+w);
  }
  return ([,k,x,offset])=>{
   if(k<0)return false;
   const [u,v,,s,o]=g.edges[k],[F,B]=costs[k];
   let t=Math.min(x<eps?d[u]:Infinity,x>1-eps?d[v]:Infinity);
   if(stairs||!s){
    if(o>=0)t=Math.min(t,d[v]+(1-x)*F);
    if(o<=0)t=Math.min(t,d[u]+x*B);
    if(k===target.k){
     if(Math.abs(x-p)<eps)t=0;
     else if(p>x&&o>=0)t=Math.min(t,(p-x)*F);
     else if(p<x&&o<=0)t=Math.min(t,(x-p)*B);
    }
   }
   return t+offset/speed<=limit+eps;
  };
 };
}
function summarize(origins,slot,numberOfBarrios,reaches=()=>false){
 const rows=Array.from({length:numberOfBarrios+1},()=>[0,0,0,0]),gains=[];
 for(let i=0;i<origins.length;i++){
  const point=origins[i],band=(point[4]>>(2*slot))&3,gain=band===1&&reaches(point);
  if(gain)gains.push(i);
  for(const row of [rows[point[0]],rows[numberOfBarrios]]){row[band]++;if(gain)row[3]++;}
 }
 return {rows,gains};
}
const api={make,summarize};
if(typeof module==='object')module.exports=api;else root.TandilPlan=api;
})(globalThis);
