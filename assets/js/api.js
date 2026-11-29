const AnimeAPI = {
  fetchJSONP(url) {
    return new Promise((resolve) => {
      const cbName = "cb_" + Math.random().toString(36).substring(2, 10);
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        delete window[cbName];
        script.remove();
        resolve({ feed: { entry: [] } });
      }, 9000);

      window[cbName] = (data) => {
        clearTimeout(timer);
        delete window[cbName];
        script.remove();
        resolve(data || { feed: { entry: [] } });
      };

      script.onerror = () => {
        clearTimeout(timer);
        delete window[cbName];
        script.remove();
        resolve({ feed: { entry: [] } });
      };

      const sep = url.includes("?") ? "&" : "?";
      script.src = `${url}${sep}alt=json-in-script&callback=${cbName}`;
      document.body.appendChild(script);
    });
  },

  cleanText(htmlStr) {
    const tmp = document.createElement("div");
    tmp.innerHTML = htmlStr || "";
    return (tmp.textContent || tmp.innerText || "").trim();
  },

  parseEntry(entry) {
    const idRaw = entry.id?.$t || "";
    const matchId = idRaw.match(/post-(\d+)/);
    const postId = matchId ? matchId[1] : idRaw.split("-").pop() || String(Math.random()).slice(2, 8);

    const title = entry.title?.$t || "Sin título";
    const published = entry.published?.$t ? entry.published.$t.split("T")[0] : "";
    const updated = entry.updated?.$t ? entry.updated.$t.split("T")[0] : published;
    const author = entry.author?.[0]?.name?.$t || "Animev1";
    const categories = (entry.category || []).map(c => c.term);
    const contentHTML = entry.content?.$t || entry.summary?.$t || "";
    const plainText = this.cleanText(contentHTML);

    let thumb = entry.media$thumbnail?.url || "";
    if (thumb) {
      thumb = thumb.replace(/\/s\d+(-c)?\//, "/w320-h440-rw/");
    } else {
      const imgMatch = contentHTML.match(/<img[^>]+src=["']([^"']+)["']/i);
      thumb = imgMatch ? imgMatch[1] : "https://via.placeholder.com/300x420/1c1c21/ffffff?text=Animev1";
    }

    const type = categories.find(c => SITE_CONFIG.labels.types.includes(c.replace("Eps. ", ""))) || "TV";
    const status = categories.find(c => SITE_CONFIG.labels.status.includes(c.replace("Eps. ", ""))) || "Ongoing";
    const sub = categories.find(c => SITE_CONFIG.labels.subbed.includes(c)) || "Sub";
    const genres = categories.filter(c => SITE_CONFIG.labels.genres.includes(c));
    const season = categories.find(c => ["Winter", "Spring", "Summer", "Fall"].includes(c)) || "-";
    const yearMatch = categories.find(c => /^(19|20)\d{2}$/.test(c));
    const released = yearMatch || (published ? published.slice(0, 4) : "-");
    const epsLabel = categories.find(c => /^eps\.?\s*\d+/i.test(c)) || "-";

    const isEpisode =
      categories.some(c => /episode|episodio|eps\.|cap[ií]tulo/i.test(c)) ||
      /\b(episodio|episode|ep\.?|cap\.?|cap[ií]tulo)\s*\d+/i.test(title);

    const snippet = plainText.slice(0, 320) + (plainText.length > 320 ? "..." : "");

    return {
      id: postId,
      title,
      published,
      updated,
      author,
      categories,
      genres,
      type,
      status,
      sub,
      season,
      released,
      epsLabel,
      image: thumb,
      contentHTML,
      snippet,
      isEpisode,
      link: `./ver.html?id=${encodeURIComponent(postId)}`
    };
  },

  async getPosts({ label = "", maxResults = 15, startIndex = 1, query = "" } = {}) {
    if (SITE_CONFIG.DATA_SOURCE === "firebase") {
      const res = await fetch(`${SITE_CONFIG.firebaseMainURL}/catalogo.json`);
      const data = await res.json();
      let list = data ? Object.values(data) : [];
      if (label) {
        list = list.filter(item =>
          (item.categories || []).some(c => c.toLowerCase() === label.toLowerCase())
        );
      }
      if (query) {
        list = list.filter(item => item.title.toLowerCase().includes(query.toLowerCase()));
      }
      return list.slice(startIndex - 1, startIndex - 1 + maxResults);
    }

    let endpoint = `${SITE_CONFIG.bloggerUrl}/feeds/posts/default`;
    if (label) endpoint += `/-/${encodeURIComponent(label)}`;
    endpoint += `?max-results=${maxResults}&start-index=${startIndex}`;
    if (query) endpoint += `&q=${encodeURIComponent(query)}`;

    const raw = await this.fetchJSONP(endpoint);
    const entries = raw.feed?.entry || [];
    return entries.map(e => this.parseEntry(e));
  },

  async getPostById(postId) {
    if (SITE_CONFIG.DATA_SOURCE === "firebase") {
      const res = await fetch(`${SITE_CONFIG.firebaseMainURL}/catalogo/${postId}.json`);
      return await res.json();
    }

    const endpoint = `${SITE_CONFIG.bloggerUrl}/feeds/posts/default/${encodeURIComponent(postId)}`;
    const raw = await this.fetchJSONP(endpoint);
    if (raw.entry) return this.parseEntry(raw.entry);

    const fallbackRaw = await this.fetchJSONP(`${SITE_CONFIG.bloggerUrl}/feeds/posts/default?max-results=150`);
    const entries = fallbackRaw.feed?.entry || [];
    const parsed = entries.map(e => this.parseEntry(e));
    return parsed.find(p => String(p.id) === String(postId)) || null;
  },

  async getEpisodesForSeries(serie) {
    if (!serie) return [];

    const ignoredLabels = new Set([
      "Series", "Anime", "Movie", "ONA", "OVA", "TV", "Donghua", "Special",
      "Completed", "Ongoing", "Upcoming", "Hiatus", "Sub", "Latino", "Raw",
      "Episode", "Episodio", ...SITE_CONFIG.labels.genres
    ]);

    const candidateLabels = (serie.categories || []).filter(
      cat => !ignoredLabels.has(cat) && !/^(eps\.?|season|winter|spring|summer|fall|\d{4})$/i.test(cat)
    );

    let collected = [];

    for (const lbl of candidateLabels.slice(0, 3)) {
      const posts = await this.getPosts({ label: lbl, maxResults: 150 });
      collected.push(...posts);
    }

    if (!collected.length) {
      const shortTitle = serie.title.split(/[:\-–(]/)[0].trim();
      if (shortTitle.length >= 3) {
        const byQuery = await this.getPosts({ query: shortTitle, maxResults: 100 });
        collected.push(...byQuery);
      }
    }

    const uniqueMap = new Map();
    const baseTitleLower = serie.title.toLowerCase().split(/[:\-–(]/)[0].trim();

    for (const item of collected) {
      if (String(item.id) === String(serie.id)) continue;
      const matchesTitle = baseTitleLower.length >= 3 && item.title.toLowerCase().includes(baseTitleLower);
      if (item.isEpisode || matchesTitle) {
        uniqueMap.set(String(item.id), item);
      }
    }

    return Array.from(uniqueMap.values());
  },

  // Obtiene 5 animes populares/recomendados ordenados por vistas en Firebase o etiquetas
  async getPopularAndRecommended(limit = 5, genreHint = "") {
    let posts = await this.getPosts({ label: genreHint || "Series", maxResults: 25 });
    if (!posts.length) posts = await this.getPosts({ maxResults: 25 });

    try {
      const res = await fetch(`${SITE_CONFIG.firebaseViewsConfig.databaseURL}/vistas.json`);
      const viewsMap = await res.json();
      if (viewsMap && typeof viewsMap === "object") {
        posts.sort((a, b) => (Number(viewsMap[b.id]) || 0) - (Number(viewsMap[a.id]) || 0));
      }
    } catch (_) {
      // Si no hay respuesta de vistas, mantiene el orden del feed
    }

    return posts.slice(0, limit);
  }
};