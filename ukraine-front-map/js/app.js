(() => {
"use strict";
const el=id=>document.getElementById(id);
const status=el("map-status");
if(!el("map")||typeof L==="undefined"){if(status)status.textContent="Не вдалося завантажити карту. Перевірте інтернет-з'єднання.";return;}

const map=L.map("map",{zoomControl:false,scrollWheelZoom:true,minZoom:3,maxZoom:10}).setView([48.7,34.5],5);
const lightBase=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19});
const darkBase=L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",{attribution:'&copy; <a href="https://carto.com/attributions">CARTO</a> &copy; OpenStreetMap contributors',subdomains:"abcd",maxZoom:20});
lightBase.addTo(map);
L.control.zoom({position:"bottomright"}).addTo(map);
L.control.scale({imperial:false,position:"bottomright"}).addTo(map);

document.querySelectorAll('input[name="basemap"]').forEach(input=>input.addEventListener("change",()=>{
 if(!input.checked)return;
 if(input.value==="dark"){map.removeLayer(lightBase);darkBase.addTo(map);}
 else{map.removeLayer(darkBase);lightBase.addTo(map);}
}));

const configs={
 occupied2014:{color:"#4e0715",fillColor:"#790d20",label:"Крим — окупація з 2014 року"},
 occupiedLater:{color:"#a96b20",fillColor:"#d99b42",label:"Області, де частина території тимчасово окупована"}
};
const layers={};
const safe=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));

for(const key of Object.keys(configs))layers[key]=L.geoJSON(null,{
 style:()=>key==="occupiedLater"
  ?({color:"#e2a34a",weight:3,opacity:1,dashArray:"8 6",fillColor:"#e2a34a",fillOpacity:0.025})
  :({color:configs[key].color,weight:1.7,opacity:1,fillColor:configs[key].fillColor,fillOpacity:.42}),
 onEachFeature:(feature,layer)=>{
  const p=feature.properties||{};
  const rows=[
   "<strong>"+safe(p.name_uk||"Територія")+"</strong>",
   p.status_uk?"<div><b>Статус:</b> "+safe(p.status_uk)+"</div>":"",
   p.since?"<div><b>Від:</b> "+safe(p.since)+" року</div>":"",
   p.period?"<div><b>Період:</b> "+safe(p.period)+"</div>":"",
   p.date?"<div><b>Дата:</b> "+safe(p.date)+"</div>":"",
   p.note?"<div>"+safe(p.note)+"</div>":"",
   p.confidence?"<div><b>Точність:</b> "+safe(p.confidence)+"</div>":"",
   p.source_title?"<div><b>Джерело:</b> "+safe(p.source_title)+"</div>":"",
   p.source_url&&/^https:\/\//.test(p.source_url)?'<div><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">Відкрити джерело</a></div>':""
  ];
  layer.bindPopup(rows.join(""));
  if(p.name_uk)layer.bindTooltip(safe(p.name_uk),{sticky:true});
 }
});

const files={occupied2014:"data/occupied-ukraine.geojson",occupiedLater:"data/occupied-mainland.geojson"};
async function loadLayers(){
 const results=await Promise.all(Object.entries(files).map(async([key,url])=>{
  try{
   const response=await fetch(url,{cache:"no-store"});
   if(!response.ok)throw new Error("HTTP "+response.status);
   const data=await response.json();
   layers[key].addData(data).addTo(map);
   return {key,count:Array.isArray(data.features)?data.features.length:0,updated:data.metadata&&data.metadata.updated};
  }catch(error){
   console.error("Layer load failed:",key,error);
   return {key,count:-1};
  }
 }));
 const failed=results.filter(x=>x.count<0);
 const total=results.reduce((n,x)=>n+Math.max(0,x.count),0);
 const dates=results.map(x=>x.updated).filter(Boolean).sort();
 const date=dates.length?" · дані шару: "+dates[dates.length-1]:"";
 status.textContent=failed.length
  ?"Не завантажено: "+failed.map(x=>configs[x.key].label).join("; ")
  :"Завантажено "+total+" оглядових об'єктів"+date+". Не є оперативною картою.";
}
loadLayers();

document.querySelectorAll("[data-layer]").forEach(input=>input.addEventListener("change",()=>{
 const layer=layers[input.dataset.layer];
 if(!layer)return;
 if(input.checked)layer.addTo(map);else map.removeLayer(layer);
}));

const panels=["menu-panel","layers-panel","info-panel"];
function closePanels(){
 panels.forEach(id=>{const p=el(id);if(p)p.hidden=true;});
 ["menu-toggle","layers-toggle","info-toggle"].forEach(id=>{const b=el(id);if(b)b.setAttribute("aria-expanded","false");});
}
function togglePanel(panelId,buttonId){
 const panel=el(panelId),button=el(buttonId),open=panel.hidden;
 closePanels();
 panel.hidden=!open;
 button.setAttribute("aria-expanded",String(open));
}
el("menu-toggle").addEventListener("click",()=>togglePanel("menu-panel","menu-toggle"));
el("layers-toggle").addEventListener("click",()=>togglePanel("layers-panel","layers-toggle"));
el("info-toggle").addEventListener("click",()=>togglePanel("info-panel","info-toggle"));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closePanels));
el("home-view").addEventListener("click",()=>{map.setView([48.7,34.5],5);closePanels();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePanels();});
window.addEventListener("resize",()=>map.invalidateSize());
setTimeout(()=>map.invalidateSize(),250);
window.ukraineOverviewMap=map;
})();