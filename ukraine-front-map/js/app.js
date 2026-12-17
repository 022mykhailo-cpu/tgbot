(() => {
  "use strict";
  const mapElement=document.getElementById("map");
  const statuses={
    history:document.getElementById("history-layer-status"),
    occupied:document.getElementById("occupied-layer-status"),
    liberated:document.getElementById("liberated-layer-status"),
    recent:document.getElementById("recent-layer-status")
  };
  if(!mapElement||typeof L==="undefined"){
    if(mapElement) mapElement.textContent="Не вдалося завантажити бібліотеку карти. Перевірте підключення до інтернету.";
    return;
  }
  const map=L.map("map",{zoomControl:true,scrollWheelZoom:false,minZoom:3,maxZoom:10}).setView([49.8,35.2],4);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:10
  }).addTo(map);
  L.control.scale({imperial:false}).addTo(map);
  const overlays=L.control.layers(null,{}, {collapsed:false}).addTo(map);
  const configs={
    occupied2014:{color:"#4e0715",fillColor:"#790d20",label:"Україна: окупація з 2014 року (темно-червоний)",status:"occupied"},
    occupiedLater:{color:"#8f111b",fillColor:"#d62839",label:"Україна: інші частково окуповані області (червоний)",status:"occupied"},
    foreign:{color:"#563080",fillColor:"#8754c7",label:"Історичні окупації/анексії поза Україною (фіолетовий)",status:"history"},
    liberated:{color:"#17633d",fillColor:"#2d9b62",label:"Звільнені території України — історичні позначки (зелений)",status:"liberated"},
    recent:{color:"#174c8c",fillColor:"#2878d0",label:"Історична позначка подій у Курській області (синій)",status:"recent"}
  };
  function makeLayer(key){
    const c=configs[key];
    return L.geoJSON(null,{
      style:()=>({color:c.color,weight:1.5,opacity:1,fillColor:c.fillColor,fillOpacity:0.45}),
      pointToLayer:(feature,latlng)=>L.circleMarker(latlng,{
        radius:key==="liberated"?8:10,color:c.color,weight:2,fillColor:c.fillColor,fillOpacity:0.9
      }),
      onEachFeature:(feature,layer)=>{
        const p=feature.properties||{};
        const rows=[
          "<strong>"+(p.name_uk||"Територія")+"</strong>",
          p.status_uk?"<div><strong>Статус:</strong> "+p.status_uk+"</div>":"",
          p.period?"<div><strong>Період:</strong> "+p.period+"</div>":"",
          p.date?"<div><strong>Дата:</strong> "+p.date+"</div>":"",
          p.category?"<div><strong>Категорія:</strong> "+p.category+"</div>":"",
          p.event?"<div>"+p.event+"</div>":"",
          p.confidence?"<div><strong>Точність:</strong> "+p.confidence+"</div>":"",
          p.source_url?'<div><a href="'+p.source_url+'" target="_blank" rel="noopener">Джерело</a></div>':""
        ];
        layer.bindPopup(rows.join(""));
        if(p.name_uk) layer.bindTooltip(p.name_uk,{sticky:true});
      }
    });
  }
  const layers={
    occupied2014:makeLayer("occupied2014"),
    occupiedLater:makeLayer("occupiedLater"),
    foreign:makeLayer("foreign"),
    liberated:makeLayer("liberated"),
    recent:makeLayer("recent")
  };
  async function loadLayer(key,url,addToMap=true){
    const layer=layers[key];
    try{
      const response=await fetch(url);
      if(!response.ok) throw new Error("HTTP "+response.status);
      const data=await response.json();
      layer.addData(data);
      if(addToMap) layer.addTo(map);
      overlays.addOverlay(layer,configs[key].label);
      return data.features?.length||0;
    }catch(error){
      console.error("Layer load failed:",url,error);
      return -1;
    }
  }
  Promise.all([
    loadLayer("occupied2014","data/occupied-ukraine.geojson"),
    loadLayer("occupiedLater","data/occupied-mainland.geojson"),
    loadLayer("foreign","data/foreign-occupation.geojson"),
    loadLayer("liberated","data/liberated-ukraine.geojson"),
    loadLayer("recent","data/recent-events.geojson")
  ]).then(counts=>{
    const [crimea,mainland,foreignCount,green,blue]=counts;
    if(statuses.occupied) statuses.occupied.textContent=
      "Крим: "+(crimea<0?"помилка завантаження":"схематичний контур")+
      "; материк: "+(mainland<0?"помилка завантаження":mainland+" оглядові позначки частково окупованих областей, без меж контролю")+".";
    if(statuses.history) statuses.history.textContent=foreignCount<0?"Помилка завантаження історичного шару.":"Завантажено "+foreignCount+" історичних об'єктів/регіонів; контури схематичні.";
    if(statuses.liberated) statuses.liberated.textContent=green<0?"Помилка завантаження зеленого шару.":"Завантажено "+green+" історичних позначок звільнення; це не поточна військова обстановка.";
    if(statuses.recent) statuses.recent.textContent=blue<0?"Помилка завантаження синього шару.":"Синій шар містить "+blue+" історичну регіональну позначку Курської області (2024–2025), не поточний контроль.";
  });
  window.ukraineOverviewMap=map;
})();