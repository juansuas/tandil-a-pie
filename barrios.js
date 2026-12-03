'use strict';
const $=id=>document.getElementById(id);
const label={health:'centros de salud',school:'escuelas',pharmacy:'farmacias',stop:'paradas de colectivo',multi:'dos o más brechas simultáneas',green:'espacios verdes'};
const formatter=new Intl.NumberFormat('es-AR',{maximumFractionDigits:1});
const pcent=n=>formatter.format(n)+' %';
function measure(unit,sc,k,meta){
 const [ok,bad,miss]=unit.values[sc][k]??[0,0,unit.n];
 const n=ok+bad, pct=n===0?null:100*bad/n;
 const valid=n>=meta.minKnown&&n/unit.n>=meta.minCoverage;
 return {ok,bad,miss,n,pct,valid};
}
function shade(stat){
 if(!stat.valid)return 'url(#unknown)';
 return ['var(--z)','var(--a)','var(--b)','var(--c)','var(--d)'][stat.pct===0?0:Math.ceil(stat.pct/25)];
}
if(typeof module==='object'){module.exports={measure,shade};}
else if(!globalThis.TANDIL_BARRIOS?.barrios?.length){$('stats-main').textContent='No se cargaron los resultados';}
else init();
function init(){
 const d=globalThis.TANDIL_BARRIOS,R=globalThis.TandilCore,svg=$('sector-map'),NS='http://www.w3.org/2000/svg';
 const [w,s,e,n]=d.meta.bbox,[left,top]=R.project([n,w]),[right,bottom]=R.project([s,e]);
 const [W,S,E,N]=d.meta.bounds,[fl,ft]=R.project([N,W]),[fr,fb]=R.project([S,E]);
 const vb=[fl,ft,fr-fl,fb-ft], coverage=[left,top,right-left,bottom-top], nodes=new Map(), lookup=new Map(d.barrios.map(x=>[x.id,x]));
 const create=tag=>document.createElementNS(NS,tag), base=globalThis.TandilBasemap?.create($('map-tiles'),$('map-source'),R.project);
 const str=arr=>arr.map(v=>v.toFixed(1)).join(' ');
 let view=vb;
 function setScene(){
  const width=svg.clientWidth||800,height=svg.clientHeight||500,aspect=width/height;
  const ww=Math.max(vb[2],vb[3]*aspect),hh=ww/aspect;
  view=[fl-(ww-vb[2])/2,ft-(hh-vb[3])/2,ww,hh];
  svg.setAttribute('viewBox',view.join(' '));
  base?.update(view,width,$('argenmap').checked);
  const px=view[2]/width;
  for(const marker of $('destination-layer').children)if(marker.dataset.point)marker.setAttribute('r',3.4*px);
  Array.from($('map-labels').children).forEach(t=>t.setAttribute('font-size',String(px*11)));
  $('unknown').setAttribute('width',px*10);$('unknown').setAttribute('height',px*10);
  $('unknown').setAttribute('patternTransform','scale(1)');
  const child=$('unknown').children;
  child[0].setAttribute('width',px*10);child[0].setAttribute('height',px*10);
  child[1].setAttribute('transform','scale('+px*10/12+')');
 }
 for(const id of ['study-box','base-fill','coverage-frame'])['x','y','width','height'].forEach((k,i)=>$(id).setAttribute(k,coverage[i]));
 const graph=globalThis.TANDIL_DATA;
 if(graph){
  const xy=graph.points.map(R.project);
  $('street-lines').setAttribute('d',graph.edges.map(([a,b])=>'M'+str(xy[a])+'L'+str(xy[b])).join(''));
 }
 for(const [la,lo,name] of [[-37.328639,-59.136848,'Plaza Independencia'],[-37.340247,-59.137813,'Castillo Morisco'],[-37.347,-59.129,'Lago del Fuerte']]){
  const [x,y]=R.project([la,lo]),t=create('text');t.textContent=name;t.classList.add('map-text');t.setAttribute('x',x);t.setAttribute('y',y);t.setAttribute('text-anchor','middle');$('map-labels').append(t);
 }
 for(const row of d.barrios){
  const path=create('path'), title=create('title');path.append(title);
  path.setAttribute('d',row.paths.flatMap(p=>p.map(r=>'M'+r.map(p=>str(R.project(p))).join('L')+'Z')).join(''));
  path.setAttribute('fill-rule','evenodd');path.setAttribute('role','button');
  const outline=create('path');outline.setAttribute('d',path.getAttribute('d'));outline.setAttribute('fill-rule','evenodd');$('barrio-base').append(outline);
  path.setAttribute('tabindex','-1');path.setAttribute('data-radio',row.id);
  path.addEventListener('click',()=>{$('radio-picker').value=row.id;paint();});$('radio-shapes').append(path); nodes.set(row.id,{path,title});
  const option=document.createElement('option');option.value=row.id;option.textContent=row.name+' · '+row.n+' puntos';$('radio-picker').append(option);
 }
 let lastLayer='';
 function destinations(k){
  if(lastLayer===k)return;
  lastLayer=k;
  const layer=$('destination-layer'),key=$('destination-key'),detail=$('destination-detail');
  layer.replaceChildren();key.replaceChildren();
  const data=globalThis.TANDIL_DESTINATIONS?.layers??{};
  detail.textContent=k==='green'?'Espacios verdes como polígonos. No representan accesos verificados.':'Los puntos son destinos registrados, no los orígenes del cálculo. Tocá uno para ver su nombre.';
  for(const type of k==='multi'?['health','school','pharmacy','stop']:[k]){
   const badge=document.createElement('span'),dot=document.createElement('i');
   badge.classList.add('pin-'+type); badge.append(dot);
   const desc=document.createElement('b');desc.textContent=label[type]+' ('+(data[type]?.length??0)+')';badge.append(desc);key.append(badge);
   for(const item of data[type]??[]){
    const node=create(type==='green'?'path':'circle');
    node.classList.add('pin-'+type);
    if(type==='green'){
     node.classList.add('site-green');node.setAttribute('fill-rule','evenodd');
     node.setAttribute('d',item.polygons.flatMap(p=>p.map(r=>'M'+r.map(q=>str(R.project(q))).join('L')+'Z')).join(''));
    }else{
     const [x,y]=R.project(item.point);node.setAttribute('cx',x);node.setAttribute('cy',y);
     node.dataset.point='1';node.setAttribute('r',3.4*view[2]/(svg.clientWidth||800));
    }
    const title=create('title');title.textContent=[item.name,item.detail].filter(Boolean).join(' · ');node.append(title);
    node.addEventListener('click',e=>{e.stopPropagation();detail.textContent=title.textContent;});
    layer.append(node);
   }
  }
 }
 function paint(){
  const sc=$('scenario').value,k=$('metric').value,id=$('radio-picker').value,selected=lookup.get(id);
  destinations(k);
  for(const row of d.barrios){
   const result=measure(row,sc,k,d.meta), {path,title}=nodes.get(row.id);
   const suffix=result.valid?pcent(result.pct)+' con brecha':k==='green'?'accesos sin evaluar':'datos insuficientes';
   title.textContent=row.name+': '+suffix+(row.partial?' · cobertura parcial':'');path.setAttribute('aria-label',title.textContent);
   path.setAttribute('fill',shade(result));path.classList.toggle('selected',id===row.id);
  }
  const total=measure(d.totals,sc,k,d.meta), result=selected?measure(selected,sc,k,d.meta):total;
  $('map-title').textContent=k==='multi'?'Dos o más brechas por barrio':'Acceso a '+label[k]+' por barrio';
  const validCount=d.barrios.filter(x=>measure(x,sc,k,d.meta).valid).length;
  $('map-subtitle').textContent=validCount+' barrios con datos suficientes · contorno punteado: recorte';
  $('stats-name').textContent=selected?selected.name:'PUNTOS ASIGNADOS A BARRIOS';
  if(k==='green'){
   $('stats-main').textContent='Sin evaluar';
   $('stats-extra').textContent='Todavía faltan entradas peatonales verificadas para calcular acceso a parques y plazas.';
  }else{
   $('stats-main').textContent=result.valid?pcent(result.pct)+' con brecha':'Datos insuficientes';
   let txt=formatter.format(result.bad)+' con brecha de '+formatter.format(result.n)+' evaluados · '+formatter.format(result.miss)+' sin dato suficiente.';
   if(!selected)txt+=' Resume solo las calles del recorte asignadas a un barrio.';
    else if(selected.partial)txt+=' Barrio con cobertura parcial o fuera del recorte.';
   if(k==='multi')txt+=' Al menos dos de cuatro categorías: salud, escuelas, farmacias y paradas.';
   $('stats-extra').textContent=txt;
  }
  const table=$('pdt-rows');table.replaceChildren();
  const ranked=d.barrios.map(z=>[z,measure(z,sc,k,d.meta)]).sort((a,b)=>Number(b[1].valid)-Number(a[1].valid)||(b[1].pct??-1)-(a[1].pct??-1)||a[0].id.localeCompare(b[0].id));
  for(const [z,m] of ranked){
   const tr=document.createElement('tr');
   const zone=z.name+(z.partial?(z.n?' · cobertura parcial':' · sin puntos en el recorte'):'');
   for(const cell of [zone,z.n,m.n,m.bad,m.miss,m.valid?pcent(m.pct):'Sin dato suficiente']){
    const td=document.createElement('td');td.textContent=typeof cell==='number'?formatter.format(cell):cell;tr.append(td);
   }
   table.append(tr);
  }
 }
 for(const id of ['metric','scenario','radio-picker'])$(id).addEventListener('change',paint);
 $('argenmap').addEventListener('change',setScene);
 window.addEventListener('online',()=>{base?.retry();setScene();});
 new ResizeObserver(setScene).observe(svg);setScene();paint();
}
