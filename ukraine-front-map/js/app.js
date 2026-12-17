(() => {
  "use strict";

  const mapElement = document.getElementById("map");
  if (!mapElement || typeof L === "undefined") {
    if (mapElement) {
      mapElement.textContent = "Не вдалося завантажити бібліотеку карти. Перевірте підключення до інтернету.";
    }
    return;
  }

  const map = L.map("map", {
    zoomControl: true,
    scrollWheelZoom: false,
    minZoom: 5,
    maxZoom: 10
  }).setView([48.7, 31.2], 6);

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

  window.ukraineOverviewMap = map;
})();
