'use strict';
(function(root){
 const types={
 school:['Escuelas','E'],health:['Centros de salud','S'],pharmacy:['Farmacias','F'],
 green:['Espacios verdes',''],stop:['Paradas de colectivo','P'],signal:['Semáforos','']
 };
 function estimate(R,graph,routes,speed,p){
  return R.arrivalTime(graph,routes,p)+p.d/speed;
 }
 function formatTime(t){
  const rounded=Math.max(0,Math.round(t));
  return rounded<60?rounded+' s':Math.floor(rounded/60)+' min '+String(rounded%60).padStart(2,'0')+' s';
 }
 function setup(R,g,data,onChange){
  const $=id=>document.getElementById(id), element=(tag)=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  if(!data?.layers){$('poi-status').textContent='No se pudieron cargar las capas municipales.';$('poi-options').disabled=true;return null;}
  const obj={}, answers=$('poi-detail'), count={}, disabled=$('poi-options'), budgetOnly=$('poi-only');
  let selected=null,lastNearest=null;
  for(const k of Object.keys(types)){
   const group=element('g'), [label,icon]=types[k];
   (k==='green'?$('green-layer'):$('poi-layer')).append(group);
   group.classList.add('poi-'+k);
   obj[k]={group,rows:[]};
   count[k]=$('count-'+k);
   for(const item of data.layers[k]??[]){
    const node=element('g'),title=element('title');
    node.setAttribute('data-destination',k);node.classList.add('poi-feature');node.append(title);
    const p={item,node,title};
    if(k==='green'){
     const path=element('path');
     path.setAttribute('fill-rule','evenodd');
     path.setAttribute('d',item.polygons.flatMap(polygon=>polygon.map(ring=>'M'+ring.map(pos=>R.project(pos).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z')).join(''));
     node.append(path);
    }else{
     [p.x,p.y]=R.project(item.point);
     if(k!=='signal')p.snap=R.snap(g,p.x,p.y,e=>!e[3]);
     const badge=element(k==='signal'?'rect':'circle');
     if(k==='signal'){for(const [a,b] of Object.entries({x:-3.5,y:-3.5,width:7,height:7,rx:1}))badge.setAttribute(a,b);}
     else badge.setAttribute('r',5.4);
     node.append(badge);
     if(icon){const t=element('text');t.setAttribute('y','0.35em');t.setAttribute('text-anchor','middle');t.textContent=icon;node.append(t);}
    }
    title.textContent=item.name;
    node.addEventListener('click',e=>{e.stopPropagation();selected=p;detail(p,k);});
    group.append(node);obj[k].rows.push(p);
   }
  }
  function detail(p,k){
   const show=[p.item.name,p.item.detail];
   if(k==='green')show.push('Polígono municipal; accesos sin verificar.');
   else if(k==='signal')show.push('Punto municipal; no se suma espera al cálculo.');
   else if(!Number.isFinite(p.time))show.push('Sin conexión peatonal estimada en este recorte.');
   else show.push(formatTime(p.time)+' a pie, estimado.');
   answers.textContent=show.filter(Boolean).join(' · ');
  }
  disabled.addEventListener('change',onChange);
  budgetOnly.addEventListener('change',onChange);
  return {
   resize(px){
    for(const [k,layer] of Object.entries(obj))if(k!=='green')for(const p of layer.rows)
     p.node.setAttribute('transform','translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+') scale('+px+')');
   },
   paint(routes,speed,limit){
    let nearest=null;
    for(const [k,{group,rows}] of Object.entries(obj)){
     const on=$('layer-'+k).checked;
     group.style.display=on?'':'none';
     let inside=0;
     for(const p of rows){
      if(k!=='green'&&k!=='signal'){
       p.time=p.snap.d<=40?estimate(R,g,routes,speed,p.snap):Infinity;
       const reachable=p.time<=limit+1e-8;
       inside+=Number(reachable);
       if(k==='stop'&&Number.isFinite(p.time)&&(!nearest||p.time<nearest.time))nearest=p;
       p.node.style.display=(!budgetOnly.checked||reachable)?'':'none';
       p.node.classList.toggle('beyond',!reachable);
       p.title.textContent=p.item.name+(Number.isFinite(p.time)?' · '+formatTime(p.time):'');
      }
      if(selected===p){
       if(on&&p.node.style.display!=='none')detail(p,k);
       else{selected=null;answers.textContent='Tocá un punto o un espacio verde para ver su ficha.';}
      }
     }
     count[k].textContent=k==='green'||k==='signal'?String(rows.length):String(inside);
    }
    lastNearest?.node.classList.remove('nearest-stop');
    $('closest-stop').textContent=nearest?formatTime(nearest.time):'Sin conexión estimada';
    $('closest-stop-note').textContent=nearest?nearest.item.name+(nearest.item.detail?' · '+nearest.item.detail:'')+(nearest.time>limit?' · Fuera del tiempo elegido':''):'No se encontró una parada conectada dentro de la red del piloto.';
    if(nearest){nearest.node.classList.add('nearest-stop');nearest.node.style.display='';}
    lastNearest=nearest;
   }
  };
 }
 const api={setup,estimate,formatTime};
 if(typeof module==='object')module.exports=api;else root.TandilPOI=api;
})(globalThis);
