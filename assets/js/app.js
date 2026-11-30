const htmlEl = document.documentElement;
if (localStorage.theme === "dark") htmlEl.classList.add("dark");
document.getElementById("toggleDark")?.addEventListener("click", () => {
  htmlEl.classList.toggle("dark");
  localStorage.theme = htmlEl.classList.contains("dark") ? "dark" : "light";
});

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

function renderCards(items, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items || !items.length) {
    el.innerHTML = "<p style='color:#888;font-size:12px;'>No hay entradas disponibles.</p>";
    return;
  }
  el.innerHTML = items.map(a => `
    <article class="card-item">
      <a href="/ver.html?id=${encodeURIComponent(a.id)}" title="${escapeHtml(a.title)}">
        <div class="card-thumb">
          <img loading="lazy" src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" />
          <span class="badge-top-right">${escapeHtml(a.status)}</span>
          <span class="badge-bottom-bar">${escapeHtml(a.type)} · ${escapeHtml(a.sub)}</span>
        </div>
        <h3 class="card-title">${escapeHtml(a.title)}</h3>
        <div class="card-sub">${escapeHtml(a.published)}</div>
      </a>
    </article>
  `).join("");
}

async function initPage() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q") || "";
  const letter = (params.get("letter") || "A").toUpperCase();
  const hasViewParam = params.has("view");
  const view = params.get("view") || (q ? "search" : (hasViewParam ? "animelist" : "home"));

  document.querySelectorAll(".nav-links a").forEach(a => {
    a.classList.toggle("active", a.dataset.view === view);
  });

  const titleEl = document.getElementById("pageSectionTitle");
  const bodyEl = document.getElementById("pageSectionBody");

  try {
    const pool = await AnimeAPI.getPosts({ maxResults: 120 });
    const seriesPool = pool.filter(x => !x.isEpisode);
    const baseCatalog = seriesPool.length ? seriesPool : pool;

    if (view === "search") {
      titleEl.textContent = `Resultados para: "${q}"`;
      const qLower = q.toLowerCase();
      const filtered = q ? pool.filter(x => String(x.title || "").toLowerCase().includes(qLower)) : pool;
      bodyEl.innerHTML = `<div class="grid-5" id="searchGrid"></div>`;
      renderCards(filtered, "searchGrid");
      return;
    }

    if (view === "horario") {
      titleEl.textContent = "Horario";
      const days = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"];
      const dayIdxMap = { 1: "Lunes", 2: "Martes", 3: "Miercoles", 4: "Jueves", 5: "Viernes", 6: "Sabado", 0: "Domingo" };
      const grouped = {};
      days.forEach(d => { grouped[d] = []; });

      pool.forEach(item => {
        let day = "";
        if (item.dayTag) {
          const cleanDay = item.dayTag.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const hit = days.find(d => d.toLowerCase() === cleanDay.toLowerCase());
          if (hit) day = hit;
        }
        if (!day && item.published) {
          const p = item.published.split("-");
          if (p.length === 3) {
            const dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
            if (!Number.isNaN(dt.getTime())) day = dayIdxMap[dt.getDay()];
          }
        }
        if (!day) day = "Lunes";
        grouped[day].push(item);
      });

      bodyEl.innerHTML = `
        <div class="schedule-tabs" id="dayTabs">
          ${days.map((d, i) => `<button type="button" class="genre-tab ${i === 0 ? "active" : ""}" data-day="${d}">${d}</button>`).join("")}
        </div>
        <div class="grid-5" id="horarioGrid"></div>
      `;

      renderCards(grouped[days[0]], "horarioGrid");
      bodyEl.querySelectorAll("#dayTabs .genre-tab").forEach(btn => {
        btn.addEventListener("click", () => {
          bodyEl.querySelectorAll("#dayTabs .genre-tab").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          renderCards(grouped[btn.dataset.day] || [], "horarioGrid");
        });
      });
      return;
    }

    if (view === "az") {
      titleEl.textContent = `A-Z List · ${letter}`;
      const chars = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
      bodyEl.innerHTML = `
        <div class="az-filter-bar">
          ${chars.map(ch => `<a class="az-btn ${ch === letter ? "active" : ""}" href="/?view=az&letter=${encodeURIComponent(ch)}">${ch}</a>`).join("")}
        </div>
        <div class="grid-5" id="azGrid"></div>
      `;

      const matches = baseCatalog.filter(item => {
        const first = String(item.title || "").trim().charAt(0).toUpperCase();
        if (letter === "#") return !/^[A-Z]$/.test(first);
        return first === letter;
      });
      renderCards(matches, "azGrid");
      return;
    }

    titleEl.textContent = view === "home" ? "Home · Animelist" : "Animelist";
    bodyEl.innerHTML = `<div class="grid-5" id="animelistGrid"></div>`;
    renderCards(baseCatalog, "animelistGrid");
  } catch (err) {
    titleEl.textContent = "Error al cargar";
    bodyEl.innerHTML = `<p style="color:#ef4444;font-size:12px;">No se pudo obtener el catalogo. Revisa config.js o la conexion.</p>`;
  }
}

document.getElementById("searchForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("searchInput").value.trim();
  window.location.href = val ? `/?q=${encodeURIComponent(val)}` : "/";
});

initPage();