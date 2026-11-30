const htmlEl = document.documentElement;
if (localStorage.theme === "dark") htmlEl.classList.add("dark");
document.getElementById("toggleDark")?.addEventListener("click", () => {
  htmlEl.classList.toggle("dark");
  localStorage.theme = htmlEl.classList.contains("dark") ? "dark" : "light";
});

let allEpisodes20 = [];
let epPageIndex = 0;
const epPageSize = 10;
let sliderTimer = null;
let sliderCurrent = 0;

function renderCards(items, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items || !items.length) {
    el.innerHTML = "<p style='color:#888;font-size:12px;'>No hay entradas disponibles.</p>";
    return;
  }
  el.innerHTML = items.map(a => `
    <article class="card-item">
      <a href="${a.link}" title="${a.title}">
        <div class="card-thumb">
          <img loading="lazy" src="${a.image}" alt="${a.title}" />
          <span class="badge-top-right">${a.status}</span>
          <span class="badge-bottom-bar">${a.type} · ${a.sub}</span>
        </div>
        <h3 class="card-title">${a.title}</h3>
        <div class="card-sub">${a.published}</div>
      </a>
    </article>
  `).join("");
}

// Slider del Home: solo el nombre del anime segun label Series, TV, Movie, Special, OVA, ONA
function renderNameOnlySlider(items) {
  const wrap = document.getElementById("heroSliderWrap");
  if (!wrap || !items || !items.length) return;

  const allowedLabels = ["Series", "TV", "Movie", "Special", "OVA", "ONA"];
  const filtered = items.filter(it =>
    (it.categories || []).some(c => allowedLabels.includes(c))
  );
  const slides = (filtered.length ? filtered : items).slice(0, 6);
  sliderCurrent = 0;

  const paint = () => {
    const cur = slides[sliderCurrent];
    wrap.innerHTML = `
      <div class="name-slider-box">
        <div class="name-slider-main">
          <span class="name-slider-tag">${cur.matchedFormat || cur.type}</span>
          <a href="${cur.link}" class="name-slider-title">${cur.title}</a>
        </div>
        <div class="slider-dots">
          ${slides.map((s, idx) => `
            <button type="button" class="slider-dot ${idx === sliderCurrent ? "active" : ""}" data-idx="${idx}" title="${s.title}"></button>
          `).join("")}
        </div>
      </div>
    `;

    wrap.querySelectorAll(".slider-dot").forEach(btn => {
      btn.addEventListener("click", () => {
        sliderCurrent = Number(btn.dataset.idx);
        paint();
        startAuto();
      });
    });
  };

  const startAuto = () => {
    if (sliderTimer) clearInterval(sliderTimer);
    if (slides.length > 1) {
      sliderTimer = setInterval(() => {
        sliderCurrent = (sliderCurrent + 1) % slides.length;
        paint();
      }, 4500);
    }
  };

  paint();
  startAuto();
}

function renderEpisodesPage() {
  const start = epPageIndex * epPageSize;
  const pageItems = allEpisodes20.slice(start, start + epPageSize);
  renderCards(pageItems, "grid-episodes");

  const prevBtn = document.getElementById("btnPrevEp");
  const nextBtn = document.getElementById("btnNextEp");
  if (prevBtn) prevBtn.disabled = epPageIndex <= 0;
  if (nextBtn) nextBtn.disabled = start + epPageSize >= allEpisodes20.length;
}

function renderPopularSidebar(items) {
  const el = document.getElementById("sidebarPopular");
  if (!el || !items || !items.length) return;
  const top = items[0];
  const rest = items.slice(1, 5);
  el.innerHTML = `
    <a href="${top.link}" class="popular-hero" style="background-image:url('${top.image}')">
      <div class="popular-hero-inner">
        <div class="popular-hero-title">${top.title}</div>
        <div class="popular-hero-meta">
          <span>${(top.genres || []).slice(0, 3).join(", ") || top.type}</span>
          <span>★ 8.9</span>
        </div>
      </div>
    </a>
    ${rest.map((item, idx) => `
      <a class="popular-rank-item" href="${item.link}">
        <span class="rank-num">${idx + 2}</span>
        <img loading="lazy" src="${item.image}" alt="${item.title}" />
        <div class="rank-info">
          <div class="rank-title">${item.title}</div>
          <div class="rank-sub">${(item.genres || []).slice(0, 2).join(", ") || item.type}</div>
        </div>
      </a>
    `).join("")}
  `;
}

