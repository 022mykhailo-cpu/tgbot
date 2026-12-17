(() => {
  "use strict";

  const mapElement = document.getElementById("map");
  const layerStatus = document.getElementById("history-layer-status");
  const occupiedStatus = document.getElementById("occupied-layer-status");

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
  }).setView([50.5, 34.5], 4);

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

  const overlaysControl = L.control.layers(null, {}, { collapsed: false }).addTo(map);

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

  const occupiedLayer = L.geoJSON(null, {
    style: () => ({
      color: "#8a3b12",
      weight: 1.8,
      opacity: 1,
      fillColor: "#ef8354",
      fillOpacity: 0.42
    }),
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const popup = [
        "<strong>" + (p.name_uk || "Територія України") + "</strong>",
        "<div><strong>Статус:</strong> " + (p.status_uk || "потребує перевірки") + "</div>",
        "<div><strong>Період:</strong> " + (p.since || "не вказано") + "</div>",
        "<div><strong>Точність:</strong> " + (p.confidence || "оглядова") + "</div>",
        "<div>" + (p.note || "") + "</div>",
        p.source_url ? '<div><a href="' + p.source_url + '" target="_blank" rel="noopener">Джерело</a></div>' : ""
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
      overlaysControl.addOverlay(historicalLayer, "Історичні території (червоний шар)");
      if (layerStatus) {
        layerStatus.textContent = "Перший контур додано. Він схематичний і потребує уточнення.";
      }
    })
    .catch(error => {
      console.error("Не вдалося завантажити історичний шар:", error);
      if (layerStatus) layerStatus.textContent = "Історичний шар не завантажився. Перевірте GeoJSON.";
    });

  fetch("data/occupied-ukraine.geojson")
    .then(response => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(data => {
      occupiedLayer.addData(data);
      occupiedLayer.addTo(map);
      overlaysControl.addOverlay(occupiedLayer, "Тимчасово окуповані території України");
      if (occupiedStatus) {
        occupiedStatus.textContent = "Додано оглядовий контур Кримського півострова. Материкові території ще не нанесені: для них потрібна перевірка актуального офіційного переліку.";
      }
    })
    .catch(error => {
      console.error("Не вдалося завантажити шар окупованих територій:", error);
      if (occupiedStatus) occupiedStatus.textContent = "Шар окупованих територій не завантажився. Перевірте GeoJSON.";
    });

  window.ukraineOverviewMap = map;
})();