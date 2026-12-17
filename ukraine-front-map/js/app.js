(() => {
  "use strict";

  const mapElement = document.getElementById("map");
  const layerStatus = document.getElementById("history-layer-status");
  if (!mapElement || typeof L === "undefined") {
    if (mapElement) {
      mapElement.textContent = "Не вдалося завантажити бібліотеку карти. Перевірте підключення до інтернету.";
    }
    return;
  }

  const map = L.map("map", {
    zoomControl: true,
    scrollWheelZoom: false,
    minZoom: 3,
    maxZoom: 10
  }).setView([57.2, 34.5], 4);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 10
  }).addTo(map);

  L.control.scale({ imperial: false }).addTo(map);

  L.marker([48.3794, 31.1656])
    .addTo(map)
    .bindPopup("<strong>Україна</strong><br>Оглядовий центр карти.");

  L.marker([55.7558, 37.6173])
    .addTo(map)
    .bindTooltip("Москва — болото", { permanent: true, direction: "top" })
    .bindPopup("<strong>Москва — болото</strong><br>Сатирична позначка.");

  const historicalLayer = L.geoJSON(null, {
    style: () => ({
      color: "#8f111b",
      weight: 1.5,
      opacity: 1,
      fillColor: "#d62839",
      fillOpacity: 0.48
    }),
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const popup = [
        "<strong>" + (p.name_uk || "Історична територія") + "</strong>",
        "<div>Попередня належність: " + (p.former_state || "не вказано") + "</div>",
        "<div>Період: " + (p.period || "не вказано") + "</div>",
        "<div>" + (p.event || "") + "</div>",
        "<div><strong>Точність:</strong> " + (p.confidence || "потребує перевірки") + "</div>"
      ].join("");
      layer.bindPopup(popup);
    }
  });

  fetch("data/historical-territories.geojson")
    .then(response => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(data => {
      historicalLayer.addData(data);
      historicalLayer.addTo(map);
      L.control.layers(null, {
        "Історичні території (червоний шар)": historicalLayer
      }, { collapsed: false }).addTo(map);
      if (layerStatus) {
        layerStatus.textContent = "Перший контур додано. Він схематичний і потребує уточнення.";
      }
    })
    .catch(error => {
      console.error("Не вдалося завантажити історичний шар:", error);
      if (layerStatus) {
        layerStatus.textContent = "Історичний шар не завантажився. Перевірте файл GeoJSON.";
      }
    });

  window.ukraineOverviewMap = map;
})();