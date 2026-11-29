const AnimeAPI = {
  // Petición JSONP compatible con feeds públicos de Blogger desde Vercel
  fetchJSONP(url) {
    return new Promise((resolve, reject) => {
      const cbName = "cb_" + Math.random().toString(36).substring(2, 10);
      const script = document.createElement("script");
      window[cbName] = (data) => {
        delete window[cbName];
        script.remove();
        resolve(data);
      };
      script.onerror = () => {
        delete window[cbName];
        script.remove();
        reject(new Error("Error cargando feed: " + url));
      };
      const sep = url.includes("?") ? "&" : "?";
      script.src = `${url}${sep}alt=json-in-script&callback=${cbName}`;
      document.body.appendChild(script);
    });
  },

  parseEntry(entry) {
    const idRaw = entry.id?.$t || "";
    const postId = idRaw.includes("post-") ? idRaw.split("post-")[1] : idRaw;
    const title = entry.title?.$t || "Sin título";
    const published = entry.published?.$t ? entry.published.$t.split("T")[0] : "";
    const categories = (entry.category || []).map(c => c.term);
    const contentHTML = entry.content?.$t || entry.summary?.$t || "";

    // Extraer primera imagen del contenido o media$thumbnail
    let thumb = entry.media$thumbnail?.url || "";
    if (thumb) {
      thumb = thumb.replace(/\/s\d+(-c)?\//, "/w300-h400-rw/");
    } else {
      const imgMatch = contentHTML.match(/<img[^>]+src=["']([^"']+)["']/i);
      thumb = imgMatch ? imgMatch[1] : "https://via.placeholder.com/300x400?text=Animev1";
    }

    const type = categories.find(c => SITE_CONFIG.labels.types.includes(c.replace("Eps. ", ""))) || "TV";
    const status = categories.find(c => SITE_CONFIG.labels.status.includes(c.replace("Eps. ", ""))) || "Ongoing";
    const sub = categories.find(c => SITE_CONFIG.labels.subbed.includes(c)) || "Sub";
    const genres = categories.filter(c => SITE_CONFIG.labels.genres.includes(c));

    // Enlace interno en Vercel apuntando a ver.html?id=...
    const link = `/ver.html?id=${encodeURIComponent(postId)}`;

    return {
      id: postId,
      title,
      published,
      categories,
      genres,
      type,
      status,
      sub,
      image: thumb,
      contentHTML,
      link
    };
  },

  async getPosts({ label = "", maxResults = 10, startIndex = 1, query = "" } = {}) {
    if (SITE_CONFIG.DATA_SOURCE === "firebase") {
      const res = await fetch(`${SITE_CONFIG.firebaseMainURL}/catalogo.json`);
      const data = await res.json();
      let list = data ? Object.values(data) : [];
      if (label) list = list.filter(item => (item.categories || []).includes(label));
      if (query) list = list.filter(item => item.title.toLowerCase().includes(query.toLowerCase()));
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
    return raw.entry ? this.parseEntry(raw.entry) : null;
  }
};