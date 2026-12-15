// home-points.js — модуль керування домашніми базами та точкою старту

const HomePointsModule = (() => {
  let homeLocations = [];
  let selectedStartId = null;

  function init(allLocations) {
    homeLocations = allLocations.filter((item) => item.category === "home");
    if (homeLocations.length > 0 && !selectedStartId) {
      selectedStartId = homeLocations[0].id;
    }
  }

  function getSelectedStart() {
    if (!selectedStartId) return homeLocations[0] || null;
    return homeLocations.find((h) => h.id === selectedStartId) || homeLocations[0] || null;
  }

  function setStartById(id) {
    selectedStartId = Number(id);
  }

  function syncWithDate(defaultHomeIndex) {
    if (homeLocations[defaultHomeIndex]) {
      selectedStartId = homeLocations[defaultHomeIndex].id;
    }
  }

  // Повертає повний ланцюжок: [Старт, ...обрані точки] (без дубля, якщо старт уже перший у списку)
  function buildFullRoute(waypoints) {
    const start = getSelectedStart();
    if (!start) return waypoints;
    if (waypoints.length > 0 && waypoints[0].id === start.id) {
      return waypoints;
    }
    return [start, ...waypoints];
  }

  // Рендер перемикача двох домівок у вікні кошика
  function renderSelector(containerId, onSelectCallback) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (homeLocations.length === 0) {
      container.innerHTML = "";
      return;
    }

    const current = getSelectedStart();
    container.innerHTML = homeLocations
      .map((home) => {
        const isSelected = current && home.id === current.id;
        return `
          <button
            type="button"
            data-home-id="${home.id}"
            class="home-start-btn text-left p-2.5 rounded-xl border transition-all ${
              isSelected
                ? "bg-amber-900 text-white border-amber-900 shadow-xs"
                : "bg-white text-stone-700 border-stone-200 hover:border-stone-300"
            }"
          >
            <div class="text-xs font-bold leading-snug">🏠 ${home.title}</div>
            <div class="text-[10px] mt-0.5 ${isSelected ? "text-amber-200" : "text-stone-400"}">
              ${home.district}${home.note ? ` • ${home.note}` : ""}
            </div>
          </button>
        `;
      })
      .join("");

    container.querySelectorAll(".home-start-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setStartById(btn.dataset.homeId);
        renderSelector(containerId, onSelectCallback);
        if (onSelectCallback) onSelectCallback();
      });
    });
  }

  return {
    init,
    getSelectedStart,
    syncWithDate,
    buildFullRoute,
    renderSelector,
  };
})();