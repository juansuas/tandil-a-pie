(function(){
'use strict';
const $=id=>document.getElementById(id);
try { start(); } catch(e) { $('stats-main').textContent='No se pudo iniciar la simulación.';$('plan-feedback').textContent='Recargá la página para volver a intentar.';console.error(e); }
function start(){
 const R=globalThis.TandilCore,P=globalThis.TandilPlan,D=globalThis.TANDIL_PLAN_DATA,B=globalThis.TANDIL_BARRIOS,data=globalThis.TANDIL_DATA,svg=$('plan-map');
 const g=R.makeGraph(data,globalThis.TANDIL_TERRAIN);
 if(!g.hasTerrain)throw Error('No coincide el modelo de elevación');
 const NS='http://www.w3.org/2000/svg',makeSvg=tag=>document.createElementNS(NS,tag),create=tag=>document.createElement(tag);
 const fmt=new Intl.NumberFormat('es-AR',{maximumFractionDigits:1}),precise=new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}),pct=n=>precise.format(n)+' %', num=n=>fmt.format(n);
 const bounds=B.meta.bbox, [left,top]=R.project([bounds[3],bounds[0]]),[right,bottom]=R.project([bounds[1],bounds[2]]);
 const whole=[left,top,right,bottom],base=globalThis.TandilBasemap?.create($('map-tiles'),$('map-source'),R.project);
 const scope=$('plan-scope'),service=$('plan-service'),profile=$('plan-profile'),regions=[];
 const M=B.barrios.length, engines=D.modes.map(k=>P.make(g,B.meta.scenarios[k]));
 const coords=(x,y)=>[(-37.329-y/111195).toFixed(5),(x/88420-59.1367).toFixed(5)].join(', ');
 const xy=p=>p.map(n=>n.toFixed(1)).join(' ');
 const dot=p=>'M'+xy(p)+'h.01';
 const trimmed=(v,a,b)=>Math.min(b,Math.max(a,v));
 const rowValid=(r,base)=>r[0]+r[1]>=B.meta.minKnown&&(r[0]+r[1])/base>=B.meta.minCoverage;
 const selectIndex=()=>scope.value===''?M:Number(scope.value);
 const slot=()=>D.modes.indexOf(profile.value)*D.services.length+D.services.indexOf(service.value);
 let proposal=null,view,focus,drag;
 for(const id of ['plan-base','plan-frame']){
  for(const [key,value] of Object.entries({x:left,y:top,width:right-left,height:bottom-top}))$(id).setAttribute(key,value);
 }
 $('plan-streets').setAttribute('d',g.edges.map(([a,b])=>'M'+xy(g.xy[a])+'L'+xy(g.xy[b])).join(''));
 B.barrios.forEach((b,i)=>{
  const path=makeSvg('path'),ps=b.paths.map(poly=>poly.map(r=>r.map(R.project)));
  const box=[Infinity,Infinity,-Infinity,-Infinity];
  for(const ring of ps.flat())for(const [x,y] of ring){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);}
  path.setAttribute('d',ps.flatMap(p=>p.map(r=>'M'+r.map(xy).join('L')+'Z')).join(''));
  path.setAttribute('fill-rule','evenodd');$('plan-neighborhoods').append(path);regions.push({path,box});
  if(!b.n)return;
  const opt=create('option');opt.value=i;opt.textContent=b.name+(b.partial?' · cobertura parcial':'');scope.append(opt);
 });
 const origins=D.origins.map(p=>dot(R.project([p[5],p[6]])));
 const existing=Object.fromEntries(D.services.map(s=>[s,globalThis.TANDIL_DESTINATIONS.layers[s].map(o=>dot(R.project(o.point))).join('')]));
 function useView(v){
  view=v;svg.setAttribute('viewBox',v.join(' '));
  base?.update(v,svg.clientWidth||700,$('argenmap').checked);
  const marker=$('plan-marker').firstElementChild;
  if(marker)marker.setAttribute('r',7*v[2]/(svg.clientWidth||700));
 }
 function fit(){
  const box=regions[selectIndex()]?.box??whole;
  const [l,t,r,b]=[Math.max(box[0],left),Math.max(box[1],top),Math.min(box[2],right),Math.min(box[3],bottom)];
  const aspect=(svg.clientWidth||700)/(svg.clientHeight||450);
  const w=Math.max(500,r-l,(b-t)*aspect)*1.17,h=w/aspect;
  focus=selectIndex();useView([(l+r-w)/2,(t+b-h)/2,w,h]);
 }
 function zoom(mult,nx=.5,ny=.5){
  const w=trimmed(view[2]*mult,320,22000),h=view[3]*w/view[2];
  useView([view[0]+(view[2]-w)*nx,view[1]+(view[3]-h)*ny,w,h]);
 }
 function locate(x,y){
  if(x<view[0]+view[2]*.12||x>view[0]+view[2]*.88||y<view[1]+view[3]*.12||y>view[1]+view[3]*.88)
    useView([x-view[2]/2,y-view[3]/2,view[2],view[3]]);
 }
 function setCandidate(i){
  const [k,f,x,y]=D.candidates[i];proposal={k,f,x,y,i};
  $('plan-feedback').textContent='Ubicación sugerida: '+coords(x,y)+'.';
  locate(x,y);paint();
 }
 function place(x,y){
  if(x<left||x>right||y<top||y>bottom){$('plan-feedback').textContent='Elegí un punto dentro del recorte delimitado.';return;}
  const p=R.snap(g,x,y,edge=>!edge[3]);
  if(p.d>65){$('plan-feedback').textContent='Elegí un punto más cerca de una calle de la red.';return;}
  proposal=p;
  $('plan-feedback').textContent='Ubicación de prueba: '+coords(p.x,p.y)+(p.d>1?' · ajustada '+num(Math.round(p.d))+' m a la red.':'.');
  paint();
 }
 function paint(){
  const target=selectIndex(),nslot=slot(),sc=profile.value;
  const reference=proposal?engines[D.modes.indexOf(sc)](proposal):undefined;
  const {rows,gains}=P.summarize(D.origins,nslot,M,reference),gainSet=new Set(gains);
  const paths=[[],[],[]];
  for(const [i,p] of D.origins.entries()){
   const band=(p[4]>>(2*nslot))&3;
   if(band!==2)paths[band===0?0:gainSet.has(i)?2:1].push(origins[i]);
  }
  ['other','gap','gain'].forEach((id,i)=>$(id).setAttribute('d',paths[i].join('')));
  $('existing').setAttribute('d',existing[service.value]);
  regions.forEach(({path},i)=>path.classList.toggle('selected',i===target));
  const pin=$('plan-marker');pin.replaceChildren();
  if(proposal){
   const marker=makeSvg('circle');marker.setAttribute('cx',proposal.x);marker.setAttribute('cy',proposal.y);marker.setAttribute('r',7*view[2]/(svg.clientWidth||700));pin.append(marker);
  }
  $('plan-clear').disabled=!proposal;
  $('plan-map-jump').hidden=!proposal;
  const name=B.barrios[target]?.name??'Todo el recorte',pop=B.barrios[target]?.n??B.totals.n;
  const [ok,bad,unknown,gain]=rows[target],den=ok+bad,valid=rowValid(rows[target],pop);
  const before=valid?pct(100*bad/den):'Datos insuficientes';
  $('plan-result-name').textContent=name;
  $('stats-main').textContent=proposal&&valid?before+' → '+pct(100*(bad-gain)/den):before+(valid?' con brecha':'');
  $('plan-change').textContent=proposal?(valid?(gain?num(gain)+' puntos ganan acceso · baja '+precise.format(100*gain/den)+' puntos porcentuales.':'La brecha no cambia con esta ubicación.'): 'No alcanza la cobertura para comparar porcentajes en esta área.'):'Situación actual. Elegí una sugerencia o probá un punto.';
  $('plan-counts').textContent=num(den)+' puntos evaluados · '+num(unknown)+' no comparables'+(B.barrios[target]?.partial?' · cobertura parcial':'')+'.';
  const options=$('plan-options');options.replaceChildren();
  const suggestions=D.rankings[nslot][target];
  if(!valid||!suggestions.length){
   const p=create('p');p.className='options-note';
   p.textContent=!valid?'No hay base suficiente para recomendar ubicaciones.':bad===0?'No hay brecha confirmada en el área y escenario elegidos.':'Ninguna de las ubicaciones muestreadas reduce la brecha. Podés probar otra en el mapa.';
   options.append(p);
  }else suggestions.forEach(([i,count],j)=>{
   const btn=create('button'),lead=create('span'),rating=create('span');
   const c=D.candidates[i],b=B.barrios[c[4]];
   lead.textContent=(j+1)+'. '+(b?.name??coords(c[2],c[3]));
   rating.textContent='+'+num(count)+' puntos';rating.className='rating';
   btn.setAttribute('aria-pressed',String(proposal?.i===i));btn.setAttribute('aria-label',lead.textContent+', '+rating.textContent);
   btn.append(lead,rating);
   btn.addEventListener('click',()=>{setCandidate(i);options.children[j]?.focus({preventScroll:true});});options.append(btn);
  });
  $('plan-table-caption').textContent=proposal?'Antes y después para el mismo conjunto de puntos evaluables. La propuesta puede beneficiar a más de un barrio.':'Elegí una ubicación para comparar el antes y el después.';
  const table=$('plan-rows');table.replaceChildren();
  const order=B.barrios.map((b,i)=>({b,i,r:rows[i]})).filter(({b})=>b.n);
  order.sort((a,b)=>Number(b.i===target)-Number(a.i===target)||b.r[3]-a.r[3]||b.r[1]-a.r[1]||a.b.name.localeCompare(b.b.name,'es-AR'));
  for(const {b,i,r} of order){
   const tr=create('tr'),n=r[0]+r[1],valid=rowValid(r,b.n);
   if(i===target)tr.dataset.focus='';
   const values=[b.name+(b.partial?' · parcial':''),num(n),valid?pct(100*r[1]/n):'Sin dato suficiente',proposal&&valid?pct(100*(r[1]-r[3])/n):'—',proposal&&valid?num(r[3]):'—'];
   for(const [j,v] of values.entries()){const cell=create('td');cell.textContent=v;if(j===1)cell.title=num(r[2])+' puntos no comparables';tr.append(cell);}
   table.append(tr);
  }
 }
 function relative(e){const rect=svg.getBoundingClientRect();return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];}
 svg.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();zoom(Math.exp(trimmed(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1),-320,320)*.0015),...relative(e));},{passive:false});
 svg.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,point:relative(e),x:e.clientX,y:e.clientY,view:[...view],move:false};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.move&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  drag.move=true;svg.classList.add('panning');
  const [x,y]=relative(e),[l,t,w,h]=drag.view;
  useView([trimmed(l-(x-drag.point[0])*w,left-w,right),trimmed(t-(y-drag.point[1])*h,top-h,bottom),w,h]);
 });
 svg.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.move){const [x,y]=relative(e);place(view[0]+x*view[2],view[1]+y*view[3]);}
  drag=null;svg.classList.remove('panning');
 });
 for(const evt of ['pointercancel','lostpointercapture'])svg.addEventListener(evt,()=>{drag=null;svg.classList.remove('panning');});
 $('zoom-in').onclick=()=>zoom(.75);$('zoom-out').onclick=()=>zoom(1.33);$('zoom-fit').onclick=fit;
 $('argenmap').onchange=()=>useView(view);
 $('plan-clear').onclick=()=>{proposal=null;$('plan-feedback').textContent='';paint();};
 for(const el of [scope,service,profile])el.onchange=()=>{
  proposal=null;$('plan-feedback').textContent='';if(focus!==selectIndex())fit();paint();
 };
 window.addEventListener('online',()=>{base?.retry();useView(view);});
 new ResizeObserver(()=>{
  if(!view)return;
  const h=view[2]*(svg.clientHeight||450)/(svg.clientWidth||700);
  useView([view[0],view[1]+(view[3]-h)/2,view[2],h]);
 }).observe(svg);
 fit();paint();
}
})();