function renderSidebarExtras(seriesList) {
  const gEl = document.getElementById("sidebarGenres");
  if (gEl) {
    gEl.innerHTML = SITE_CONFIG.labels.genres.map(g =>
      `<a class="side-chip" href="./index.html?label=${encodeURIComponent(g)}"><span>${g}</span><span>#</span></a>`
    ).join("");
  }

  const sEl = document.getElementById("sidebarSeasons");
  if (sEl) {
    const seasons = ["Fall 2026", "Summer 2026", "Spring 2026", "Winter 2026", "Fall 2025", "Summer 2025"];
    sEl.innerHTML = seasons.map(s =>
      `<a class="season-row" href="./index.html?q=${encodeURIComponent(s.split(" ")[0])}"><span style="color:var(--color);font-weight:600;">${s}</span><span class="season-count">★</span></a>`
    ).join("");
  }

  const nEl = document.getElementById("sidebarNewSeries");
  if (nEl) {
    nEl.innerHTML = seriesList.slice(0, 5).map(a => `
      <a class="new-series-item" href="${a.link}">
        <img loading="lazy" src="${a.image}" alt="${a.title}" />
        <div>
          <div class="new-series-title">${a.title}</div>
          <div class="new-series-meta">Genres: ${(a.genres || []).join(", ") || a.type}</div>
          <div class="new-series-meta">${a.season} ${a.released}</div>
        </div>
      </a>
    `).join("");
  }

  const azEl = document.getElementById("azRow");
  if (azEl) {
    const chars = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
    azEl.innerHTML = chars.map(ch =>
      `<a class="az-btn" href="./index.html?view=az&letter=${encodeURIComponent(ch)}">${ch}</a>`
    ).join("");
  }
}

function renderSpecialView(viewMode, params, feedPool) {
  const box = document.getElementById("specialViewBox");
  const titleEl = document.getElementById("specialViewTitle");
  const bodyEl = document.getElementById("specialViewBody");
  const homeWrap = document.getElementById("homeSectionsWrap");

  box.style.display = "block";
  if (homeWrap) homeWrap.style.display = "none";

  // 1. Animelist: catalogo completo con buscador profesional y filtros
  if (viewMode === "animelist") {
    titleEl.textContent = "Animelist - Catalogo Completo";
    const seriesOnly = feedPool.filter(x => !x.isEpisode);
    const baseList = seriesOnly.length ? seriesOnly : feedPool;

    bodyEl.innerHTML = `
      <div class="catalog-toolbar">
        <input type="text" id="catalogSearchInput" class="catalog-input" placeholder="Buscar por titulo en todo el catalogo..." />
        <select id="catalogTypeFilter" class="catalog-select">
          <option value="">Todos los formatos</option>
          <option value="Series">Series</option>
          <option value="TV">TV</option>
          <option value="Movie">Movie</option>
          <option value="Special">Special</option>
          <option value="OVA">OVA</option>
          <option value="ONA">ONA</option>
        </select>
        <select id="catalogStatusFilter" class="catalog-select">
          <option value="">Todos los estados</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
      <div class="grid-5" id="catalogResultsGrid"></div>
    `;

    const applyCatalogFilters = () => {
      const term = (document.getElementById("catalogSearchInput").value || "").trim().toLowerCase();
      const fmt = document.getElementById("catalogTypeFilter").value;
      const st = document.getElementById("catalogStatusFilter").value;

      const filtered = baseList.filter(item => {
        const matchTerm = !term || item.title.toLowerCase().includes(term) || (item.genres || []).some(g => g.toLowerCase().includes(term));
        const matchFmt = !fmt || (item.categories || []).includes(fmt) || item.type === fmt;
        const matchSt = !st || item.status === st;
        return matchTerm && matchFmt && matchSt;
      });

      renderCards(filtered, "catalogResultsGrid");
    };

    applyCatalogFilters();
    document.getElementById("catalogSearchInput").addEventListener("input", applyCatalogFilters);
    document.getElementById("catalogTypeFilter").addEventListener("change", applyCatalogFilters);
    document.getElementById("catalogStatusFilter").addEventListener("change", applyCatalogFilters);
    return;
  }

  // 2. Horario: segun dias de estreno de los episodios (Lunes a Domingo)
  if (viewMode === "horario") {
    titleEl.textContent = "Horario de Estrenos por Dia";
    const days = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"];
    const dayIndexMap = {
      1: "Lunes",
      2: "Martes",
      3: "Miercoles",
      4: "Jueves",
      5: "Viernes",
      6: "Sabado",
      0: "Domingo"
    };

    const grouped = {};
    days.forEach(d => { grouped[d] = []; });

    feedPool.forEach(item => {
      let assignedDay = "";
      if (item.dayTag) {
        const norm = item.dayTag.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const found = days.find(d => d.toLowerCase() === norm.toLowerCase());
        if (found) assignedDay = found;
      }
      if (!assignedDay && item.published) {
        const parts = item.published.split("-");
        if (parts.length === 3) {
          const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          if (!Number.isNaN(dt.getTime())) {
            assignedDay = dayIndexMap[dt.getDay()];
          }
        }
      }
      if (!assignedDay) assignedDay = "Lunes";
      grouped[assignedDay].push(item);
    });

    bodyEl.innerHTML = `
      <div class="schedule-tabs" id="scheduleTabs">
        ${days.map((d, i) => `<button type="button" class="genre-tab ${i === 0 ? "active" : ""}" data-day="${d}">${d} (${grouped[d].length})</button>`).join("")}
      </div>
      <div class="grid-5" id="scheduleGrid"></div>
    `;

    const drawDay = (dayName) => renderCards(grouped[dayName] || [], "scheduleGrid");
    drawDay(days[0]);

    bodyEl.querySelectorAll("#scheduleTabs .genre-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        bodyEl.querySelectorAll("#scheduleTabs .genre-tab").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        drawDay(btn.dataset.day);
      });
    });
    return;
  }

  // 3. A-Z List: animes segun inicial del anime
  if (viewMode === "az") {
    const selectedLetter = (params.get("letter") || "A").toUpperCase();
    titleEl.textContent = `A-Z List · Inicial: ${selectedLetter}`;
    const chars = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

    bodyEl.innerHTML = `
      <div class="az-filter-bar">
        ${chars.map(ch => `<a class="az-btn ${ch === selectedLetter ? "active" : ""}" href="./index.html?view=az&letter=${encodeURIComponent(ch)}">${ch}</a>`).join("")}
      </div>
      <div class="grid-5" id="azResultsGrid"></div>
    `;

    const listForLetter = feedPool.filter(item => {
      const first = (item.title || "").trim().charAt(0).toUpperCase();
      if (selectedLetter === "#") return !/^[A-Z]$/.test(first);
      return first === selectedLetter;
    });

    renderCards(listForLetter, "azResultsGrid");
    return;
  }

  // Busqueda o etiqueta directa
  const q = params.get("q") || "";
  const labelParam = params.get("label") || "";
  titleEl.textContent = q ? `Resultados para: "${q}"` : `Seccion: ${labelParam}`;
  bodyEl.innerHTML = `<div class="grid-5" id="directFilterGrid"></div>`;

  AnimeAPI.getPosts({ query: q, label: labelParam, maxResults: 30 }).then(items => {
    renderCards(items, "directFilterGrid");
  });
}

