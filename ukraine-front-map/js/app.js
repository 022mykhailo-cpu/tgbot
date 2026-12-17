(() => {
  "use strict";
  const el=id=>document.getElementById(id);
  const mapElement=el("map");
  const status=el("map-status");
  if(!mapElement || typeof L==="undefined") {
    if(status) status.textContent="Не вдалося завантажити бібліотеку карти. Перевірте з'єднання.";
    return;
  }

  // Залишаємо попередню світлу підкладку карти; змінюється лише компонування інтерфейсу.
  const map=L.map("map",{zoomControl:false,scrollWheelZoom:true,minZoom:3,maxZoom:10}).setView([48.7,34.5],5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom:19
  }).addTo(map);
  L.control.zoom({position:"bottomright"}).addTo(map);
  L.control.scale({imperial:false,position:"bottomright"}).addTo(map);

  const configs={
    occupied2014:{color:"#4e0715",fillColor:"#790d20",label:"Крим — окупація з 2014 року"},
    occupiedLater:{color:"#8f111b",fillColor:"#d62839",label:"Частково окуповані області України"},
    foreign:{color:"#563080",fillColor:"#8754c7",label:"Історичні приклади поза Україною"},
    liberated:{color:"#17633d",fillColor:"#2d9b62",label:"Історичні позначки деокупації"},
    recent:{color:"#174c8c",fillColor:"#2878d0",label:"Історичні події в Курській області"}
  };
  const layers={};
  for(const key of Object.keys(configs)) layers[key]=L.geoJSON(null,{
    style:()=>({color:configs[key].color,weight:1.5,opacity:1,fillColor:configs[key].fillColor,fillOpacity:.45}),
    pointToLayer:(feature,latlng)=>L.circleMarker(latlng,{
      radius:key==="liberated"?7:9,color:configs[key].color,weight:2,
      fillColor:configs[key].fillColor,fillOpacity:.92
    }),
    onEachFeature:(feature,layer)=>{
      const p=feature.properties||{};
      const safe=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
      const rows=[
        "<strong>"+safe(p.name_uk||"Територія")+"</strong>",
        p.status_uk?"<div><b>Статус:</b> "+safe(p.status_uk)+"</div>":"",
        p.period?"<div><b>Період:</b> "+safe(p.period)+"</div>":"",
        p.date?"<div><b>Дата:</b> "+safe(p.date)+"</div>":"",
        p.category?"<div><b>Категорія:</b> "+safe(p.category)+"</div>":"",
        p.event?"<div>"+safe(p.event)+"</div>":"",
        p.confidence?"<div><b>Примітка:</b> "+safe(p.confidence)+"</div>":"",
        p.source_url && /^https:\/\//.test(p.source_url)?'<div><a href="'+safe(p.source_url)+'" target="_blank" rel="noopener">Відкрити джерело</a></div>':""
      ];
      layer.bindPopup(rows.join(""));
      if(p.name_uk) layer.bindTooltip(safe(p.name_uk),{sticky:true});
    }
  });

  const dataFiles={
    occupied2014:"data/occupied-ukraine.geojson",
    occupiedLater:"data/occupied-mainland.geojson",
    foreign:"data/foreign-occupation.geojson",
    liberated:"data/liberated-ukraine.geojson",
    recent:"data/recent-events.geojson"
  };

  async function loadAll(){
    const results=await Promise.all(Object.entries(dataFiles).map(async([key,url])=>{
      try{
        const response=await fetch(url,{cache:"no-store"});
        if(!response.ok) throw new Error("HTTP "+response.status);
        const data=await response.json();
        layers[key].addData(data).addTo(map);
        return {key,count:Array.isArray(data.features)?data.features.length:0};
      }catch(error){
        console.error("Не вдалося завантажити шар",key,error);
        return {key,count:-1};
      }
    }));
    const failed=results.filter(x=>x.count<0);
    const total=results.reduce((sum,x)=>sum+Math.max(0,x.count),0);
    status.textContent=failed.length
      ?"Помилка завантаження: "+failed.map(x=>configs[x.key].label).join(", ")
      :"Завантажено "+total+" оглядових та історичних об'єктів.";
  }
  loadAll();

  document.querySelectorAll("[data-layer]").forEach(input=>{
    input.addEventListener("change",()=>{
      const layer=layers[input.dataset.layer];
      if(!layer) return;
      if(input.checked) layer.addTo(map);
      else map.removeLayer(layer);
    });
  });

  const panels=["menu-panel","layers-panel","info-panel"];
  function closePanels(){
    panels.forEach(id=>{const panel=el(id);if(panel)panel.hidden=true;});
    ["menu-toggle","layers-toggle","info-toggle"].forEach(id=>{const button=el(id);if(button)button.setAttribute("aria-expanded","false");});
  }
  function togglePanel(panelId,buttonId){
    const panel=el(panelId),button=el(buttonId);
    const shouldOpen=panel.hidden;
    closePanels();
    panel.hidden=!shouldOpen;
    button.setAttribute("aria-expanded",String(shouldOpen));
  }
  el("menu-toggle").addEventListener("click",()=>togglePanel("menu-panel","menu-toggle"));
  el("layers-toggle").addEventListener("click",()=>togglePanel("layers-panel","layers-toggle"));
  el("info-toggle").addEventListener("click",()=>togglePanel("info-panel","info-toggle"));
  document.querySelectorAll("[data-close]").forEach(button=>button.addEventListener("click",closePanels));
  el("home-view").addEventListener("click",()=>{
    map.setView([48.7,34.5],5);
    closePanels();
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closePanels();});
  window.addEventListener("resize",()=>map.invalidateSize());
  setTimeout(()=>map.invalidateSize(),250);
  window.ukraineOverviewMap=map;
})();