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

  extractIframes(htmlStr) {
    const list = [];
    const re = /<iframe[^>]+src=["']([^"']+)["'][^>]*>/gi;
    let m;
    while ((m = re.exec(htmlStr || "")) !== null) {
      if (m[1]) list.push(m[1]);
    }
    return list;
  },

  extractPlayers(htmlStr) {
    const players = [];
    const iframes = this.extractIframes(htmlStr);
    iframes.forEach((src, i) => {
      players.push({ label: `Server ${i + 1}`, url: src });
    });

    const linkRe = /<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([^<]+)<\/a>/gi;
    let m;
    while ((m = linkRe.exec(htmlStr || "")) !== null) {
      const href = m[1];
      const txt = (m[2] || "").trim();
      if (/player|embed|stream|server|vid|moon|mp4|upns|rpm|dark/i.test(href + " " + txt)) {
        players.push({ label: txt || "External Server", url: href });
      }
    }
    return players;
  },

  parseEntry(entry) {
    const idRaw = entry.id?.$t || "";
    const matchId = idRaw.match(/post-(\d+)/);
    const postId = matchId ? matchId[1] : idRaw.split("-").pop() || String(Math.random()).slice(2, 8);

    const title = entry.title?.$t || "Sin titulo";
    const published = entry.published?.$t ? entry.published.$t.split("T")[0] : "";
    const updated = entry.updated?.$t ? entry.updated.$t.split("T")[0] : published;
    const author = entry.author?.[0]?.name?.$t || "Animev1";
    const categories = (entry.category || []).map(c => c.term);
    const rawHTML = entry.content?.$t || entry.summary?.$t || "";

    const cleanHTML = rawHTML
      .replace(/<[^>]*id=["'][^"']*download[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "")
      .replace(/<[^>]*class=["'][^"']*download[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, "");

    const plainText = this.cleanText(cleanHTML);
    const iframes = this.extractIframes(cleanHTML);
    const players = this.extractPlayers(cleanHTML);

    let thumb = entry.media$thumbnail?.url || "";
    if (thumb) {
      thumb = thumb.replace(/\/s\d+(-c)?\//, "/w320-h440-rw/");
    } else {
      const imgMatch = cleanHTML.match(/<img[^>]+src=["']([^"']+)["']/i);
      thumb = imgMatch ? imgMatch[1] : "https://via.placeholder.com/300x420/1b1b20/ffffff?text=Animev1";
    }

    const sliderLabels = ["Series", "TV", "Movie", "Special", "OVA", "ONA"];
    const matchedFormat = categories.find(c => sliderLabels.includes(c)) || "";
    const type = categories.find(c => SITE_CONFIG.labels.types.includes(c.replace("Eps. ", ""))) || matchedFormat || "TV";
    const status = categories.find(c => SITE_CONFIG.labels.status.includes(c.replace("Eps. ", ""))) || "Ongoing";
    const sub = categories.find(c => SITE_CONFIG.labels.subbed.includes(c)) || "Sub";
    const genres = categories.filter(c => SITE_CONFIG.labels.genres.includes(c));
    const season = categories.find(c => ["Winter", "Spring", "Summer", "Fall"].includes(c)) || "Fall";
    const yearMatch = categories.find(c => /^(19|20)\d{2}$/.test(c));
    const released = yearMatch || (published ? published.slice(0, 4) : "2026");
    const epsLabel = categories.find(c => /^eps\.?\s*\d+/i.test(c)) || "Eps. ?";

    const daysList = ["Lunes", "Martes", "Miercoles", "Miércoles", "Jueves", "Viernes", "Sabado", "Sábado", "Domingo"];
    const dayTag = categories.find(c => daysList.some(d => d.toLowerCase() === c.toLowerCase())) || "";

    const isEpisode =
      categories.some(c => /episode|episodio|eps\.|capitulo|capítulo/i.test(c)) ||
      /(?:^|[\s\-:|])(?:episodio|episode|ep\.?|cap\.?|capitulo|capítulo)\s*0*\d+/i.test(title);

    const isOvaOrOna =
      categories.some(c => /^(ova|ona)$/i.test(c)) ||
      /\b(ova|ona)\b/i.test(title);

    const isMovie =
      categories.some(c => /^(movie|pelicula|película)$/i.test(c)) ||
      /\b(movie|pelicula|película)\b/i.test(title);

    const snippet = plainText.slice(0, 280) + (plainText.length > 280 ? "..." : "");

    return {
      id: postId,
      title,
      published,
      updated,
      author,
      categories,
      genres,
      type,
      matchedFormat,
      status,
      sub,
      season,
      released,
      epsLabel,
      dayTag,
      image: thumb,
      contentHTML: cleanHTML,
      iframes,
      players,
      snippet,
      isEpisode,
      isOvaOrOna,
      isMovie,
      link: `./ver.html?id=${encodeURIComponent(postId)}`
    };
  },

  async getPosts({ label = "", maxResults = 30, startIndex = 1, query = "" } = {}) {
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
    return entries.map(e => this.parseEntry(e)).find(p => String(p.id) === String(postId)) || null;
  },

  async getEpisodesForItem(item) {
    if (!item) return [];

    const cleanSeriesName = item.title
      .replace(/\s*[-:|]\s*(?:episodio|episode|ep\.?|cap\.?|capitulo|capítulo)\s*\d+.*$/i, "")
      .trim();

    const seriesKey = cleanSeriesName.toLowerCase();
    if (!seriesKey || seriesKey.length < 3) return [];

    const ignoredLabels = new Set([
      "Series", "Anime", "Movie", "ONA", "OVA", "TV", "Donghua", "Special",
      "Completed", "Ongoing", "Upcoming", "Hiatus", "Sub", "Latino", "Raw",
      "Episode", "Episodio", ...SITE_CONFIG.labels.genres
    ]);

    const candidateLabels = (item.categories || []).filter(
      c => !ignoredLabels.has(c) && !/^(eps\.?|winter|spring|summer|fall|\d{4})$/i.test(c)
    );

    let pool = [];

    for (const lbl of candidateLabels.slice(0, 3)) {
      const res = await this.getPosts({ label: lbl, maxResults: 150 });
      pool.push(...res);
    }

    const byName = await this.getPosts({ query: cleanSeriesName, maxResults: 150 });
    pool.push(...byName);

    const uniqueMap = new Map();

    for (const p of pool) {
      const titleLower = (p.title || "").toLowerCase();
      if (!titleLower.includes(seriesKey)) continue;

      const epMatch = titleLower.match(/(?:^|[\s\-:|])(?:episodio|episode|ep\.?|cap\.?|capitulo|capítulo)\s*0*(\d+)/i);
      const hasEpisodeTag = (p.categories || []).some(c => /^(episode|episodio)$/i.test(c));

      if (!epMatch && !hasEpisodeTag) continue;

      const epNumber = epMatch ? parseInt(epMatch[1], 10) : 9999;

      uniqueMap.set(String(p.id), {
        ...p,
        epNumber,
        link: `./ver.html?id=${encodeURIComponent(p.id)}`
      });
    }

    return Array.from(uniqueMap.values()).sort((a, b) => b.epNumber - a.epNumber);
  },

  async getPopularTop5() {
    let posts = await this.getPosts({ label: "Series", maxResults: 20 });
    if (!posts.length) posts = await this.getPosts({ maxResults: 20 });

    try {
      const res = await fetch(`${SITE_CONFIG.firebaseViewsConfig.databaseURL}/vistas.json`);
      const viewsMap = await res.json();
      if (viewsMap && typeof viewsMap === "object") {
        posts.sort((a, b) => (Number(viewsMap[b.id]) || 0) - (Number(viewsMap[a.id]) || 0));
      }
    } catch (_) {}

    return posts.slice(0, 5);
  }
};