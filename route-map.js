// route-map.js — окремий модуль для візуалізації та оптимізації маршруту

const RouteMapModule = (() => {
  let mapInstance = null;
  let mapLayerGroup = null;

  // Розрахунок відстані (км) між двома точками за формулою гаверсинусів
  function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Оптимізація порядку точок (алгоритм найближчого сусіда від першої точки)
  function optimizeLocations(items) {
    if (!items || items.length < 3) return items;

    const visited = [items[0]];
    const remaining = items.slice(1);

    while (remaining.length > 0) {
      const current = visited[visited.length - 1];
      let nearestIdx = 0;
      let minDist = Infinity;

      remaining.forEach((candidate, idx) => {
        const d = getDistanceKm(current.lat, current.lng, candidate.lat, candidate.lng);
        if (d < minDist) {
          minDist = d;
          nearestIdx = idx;
        }
      });

      visited.push(remaining.splice(nearestIdx, 1)[0]);
    }

    return visited;
  }

  // Витягуємо читабельну назву місця з оригінального посилання Google Maps або беремо title + district
  function getPlaceQueryForMaps(item) {
    if (item.mapsUrl) {
      const match = item.mapsUrl.match(/\/maps\/place\/([^\/]+)/);
      if (match && match[1]) {
        try {
          const decoded = decodeURIComponent(match[1].replace(/\+/g, " ")).trim();
          if (decoded) {
            return `${decoded}, ${item.district || "Gdańsk"}`;
          }
        } catch (e) {
          // Якщо декодування не вдалося — використовуємо fallback нижче
        }
      }
    }
    return `${item.title}, ${item.district || "Gdańsk"}`;
  }

  // Генерація посилання на багатоточковий маршрут у Google Maps із назвами місць
  function buildGoogleMapsRouteUrl(items) {
    if (!items || items.length === 0) return "";
    if (items.length === 1) {
      return items[0].mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getPlaceQueryForMaps(items[0]))}`;
    }

    const origin = encodeURIComponent(getPlaceQueryForMaps(items[0]));
    const destination = encodeURIComponent(getPlaceQueryForMaps(items[items.length - 1]));
    const waypoints = items
      .slice(1, -1)
      .map((i) => encodeURIComponent(getPlaceQueryForMaps(i)))
      .join("%7C");

    let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=walking`;
    if (waypoints) {
      url += `&waypoints=${waypoints}`;
    }
    return url;
  }

  // Рендер інтерактивної мапи OpenStreetMap у контейнері
  function render(items) {
    const mapSection = document.getElementById("route-map-section");
    if (!mapSection) return;

    if (!items || items.length === 0) {
      mapSection.classList.add("hidden");
      return;
    }

    mapSection.classList.remove("hidden");

    const optBtn = document.getElementById("optimize-btn");
    if (optBtn) {
      optBtn.style.display = items.length >= 3 ? "inline-block" : "none";
    }

    const gmapsLink = document.getElementById("google-maps-route-link");
    if (gmapsLink) {
      gmapsLink.href = buildGoogleMapsRouteUrl(items);
    }

    if (!mapInstance) {
      mapInstance = L.map("route-map", { zoomControl: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(mapInstance);
      mapLayerGroup = L.layerGroup().addTo(mapInstance);
    }

    mapLayerGroup.clearLayers();

    const latLngs = [];
    let totalDist = 0;

    items.forEach((item, index) => {
      const point = [item.lat, item.lng];
      latLngs.push(point);

      if (index > 0) {
        totalDist += getDistanceKm(
          items[index - 1].lat,
          items[index - 1].lng,
          item.lat,
          item.lng
        );
      }

      const numberedIcon = L.divIcon({
        className: "",
        html: `<div class="custom-pin" style="width: 28px; height: 28px;">${index + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker(point, { icon: numberedIcon })
        .bindPopup(
          `<b>${index + 1}. ${item.title}</b><br><span style="color:#78716c;font-size:11px;">${item.district}</span>`
        )
        .addTo(mapLayerGroup);
    });

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: "#d97706",
        weight: 3.5,
        opacity: 0.9,
        dashArray: "6, 8",
      }).addTo(mapLayerGroup);
    }

    const distLabel = document.getElementById("route-distance-label");
    if (distLabel) {
      distLabel.textContent =
        items.length > 1
          ? `Орієнтовно ~${totalDist.toFixed(1)} км по прямій між точками`
          : "Додай ще 1 точку, щоб прокласти лінію маршруту";
    }

    setTimeout(() => {
      mapInstance.invalidateSize();
      if (latLngs.length === 1) {
        mapInstance.setView(latLngs[0], 14);
      } else {
        const bounds = L.latLngBounds(latLngs);
        mapInstance.fitBounds(bounds, { padding: [32, 32] });
      }
    }, 60);
  }

  return {
    render,
    optimizeLocations,
    buildGoogleMapsRouteUrl,
  };
})();