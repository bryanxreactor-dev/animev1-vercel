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

function renderAutoSlider6(items) {
  const wrap = document.getElementById("heroSliderWrap");
  if (!wrap || !items || !items.length) return;

  const slides = items.slice(0, 6);
  sliderCurrent = 0;

  const drawSlide = () => {
    const item = slides[sliderCurrent];
    wrap.innerHTML = `
      <div class="slider-box" style="background-image:url('${item.image}')">
        <div class="slider-inner">
          <img class="slider-poster" src="${item.image}" alt="${item.title}" />
          <div class="slider-info">
            <span class="hero-badge">${item.status}</span>
            <h1 class="hero-title">${item.title}</h1>
            <div class="hero-subline">★ 8.8 · ${item.season} ${item.released} · ${item.type} · ${item.sub}</div>
            <p class="hero-desc">${item.snippet}</p>
            <div class="hero-genres">${(item.genres || []).slice(0, 5).map(g => `<span class="hero-genre">${g}</span>`).join("")}</div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <a class="btn-watch-now" href="${item.link}">▶ Watch Now</a>
              <div class="slider-dots">
                ${slides.map((_, i) => `<button type="button" class="slider-dot ${i === sliderCurrent ? "active" : ""}" data-idx="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    wrap.querySelectorAll(".slider-dot").forEach(btn => {
      btn.addEventListener("click", () => {
        sliderCurrent = Number(btn.dataset.idx);
        drawSlide();
        restartSliderAuto();
      });
    });
  };

  const restartSliderAuto = () => {
    if (sliderTimer) clearInterval(sliderTimer);
    if (slides.length > 1) {
      sliderTimer = setInterval(() => {
        sliderCurrent = (sliderCurrent + 1) % slides.length;
        drawSlide();
      }, 5000);
    }
  };

  drawSlide();
  restartSliderAuto();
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
    azEl.innerHTML = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(l =>
      `<a class="az-btn" href="./index.html?q=${encodeURIComponent(l === "#" ? "" : l)}">${l}</a>`
    ).join("");
  }
}

async function initHome() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q");
  const labelParam = params.get("label");
  const az = params.get("az");
  const schedule = params.get("schedule");

  if (q || labelParam || az || schedule) {
    const box = document.getElementById("filterBox");
    box.style.display = "block";
    document.getElementById("filterTitle").textContent = q
      ? `Resultados: "${q}"`
      : labelParam
        ? `Categoría: ${labelParam}`
        : schedule
          ? "Horario de Emisión"
          : "Catálogo A-Z";
    const results = await AnimeAPI.getPosts({
      query: q || "",
      label: labelParam || (schedule ? "Ongoing" : ""),
      maxResults: 25
    });
    renderCards(results, "grid-filter");
  }

  const feedPool = await AnimeAPI.getPosts({ maxResults: 80 });

  // Slider automático con 6 animes
  const sliderCandidates = feedPool.filter(x => !x.isEpisode);
  renderAutoSlider6((sliderCandidates.length ? sliderCandidates : feedPool).slice(0, 6));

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
}

document.getElementById("searchForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("searchInput").value.trim();
  window.location.href = `./index.html?q=${encodeURIComponent(val)}`;
});

initHome();