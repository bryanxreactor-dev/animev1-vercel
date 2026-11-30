const htmlEl = document.documentElement;
if (localStorage.theme === "dark") htmlEl.classList.add("dark");
document.getElementById("toggleDark")?.addEventListener("click", () => {
  htmlEl.classList.toggle("dark");
  localStorage.theme = htmlEl.classList.contains("dark") ? "dark" : "light";
});

let epStartIndex = 1;
const epPageSize = 9;

function renderPosterCards(items, id, landscape = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!items || !items.length) {
    el.innerHTML = "<p style='color:#888;font-size:12px;'>Sin entradas disponibles.</p>";
    return;
  }
  el.innerHTML = items.map(a => `
    <article class="card-item">
      <a href="${a.link}" title="${a.title}">
        <div class="card-thumb ${landscape ? "landscape" : ""}">
          <img loading="lazy" src="${a.image}" alt="${a.title}" />
          <span class="badge-top-right">${a.status}</span>
          ${landscape ? `<span class="badge-bottom-left">${a.sub}</span>` : `<span class="badge-bottom-bar">${a.type} · ${a.sub}</span>`}
        </div>
        <h3 class="card-title">${a.title}</h3>
        <div class="card-sub">${a.published}</div>
      </a>
    </article>
  `).join("");
}

function renderHero(item) {
  const wrap = document.getElementById("heroBannerWrap");
  if (!wrap || !item) return;
  wrap.innerHTML = `
    <div class="hero-card" style="background-image:url('${item.image}')">
      <div class="hero-content">
        <span class="hero-badge">${item.status}</span>
        <h1 class="hero-title">${item.title}</h1>
        <div class="hero-subline">★ 8.8 · ${item.season} ${item.released} · ${item.type} · ${item.sub}</div>
        <p class="hero-desc">${item.snippet}</p>
        <div class="hero-genres">${(item.genres || []).slice(0, 5).map(g => `<span class="hero-genre">${g}</span>`).join("")}</div>
        <a class="btn-watch-now" href="${item.link}">▶ Watch Now</a>
      </div>
    </div>
  `;
}

function renderPopularSidebar(items) {
  const el = document.getElementById("sidebarPopular");
  if (!el || !items.length) return;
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
    const letters = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    azEl.innerHTML = letters.map(l =>
      `<a class="az-btn" href="./index.html?q=${encodeURIComponent(l === "#" ? "" : l)}">${l}</a>`
    ).join("");
  }
}

async function loadEpisodesPage() {
  const all = await AnimeAPI.getPosts({ maxResults: 30 });
  const eps = all.filter(x => x.isEpisode);
  const list = eps.length ? eps : all;
  const slice = list.slice(epStartIndex - 1, epStartIndex - 1 + epPageSize);
  renderPosterCards(slice, "grid-episodes", true);
  document.getElementById("btnPrevEp").disabled = epStartIndex <= 1;
  document.getElementById("btnNextEp").disabled = epStartIndex + epPageSize > list.length;
}

async function initHome() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q");
  const labelParam = params.get("label");
  const az = params.get("az");

  if (q || labelParam || az) {
    const box = document.getElementById("filterBox");
    box.style.display = "block";
    document.getElementById("filterTitle").textContent = q
      ? `Resultados: "${q}"`
      : labelParam
        ? `Categoría: ${labelParam}`
        : "Catálogo A-Z";
    const results = await AnimeAPI.getPosts({ query: q || "", label: labelParam || "", maxResults: 25 });
    renderPosterCards(results, "grid-filter");
  }

  const series = await AnimeAPI.getPosts({ label: "Series", maxResults: 15 });
  const mainSeries = series.length ? series : await AnimeAPI.getPosts({ maxResults: 15 });

  renderHero(mainSeries[0]);
  renderPosterCards(mainSeries.slice(0, 5), "grid-updates");
  renderSidebarExtras(mainSeries);

  loadEpisodesPage();
  document.getElementById("btnPrevEp")?.addEventListener("click", () => {
    epStartIndex = Math.max(1, epStartIndex - epPageSize);
    loadEpisodesPage();
  });
  document.getElementById("btnNextEp")?.addEventListener("click", () => {
    epStartIndex += epPageSize;
    loadEpisodesPage();
  });

  AnimeAPI.getPosts({ label: "Movie", maxResults: 3 }).then(d => renderPosterCards(d, "grid-movies", true));
  AnimeAPI.getPosts({ label: "Completed", maxResults: 10 }).then(d => renderPosterCards(d, "grid-completed"));
  AnimeAPI.getPopularTop5().then(d => renderPopularSidebar(d));

  const tabsWrap = document.getElementById("genreTabs");
  if (tabsWrap) {
    const genres = SITE_CONFIG.labels.genres.slice(0, 5);
    tabsWrap.innerHTML = genres.map((g, i) =>
      `<span class="genre-tab ${i === 0 ? "active" : ""}" data-genre="${g}">${g}</span>`
    ).join("");
    const loadGenre = (g) => AnimeAPI.getPosts({ label: g, maxResults: 5 }).then(d => renderPosterCards(d, "grid-reco"));
    loadGenre(genres[0]);
    tabsWrap.addEventListener("click", (e) => {
      if (!e.target.classList.contains("genre-tab")) return;
      tabsWrap.querySelectorAll(".genre-tab").forEach(t => t.classList.remove("active"));
      e.target.classList.add("active");
      loadGenre(e.target.dataset.genre);
    });
  }
}

document.getElementById("searchForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("searchInput").value.trim();
  window.location.href = `./index.html?q=${encodeURIComponent(val)}`;
});

initHome();