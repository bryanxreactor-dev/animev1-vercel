// Modo oscuro persistente
const htmlEl = document.documentElement;
if (localStorage.theme === "dark") htmlEl.classList.add("dark");
document.getElementById("toggleDark")?.addEventListener("click", () => {
  htmlEl.classList.toggle("dark");
  localStorage.theme = htmlEl.classList.contains("dark") ? "dark" : "light";
});

function renderCards(items, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items.length) {
    el.innerHTML = "<p>No se encontraron entradas.</p>";
    return;
  }
  el.innerHTML = items.map(a => `
    <article class="anime-card">
      <a href="${a.link}" title="${a.title}">
        <div class="thumb-wrap">
          <img loading="lazy" src="${a.image}" alt="${a.title}" />
          <span class="badge-status">${a.status}</span>
          <span class="badge-type">${a.type}</span>
        </div>
        <h3 class="card-title">${a.title}</h3>
        <div class="card-meta">${a.genres.slice(0, 2).join(", ") || a.published}</div>
      </a>
    </article>
  `).join("");
}

function renderSideList(items, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = items.map(a => `
    <a class="side-item" href="${a.link}">
      <img loading="lazy" src="${a.image}" alt="${a.title}" />
      <div class="side-info">
        <h4>${a.title}</h4>
        <span>${a.genres.slice(0, 3).join(", ")}</span>
        <span>${a.type} · ${a.status}</span>
      </div>
    </a>
  `).join("");
}

async function initHome() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q");
  const labelParam = params.get("label");

  if (q || labelParam) {
    const box = document.getElementById("searchBox");
    box.style.display = "block";
    document.getElementById("searchTitle").textContent = q ? `Búsqueda: ${q}` : `Categoría: ${labelParam}`;
    const results = await AnimeAPI.getPosts({ query: q || "", label: labelParam || "", maxResults: 20 });
    renderCards(results, "grid-search");
  }

  // Cargar bloques principales
  AnimeAPI.getPosts({ label: "Series", maxResults: 10 }).then(d => renderCards(d, "grid-updates"));
  AnimeAPI.getPosts({ label: "Episode", maxResults: 10 }).then(d => renderCards(d, "grid-episodes"));
  AnimeAPI.getPosts({ label: "Movie", maxResults: 5 }).then(d => renderCards(d, "grid-movies"));
  AnimeAPI.getPosts({ label: "Series", maxResults: 8 }).then(d => renderSideList(d, "list-new-series"));
  AnimeAPI.getPosts({ label: "ONA", maxResults: 6 }).then(d => renderSideList(d, "list-ona"));

  // Tabs de recomendación por género
  const tabsWrap = document.getElementById("genreTabs");
  if (tabsWrap) {
    const genres = SITE_CONFIG.labels.genres.slice(0, 6);
    tabsWrap.innerHTML = genres.map((g, i) =>
      `<span class="genre-tab ${i === 0 ? "active" : ""}" data-genre="${g}">${g}</span>`
    ).join("");

    const loadGenre = (g) => {
      AnimeAPI.getPosts({ label: g, maxResults: 5 }).then(d => renderCards(d, "grid-reco"));
    };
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
  if (val) window.location.href = `/?q=${encodeURIComponent(val)}`;
});

initHome();