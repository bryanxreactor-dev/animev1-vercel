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
    const seenUrls = new Set();

    const addPlayer = (label, url) => {
      const cleanUrl = String(url || "").trim();
      if (!cleanUrl || seenUrls.has(cleanUrl)) return;
      seenUrls.add(cleanUrl);
      players.push({ label: String(label || `Server ${players.length + 1}`).trim(), url: cleanUrl });
    };

    const optionRe = /<option[^>]+value=["'](https?:\/\/[^"']+)["'][^>]*>([^<]+)<\/option>/gi;
    let optMatch;
    while ((optMatch = optionRe.exec(htmlStr || "")) !== null) {
      addPlayer(optMatch[2], optMatch[1]);
    }

    const iframes = this.extractIframes(htmlStr);
    iframes.forEach((src, i) => {
      addPlayer(`Server ${i + 1}`, src);
    });

    const linkRe = /<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([^<]+)<\/a>/gi;
    let m;
    while ((m = linkRe.exec(htmlStr || "")) !== null) {
      const href = m[1];
      const txt = (m[2] || "").trim();
      if (/player|embed|stream|server|vid|moon|mp4|upns|rpm|dark|voe|streamwish/i.test(href + " " + txt)) {
        addPlayer(txt || "External Server", href);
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

    const type = categories.find(c => SITE_CONFIG.labels.types.includes(c.replace("Eps. ", ""))) || "TV";
    const status = categories.find(c => SITE_CONFIG.labels.status.includes(c.replace("Eps. ", ""))) || "Ongoing";
    const sub = categories.find(c => SITE_CONFIG.labels.subbed.includes(c)) || "Sub";
    const genres = categories.filter(c => SITE_CONFIG.labels.genres.includes(c));
    const season = categories.find(c => ["Winter", "Spring", "Summer", "Fall"].includes(c)) || "Fall";
    const yearMatch = categories.find(c => /^(19|20)\d{2}$/.test(c));
    const released = yearMatch || (published ? published.slice(0, 4) : "2026");
    const epsLabel = categories.find(c => /^eps\.?\s*\d+/i.test(c)) || "Eps. ?";

    const daysList = ["Lunes", "Martes", "Miercoles", "Miércoles", "Jueves", "Viernes", "Sabado", "Sábado", "Domingo"];
    const dayTag = categories.find(c => daysList.some(d => d.toLowerCase() === c.toLowerCase())) || "";

    const epTitleMatch = title.match(/(?:^|[\s\-:|])(?:episodio|episode|ep\.?|cap\.?|capitulo|capítulo)\s*0*(\d+)/i);
    const hasEpisodeLabel = categories.some(c => /^(episode|episodio)$/i.test(c));
    const isEpisode = Boolean(epTitleMatch || hasEpisodeLabel);
    const epNumber = epTitleMatch ? parseInt(epTitleMatch[1], 10) : (isEpisode ? 1 : null);

    const cleanSeriesTitle = title
      .replace(/\s*[-:|]\s*(?:episodio|episode|ep\.?|cap\.?|capitulo|capítulo)\s*\d+.*$/i, "")
      .trim();

    const malMatch = rawHTML.match(/myanimelist\.net\/anime\/(\d+)|[?&]id=(\d+)/i);
    const malId = malMatch ? (malMatch[1] || malMatch[2]) : "";

    const snippet = plainText.slice(0, 280) + (plainText.length > 280 ? "..." : "");

    return {
      id: postId,
      title,
      cleanSeriesTitle,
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
      dayTag,
      malId,
      image: thumb,
      contentHTML: cleanHTML,
      iframes,
      players,
      snippet,
      isEpisode,
      epNumber,
      link: `/ver.html?id=${encodeURIComponent(postId)}`
    };
  },

  async getPosts({ label = "", maxResults = 60, startIndex = 1, query = "" } = {}) {
    if (SITE_CONFIG.DATA_SOURCE === "firebase") {
      const res = await fetch(`${SITE_CONFIG.firebaseMainURL}/catalogo.json`);
      if (!res.ok) throw new Error("Error consultando Firebase");
      const data = await res.json();
      let list = data && typeof data === "object" ? Object.values(data) : [];

      list.sort((a, b) => String(b.published || "").localeCompare(String(a.published || "")));

      if (label) {
        list = list.filter(item =>
          (item.categories || []).some(c => String(c).toLowerCase() === label.toLowerCase())
        );
      }
      if (query) {
        const qLower = query.toLowerCase();
        list = list.filter(item => String(item.title || "").toLowerCase().includes(qLower));
      }
      const start = Math.max(0, startIndex - 1);
      return list.slice(start, start + maxResults);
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
    if (!postId) return null;

    if (SITE_CONFIG.DATA_SOURCE === "firebase") {
      const res = await fetch(`${SITE_CONFIG.firebaseMainURL}/catalogo/${encodeURIComponent(postId)}.json`);
      if (!res.ok) return null;
      return await res.json();
    }

    const endpoint = `${SITE_CONFIG.bloggerUrl}/feeds/posts/default/${encodeURIComponent(postId)}`;
    const raw = await this.fetchJSONP(endpoint);
    if (raw.entry) return this.parseEntry(raw.entry);

    const fallbackRaw = await this.fetchJSONP(`${SITE_CONFIG.bloggerUrl}/feeds/posts/default?max-results=150`);
    const entries = fallbackRaw.feed?.entry || [];
    return entries.map(e => this.parseEntry(e)).find(p => String(p.id) === String(postId)) || null;
  },

  async findParentSeries(item) {
    if (!item) return null;
    const baseName = (item.cleanSeriesTitle || item.title || "").trim();
    if (!baseName) return null;

    const candidates = await this.getPosts({ query: baseName, maxResults: 40 });
    const match = candidates.find(c =>
      !c.isEpisode &&
      String(c.id) !== String(item.id) &&
      String(c.title || "").toLowerCase().includes(baseName.toLowerCase())
    );
    return match || null;
  },

  async getEpisodesForItem(item) {
    if (!item) return [];
    const baseName = (item.cleanSeriesTitle || item.title || "").trim().toLowerCase();
    if (!baseName || baseName.length < 2) return [];

    const pool = await this.getPosts({ query: baseName, maxResults: 150 });
    const map = new Map();

    for (const p of pool) {
      const tLower = String(p.title || "").toLowerCase();
      if (!tLower.includes(baseName)) continue;
      if (!p.isEpisode) continue;

      map.set(String(p.id), {
        ...p,
        epNumber: p.epNumber || 1,
        link: `/ver.html?id=${encodeURIComponent(p.id)}`
      });
    }

    return Array.from(map.values()).sort((a, b) => a.epNumber - b.epNumber);
  }
};