async function initHome() {
  const params = new URLSearchParams(window.location.search);
  const viewMode = params.get("view") || (params.get("q") || params.get("label") ? "filter" : "home");

  document.querySelectorAll(".nav-links a").forEach(a => {
    const v = a.dataset.view;
    if ((viewMode === "home" && v === "home") ||
        (viewMode === "animelist" && v === "animelist") ||
        (viewMode === "horario" && v === "horario") ||
        (viewMode === "az" && v === "az") ||
        (params.get("label") === "Movie" && v === "movie") ||
        (params.get("label") === "ONA" && v === "ona")) {
      a.classList.add("active");
    }
  });

  const feedPool = await AnimeAPI.getPosts({ maxResults: 80 });

  // Slider con solo nombres segun labels Series, TV, Movie, Special, OVA, ONA
  renderNameOnlySlider(feedPool);

  // Nuevos Episodios: 20
  const epsPool = feedPool.filter(x => x.isEpisode);
  allEpisodes20 = (epsPool.length ? epsPool : feedPool).slice(0, 20);
  document.getElementById("count-episodes").textContent = allEpisodes20.length;
  renderEpisodesPage();

  document.getElementById("btnPrevEp")?.addEventListener("click", () => {
    epPageIndex = Math.max(0, epPageIndex - 1);
    renderEpisodesPage();
  });
  document.getElementById("btnNextEp")?.addEventListener("click", () => {
    if ((epPageIndex + 1) * epPageSize < allEpisodes20.length) {
      epPageIndex += 1;
      renderEpisodesPage();
    }
  });

  // Nuevas Series: 15
  const seriesByLabel = await AnimeAPI.getPosts({ label: "Series", maxResults: 15 });
  const seriesItems = (seriesByLabel.length ? seriesByLabel : feedPool.filter(x => !x.isEpisode && !x.isMovie && !x.isOvaOrOna)).slice(0, 15);
  document.getElementById("count-series").textContent = seriesItems.length;
  renderCards(seriesItems, "grid-series");
  renderSidebarExtras(seriesItems.length ? seriesItems : feedPool);

  // Movies: 10
  const moviesByLabel = await AnimeAPI.getPosts({ label: "Movie", maxResults: 10 });
  const movieItems = (moviesByLabel.length ? moviesByLabel : feedPool.filter(x => x.isMovie)).slice(0, 10);
  document.getElementById("count-movies").textContent = movieItems.length;
  renderCards(movieItems, "grid-movies");

  // OVA - ONA: 10
  const onaList = await AnimeAPI.getPosts({ label: "ONA", maxResults: 10 });
  const ovaList = await AnimeAPI.getPosts({ label: "OVA", maxResults: 10 });
  const mergedOvaOna = [...onaList, ...ovaList];
  const ovaOnaItems = (mergedOvaOna.length ? mergedOvaOna : feedPool.filter(x => x.isOvaOrOna)).slice(0, 10);
  document.getElementById("count-ova-ona").textContent = ovaOnaItems.length;
  renderCards(ovaOnaItems, "grid-ova-ona");

  AnimeAPI.getPopularTop5().then(d => renderPopularSidebar(d));

  if (viewMode !== "home") {
    renderSpecialView(viewMode, params, feedPool);
  }
}

document.getElementById("searchForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("searchInput").value.trim();
  window.location.href = `./index.html?q=${encodeURIComponent(val)}`;
});

initHome();