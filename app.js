'use strict';
const $=id=>document.getElementById(id);
const data=globalThis.TANDIL_DATA, R=globalThis.TandilCore;
if(!data?.edges?.length||!R){$('result').textContent='No se pudo cargar la red';$('result-note').textContent='Abrí index.html junto con la carpeta completa del proyecto.';}
else run();
function run(){
 const g=R.makeGraph(data,globalThis.TANDIL_TERRAIN), svg=$('map'), points=[[-37.328639,-59.136848,'Plaza Independencia'],[-37.338662,-59.137846,'Acceso al Parque Independencia'],[-37.345923,-59.130047,'Lago del Fuerte']];
 const fmt=new Intl.NumberFormat('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1});
 const [w,s,e,n]=data.meta.bbox, [left,top]=R.project([n,w]),[right,bottom]=R.project([s,e]);
 const box=[left,top,right-left,bottom-top];
 const NS='http://www.w3.org/2000/svg';
 const basemap=globalThis.TandilBasemap?.create($('argenmap-layer'),$('basemap-status'),R.project);
 if(!basemap)$('argenmap').disabled=true;
 let steepStyle='';
 const poi=globalThis.TandilPOI?.setup(R,g,globalThis.TANDIL_DESTINATIONS,schedule);
 let full=null, fullOrigin=null, fullConfig='';
 if(!g.hasTerrain){for(const id of ['terrain','show-steep','avoid-steep','grade-limit'])$(id).disabled=true;$('terrain').parentElement.title='El archivo de elevaciones no coincide con esta red.';}
 let cx=170,cy=690,span=3700,orig,displayOrig,originInput,view,drag,raf=0;
 const coord=(a,b,f)=>[(a[0]+(b[0]-a[0])*f).toFixed(1),(a[1]+(b[1]-a[1])*f).toFixed(1)];
 const line=(a,b,f=0,h=1)=>'M'+coord(a,b,f).join(' ')+'L'+coord(a,b,h).join(' ');
 ['coverage','gridfill'].forEach(k=>['x','y','width','height'].forEach((a,i)=>$(k).setAttribute(a,box[i])));
 $('network').setAttribute('d',g.edges.map(([a,b])=>line(g.xy[a],g.xy[b])).join(''));
 const labels=$('labels');
 function makeLabel(p,feature){
  const node=document.createElementNS(NS,'text'),[x,y]=R.project(p);
  node.setAttribute('x',x);node.setAttribute('y',y);node.setAttribute('class',feature?'map-label':'map-label street-label');
  if(feature)node.setAttribute('text-anchor','middle');
  node.textContent=p[2];labels.appendChild(node);return {node,x,y,feature};
 }
 const renderedLabels=[...points.map(p=>makeLabel(p,true)),...data.labels.map(p=>makeLabel(p,false))];
 const barrioPicker=$('walk-barrio'), barrioLayer=$('walk-barrio-shape');
 const barrios=new Map((globalThis.TANDIL_BARRIOS?.barrios??[]).slice().sort((a,b)=>a.name.localeCompare(b.name,'es-AR')).map(b=>[b.id,b]));
 for(const barrio of barrios.values()){
  const opt=document.createElement('option');opt.value=barrio.id;opt.textContent=barrio.name;barrioPicker.append(opt);
 }
 if(!barrios.size){barrioPicker.disabled=true;$('walk-barrio-note').textContent='No se pudo cargar la capa de barrios.';}
 function chooseBarrio(){
  const barrio=barrios.get(barrioPicker.value), tag=$('map-barrio');
  tag.hidden=!barrio;
  if(!barrio){
   tag.textContent='';barrioLayer.setAttribute('d','');
   $('walk-barrio-note').textContent='Lo acercamos en el mapa para que puedas elegir el punto de partida.';
   return;
  }
  let xl=Infinity,xr=-Infinity,yt=Infinity,yb=-Infinity;
  const path=barrio.paths.flatMap(p=>p.map(r=>'M'+r.map(a=>{
   const [x,y]=R.project(a);xl=Math.min(xl,x);xr=Math.max(xr,x);yt=Math.min(yt,y);yb=Math.max(yb,y);
   return x.toFixed(1)+' '+y.toFixed(1);
  }).join('L')+'Z')).join('');
  if(!Number.isFinite(xl))return;
  barrioLayer.setAttribute('d',path);tag.textContent=barrio.name;
  const outside=xr<left||xl>right||yb<top||yt>bottom;
  const hint=outside?'Este barrio queda fuera de la red disponible del piloto.':barrio.partial?'Parte del barrio queda fuera del piloto. Elegí un punto en la red disponible.':'Ahora tocá una calle o sendero para elegir el origen.';
  $('walk-barrio-note').textContent=hint;
  cx=(xl+xr)/2;cy=(yt+yb)/2;
  span=Math.max(450,1.25*Math.max(xr-xl,(yb-yt)*(svg.clientWidth||800)/(svg.clientHeight||560)));
  orig=displayOrig=originInput=null;
  $('map-origin').textContent='Elegí un punto de partida';
  $('result-note').textContent=hint;
  for(const id of ['plaza','parque'])$(id).setAttribute('aria-pressed','false');
  setView();paint();
 }
 barrioPicker.addEventListener('change',chooseBarrio);
 function setView(){
  const width=svg.clientWidth||800,height=svg.clientHeight||560, a=width/height;
  const vw=span,vh=span/a, px=vw/width;
  view=[cx-vw/2,cy-vh/2,vw,vh];svg.setAttribute('viewBox',view.join(' '));
  basemap?.update(view,width,$('argenmap').checked);
  const occupied=[];
  for(const {node,x,y,feature} of renderedLabels){
   const xx=(x-view[0])/px,yy=(y-view[1])/px, len=feature?node.textContent.length*6.5:node.textContent.length*5;
   const x0=feature?xx-len/2:xx, y0=yy-11;
   const visible=xx>=0&&xx<=width&&yy>=10&&yy<=height-15&&(feature||(span<2650&&!occupied.some(([a,b,c,d])=>x0<c&&x0+len>a&&y0<d&&yy+5>b)));
   node.style.display=visible?'':'none';node.style.fontSize=(px*(feature?12:10))+'px';
   if(visible)occupied.push([x0-5,y0-3,x0+len+5,yy+5]);
  }
  poi?.resize(px);
  const marker=displayOrig??orig;
  $('marker').setAttribute('visibility',marker?'visible':'hidden');
  if(marker)$('marker').setAttribute('transform','translate('+marker.x+' '+marker.y+') scale('+px+')');
 }
 function select(x,y,name='',preset=''){
  const next=R.snap(g,x,y);
  if(next.d>100||x<left||x>right||y<top||y>bottom){
   $('result-note').textContent='Ese punto está fuera de la red del piloto. Elegí un tramo cercano a una calle o sendero.';
   return false;
  }
  orig=displayOrig=next;originInput=[x,y];$('map-origin').textContent=name||'Punto elegido en el mapa';
  for(const id of ['plaza','parque'])$(id).setAttribute('aria-pressed',String(id===preset));
  setView();paint();return true;
 }
 function preset(k){
  const pt=points[k], [x,y]=R.project(pt);cx=x;cy=y;span=3150;select(x,y,pt[2],k?'parque':'plaza');
 }
 function paint(){
  const speed=+$('speed').value, stairs=!$('stairs').checked, compare=$('compare').checked;
  const minutes=+document.querySelector('input[name=minutes]:checked').value, limit=minutes*60;
  const terrain=g.hasTerrain&&$('terrain').checked;
  const grade=Number($('grade-limit').value)/100;
  const avoid=g.hasTerrain&&$('avoid-steep').checked;
  const maxGrade=avoid?grade:Infinity;
  const show=g.hasTerrain&&($('show-steep').checked||avoid);
  if(steepStyle!==String(show)+grade){
   steepStyle=String(show)+grade;
   $('steep-layer').setAttribute('d',show?g.edges.map(([a,b],i)=>R.steep(g,i,grade)?line(g.xy[a],g.xy[b]):'').join(''):'');
   $('steep-legend').hidden=!show;
   $('steep-legend-text').textContent='Pendiente > '+Math.round(grade*100)+' %';
  }
  $('speedout').value=fmt.format(speed)+' m/s · '+fmt.format(speed*3.6)+' km/h';
  $('standard').setAttribute('aria-pressed',String(speed===1.4&&stairs));
  $('slow').setAttribute('aria-pressed',String(speed===.9&&!stairs));
  const compareTerrain=terrain||avoid;
  $('compare-label').textContent=compareTerrain?'Comparar con terreno plano, sin límite de pendiente':'Mostrar diferencia con la referencia';
  $('legend-ref').textContent=compareTerrain?'Solo sin efecto del relieve':'Solo referencia';
  $('poi-layer').setAttribute('visibility',orig?'visible':'hidden');
  if(!orig){
   for(const id of ['earlyLayer','midLayer','lateLayer','refLayer'])$(id).setAttribute('d','');
   $('result').textContent='Sin origen elegido';$('closest-stop').textContent='—';$('closest-stop-note').textContent='Elegí un origen para calcular el tiempo.';
   $('poi-detail').textContent='Tocá un punto del mapa para elegir el origen.';
   for(const type of ['school','health','pharmacy','stop'])$('count-'+type).textContent='—';
   return;
  }
  const filterAtOrigin=avoid&&R.steep(g,orig.k,grade)&&orig.f>1e-7&&orig.f<1-1e-7;
  let start=orig;
  if(filterAtOrigin){
   const alternate=R.snap(g,...originInput,e=>stairs||!e[3],k=>!R.steep(g,k,grade));
   if(alternate.d<=20)start=alternate;
  }
  displayOrig=start;
  const px=view[2]/(svg.clientWidth||800);
  $('marker').setAttribute('transform','translate('+start.x+' '+start.y+') scale('+px+')');
  const now=R.route(g,start,speed,limit,stairs,terrain,maxGrade);
  const ref=compare?(compareTerrain?R.route(g,start,speed,limit,stairs):speed===1.4&&stairs?now:R.route(g,orig,1.4,limit,true)):null;
  const paths=[[],[],[],[]], totals=[0,0,0,0];
  g.edges.forEach(([a,b,m],k)=>{
   if(!now[k].length&&!ref?.[k]?.length)return;
   for(const [f,h,mode] of R.styleSegments(now[k],ref?.[k]??[],limit)){
    paths[mode].push(line(g.xy[a],g.xy[b],f,h));totals[mode]+=(h-f)*m;
   }
  });
  ['earlyLayer','midLayer','lateLayer','refLayer'].forEach((id,i)=>$(id).setAttribute('d',paths[i].join('')));
  const sum=totals[0]+totals[1]+totals[2], baseline=ref&&ref.reduce((acc,list,k)=>acc+R.styleSegments(list,[],limit).reduce((m,[a,b])=>m+(b-a)*g.edges[k][2],0),0);
  $('result').textContent=fmt.format(sum/1000)+' km de red';
  const note=['En '+minutes+' min'+(compare?' · '+fmt.format(baseline/1000)+' km '+(compareTerrain?'sin efecto del relieve, con el mismo ritmo y filtro de escaleras.':'con el ritmo de referencia (1,4 m/s, con escaleras).'):'.')];
  if(g.edges[orig.k][3]&&!stairs&&orig.f>1e-7&&orig.f<1-1e-7)note.push('El origen está sobre una escalera. Elegí un tramo sin escalones.');
  if(filterAtOrigin&&start===orig)note.push('El origen está en un tramo que supera el límite de pendiente. Elegí otro punto.');
  else if(filterAtOrigin)note.push('Origen ajustado '+Math.round(start.d)+' m a un tramo que no supera el umbral. La comparación usa el mismo punto ajustado.');
  else if(orig.d>15)note.push('Origen ajustado '+Math.round(orig.d)+' m a la red.');
  if(Math.min(orig.x-left,right-orig.x,orig.y-top,bottom-orig.y)<speed*limit*(terrain?Math.exp(.175):1))note.push('El borde del recorte puede limitar el resultado.');
  $('result-note').textContent=note.join(' ');
  if(poi){
   const opts=[speed,stairs,terrain,maxGrade].join('/');
   const originKey=start.k+'/'+start.f;
   if(fullOrigin!==originKey||fullConfig!==opts){
    full=R.route(g,start,speed,Infinity,stairs,terrain,maxGrade);
    fullOrigin=originKey;fullConfig=opts;
   }
   poi.paint(full,speed,limit);
  }
 }
 function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);}
 for(const el of document.querySelectorAll('input:not(#argenmap)'))el.addEventListener(el.type==='range'?'input':'change',schedule);
 $('grade-limit').addEventListener('change',schedule);
 $('argenmap').addEventListener('change',setView);
 window.addEventListener('online',()=>{basemap?.retry();setView();});
 $('plaza').onclick=()=>preset(0);$('parque').onclick=()=>preset(1);
 function profile(v,avoid){$('speed').value=v;$('stairs').checked=avoid;paint();}
 $('standard').onclick=()=>profile(1.4,false);$('slow').onclick=()=>profile(.9,true);
 function zoom(f,anchor){
  const next=Math.max(250,Math.min(20000,span*f)), ratio=next/span;
  if(anchor){cx=anchor[0]+(cx-anchor[0])*ratio;cy=anchor[1]+(cy-anchor[1])*ratio;}
  span=next;setView();
 }
 svg.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||!e.deltaY)return;
  e.preventDefault();
  const unit=e.deltaMode===1?16:e.deltaMode===2?(svg.clientHeight||560):1;
  const d=Math.max(-300,Math.min(300,e.deltaY*unit));
  zoom(Math.exp(.0018*d),xy(e));
 },{passive:false});
 $('zoomin').onclick=()=>zoom(.75);$('zoomout').onclick=()=>zoom(1.33);
 $('fit').onclick=()=>{cx=(left+right)/2;cy=(top+bottom)/2;span=Math.max((right-left)*1.04,(bottom-top)*1.04*svg.clientWidth/svg.clientHeight);setView();};
 function xy(event){const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y];}
 svg.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest?.('[data-destination]'))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy,moved:false};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;svg.classList.add('drag');const k=view[2]/svg.clientWidth;cx=drag.cx-dx*k;cy=drag.cy-dy*k;setView();});
 function stop(e,click){if(drag?.id!==e.pointerId)return;if(click&&!drag.moved)select(...xy(e));drag=null;svg.classList.remove('drag');}
 svg.addEventListener('pointerup',e=>stop(e,true));svg.addEventListener('pointercancel',e=>stop(e,false));
 svg.addEventListener('keydown',e=>{const d=span*.12;
  if(e.key==='Enter')select(cx,cy);else if(e.key==='ArrowLeft')cx-=d;else if(e.key==='ArrowRight')cx+=d;else if(e.key==='ArrowUp')cy-=d;else if(e.key==='ArrowDown')cy+=d;else if(e.key==='+')zoom(.75);else if(e.key==='-')zoom(1.33);else return;
  e.preventDefault();setView();
 });
 new ResizeObserver(setView).observe(svg);
 preset(0);
}
