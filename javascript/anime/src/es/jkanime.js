
const mangayomiSources = [
  {
    name: "JKAnime",
    lang: "es",
    baseUrl: "https://jkanime.net",
    iconUrl: "https://cdn.jkdesa.com/assets3/css/img/favicon.ico",
    typeSource: "single",
    itemType: 1,
    version: "0.3.1",
    pkgPath: "anime/src/es/jkanime.js",
    notes: "Anime subtitulado en español. Catálogo completo con filtros y servidor Magi.",
    isNsfw: true
  }
];

// Genres offered by the site's directory (display name, query value).
const JKANIME_GENRES = [
  ["Accion", "accion"],
  ["Artes Marciales", "artes-marciales"],
  ["Autos", "autos"],
  ["Aventura", "aventura"],
  ["Colegial", "colegial"],
  ["Comedia", "comedia"],
  ["Cosas de la vida", "cosas-de-la-vida"],
  ["Dementia", "dementia"],
  ["Demonios", "demonios"],
  ["Deportes", "deportes"],
  ["Drama", "drama"],
  ["Ecchi", "ecchi"],
  ["Español Latino", "latino"],
  ["Fantasia", "fantasia"],
  ["Harem", "harem"],
  ["Historico", "historico"],
  ["Isekai", "isekai"],
  ["Josei", "josei"],
  ["Juegos", "juegos"],
  ["Magia", "magia"],
  ["Mecha", "mecha"],
  ["Militar", "militar"],
  ["Misterio", "misterio"],
  ["Musica", "musica"],
  ["Niños", "nios"],
  ["Parodia", "parodia"],
  ["Policial", "policial"],
  ["Psicologico", "psicologico"],
  ["Romance", "romance"],
  ["Samurai", "samurai"],
  ["Sci-Fi", "sci-fi"],
  ["Seinen", "seinen"],
  ["Shoujo", "shoujo"],
  ["Shoujo Ai", "shoujo-ai"],
  ["Shounen", "shounen"],
  ["Shounen Ai", "shounen-ai"],
  ["Sobrenatural", "sobrenatural"],
  ["Space", "space"],
  ["Super Poderes", "super-poderes"],
  ["Terror", "terror"],
  ["Thriller", "thriller"],
  ["Vampiros", "vampiros"],
  ["Yaoi", "yaoi"],
  ["Yuri", "yuri"]
];

// Titles in the site's "hentai" genre. Lists do not include genres, so they are
// hidden by slug; getDetail also rejects any title tagged with that genre.
const JKANIME_HIDDEN = [
  "araiya-san-ore-to-aitsu-ga-onnayu-de",
  "green-green-thirteen-erolutions",
  "jimihen-jimiko-wo-kaechau-jun-isei-kouyuu",
  "na-bbeun-sang-sa",
  "ore-no-yubi-de-midarero-heitengo-futarikiri-no-salon",
  "overflow",
  "skirt-no-naka-wa-kedamono-deshita"
];

class DefaultExtension extends MProvider {
  isHidden(link) {
    return JKANIME_HIDDEN.includes(
      String(link).split("/").filter(Boolean).pop()
    );
  }

  getHeaders(url) {
    return {
      "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      "Referer": "https://jkanime.net/",
      "Accept": "text/html,application/xhtml+xml,*/*"
    };
  }

  async fetchResponse(url, client) {
    const response = await (client || new Client()).get(
      url,
      this.getHeaders(url)
    );

    if (response && response.statusCode === 429) {
      throw new Error(
        "JKAnime: demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo."
      );
    }

    if (!response || response.statusCode !== 200) {
      throw new Error(
        "JKAnime: error HTTP " + (response && response.statusCode)
      );
    }

    return response;
  }

  async fetchHtml(url) {
    const response = await this.fetchResponse(url);
    return response.body || "";
  }

  decodeHtml(value) {
    return String(value || "")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;/gi, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/<[^>]*>/g, "")
      .trim();
  }

  absoluteUrl(value) {
    const url = String(value || "").trim();

    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return "https://jkanime.net/" + url.replace(/^\/+/, "");
  }

  animeUrl(episodeUrl) {
    const match = String(episodeUrl).match(
      /^(https?:\/\/[^/]+\/[^/?#]+\/)(?:\d+\/?)?(?:\?.*)?$/
    );

    return match ? match[1] : episodeUrl;
  }

  getResponseCookies(response) {
    const headers = response && response.headers
      ? response.headers
      : {};

    const raw = Object.keys(headers)
      .filter(key => key.toLowerCase() === "set-cookie")
      .map(key => headers[key])
      .join(";;;");

    if (!raw) {
      return "";
    }

    const cookies = [];
    const seen = new Set();

    const parts = String(raw)
      .split(/;;;|,(?=\s*[^;,=\s]+=)/);

    for (const part of parts) {
      const first = part.trim().split(";")[0].trim();
      const equalIndex = first.indexOf("=");

      if (equalIndex <= 0) {
        continue;
      }

      const name = first.substring(0, equalIndex).trim();
      const value = first.substring(equalIndex + 1).trim();

      if (!name || seen.has(name)) {
        continue;
      }

      seen.add(name);
      cookies.push(name + "=" + value);
    }

    return cookies.join("; ");
  }

  parseAnimeCards(html) {
    const list = [];
    const seen = new Set();

    const pattern = /<div[^>]*class="[^"]*\banime__item\b[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*\banime__item\b|$)/gi;

    let match;

    while ((match = pattern.exec(html)) !== null) {
      const block = match[1];

      const titleMatch = block.match(
        /<h5[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i
      );

      const imageMatch = block.match(
        /data-setbg="([^"]+)"/i
      );

      if (!titleMatch) {
        continue;
      }

      const link = this.absoluteUrl(titleMatch[1]);

      if (seen.has(link)) {
        continue;
      }

      seen.add(link);

      list.push({
        name: this.decodeHtml(titleMatch[2]),
        link: link,
        imageUrl: imageMatch
          ? this.decodeHtml(imageMatch[1])
          : ""
      });
    }

    return list;
  }

  parseRecentCards(html) {
    const list = [];
    const seen = new Set();

    const pattern = /<div class="card ml-2 mr-2">([\s\S]*?)<\/a><\/div>/gi;

    let match;

    while ((match = pattern.exec(html)) !== null) {
      const block = match[1];

      const linkMatch = block.match(
        /<a[^>]*href="([^"]+)"/i
      );

      const titleMatch = block.match(
        /<h5[^>]*class="[^"]*card-title[^"]*"[^>]*>([\s\S]*?)<\/h5>/i
      );

      const imageMatch = block.match(
        /data-animepic="([^"]+)"/i
      );

      if (!linkMatch || !titleMatch) {
        continue;
      }

      const link = this.animeUrl(
        this.absoluteUrl(linkMatch[1])
      );

      if (seen.has(link)) {
        continue;
      }

      seen.add(link);

      list.push({
        name: this.decodeHtml(titleMatch[1]),
        link: link,
        imageUrl: imageMatch
          ? this.decodeHtml(imageMatch[1])
          : ""
      });
    }

    return list;
  }

  // The directory page embeds its results as JSON: `var animes = {...};`
  async fetchDirectory(params, page) {
    const query = Object.keys(params)
      .filter(key => params[key])
      .map(key => key + "=" + encodeURIComponent(params[key]));

    query.push("p=" + (Number(page) || 1));

    const html = await this.fetchHtml(
      "https://jkanime.net/directorio?" + query.join("&")
    );
    const match = html.match(/var animes\s*=\s*(\{.*\})\s*;/);

    if (!match) {
      throw new Error("JKAnime: no se pudo leer el directorio.");
    }

    const json = JSON.parse(match[1]);
    const items = Array.isArray(json.data) ? json.data : [];

    return {
      items,
      hasNextPage: items.length > 0 &&
        Number(json.current_page) < Number(json.last_page)
    };
  }

  directoryList(items) {
    return items
      .filter(item => item && item.slug && item.title && !this.isHidden(item.slug))
      .map(item => ({
        name: this.decodeHtml(item.title),
        link: "https://jkanime.net/" + item.slug + "/",
        imageUrl: item.image || ""
      }));
  }

  async getPopular(page) {
    const result = await this.fetchDirectory({ filtro: "popularidad" }, page);

    return {
      list: this.directoryList(result.items),
      hasNextPage: result.hasNextPage
    };
  }

  get supportsLatest() {
    return true;
  }

  // Page 1: newest episodes, from the homepage. Later pages: finished anime,
  // newest first (the unfiltered directory starts with unreleased titles).
  async getLatestUpdates(page) {
    const number = Number(page) || 1;

    if (number === 1) {
      const list = this.parseRecentCards(
        await this.fetchHtml("https://jkanime.net/")
      ).filter(item => !this.isHidden(item.link));

      this.recentLinks = list.map(item => item.link);

      return { list, hasNextPage: true };
    }

    const recent = this.recentLinks || [];
    const result = await this.fetchDirectory(
      { estado: "finalizados" },
      number - 1
    );

    return {
      list: this.directoryList(result.items)
        .filter(item => !recent.includes(item.link)),
      hasNextPage: result.hasNextPage
    };
  }

  getSelectedValue(filter) {
    const option = filter && Array.isArray(filter.values)
      ? filter.values[Number(filter.state || 0)]
      : null;

    return option ? option.value : "";
  }

  async search(query, page, filters) {
    const text = String(query || "").trim();

    // The site's text search ignores filters and returns a single page.
    if (text) {
      if (Number(page) > 1) {
        return { list: [], hasNextPage: false };
      }

      return {
        list: this.parseAnimeCards(
          await this.fetchHtml(
            "https://jkanime.net/buscar?q=" + encodeURIComponent(text)
          )
        ).filter(item => !this.isHidden(item.link)),
        hasNextPage: false
      };
    }

    const keys = {
      "Género": "genero",
      "Tipo": "tipo",
      "Estado": "estado",
      "Categoría": "categoria",
      "Demografía": "demografia",
      "Año": "fecha",
      "Temporada": "temporada",
      "Letra inicial": "letra"
    };
    const list = Array.isArray(filters)
      ? filters
      : (filters && filters.filters) || [];
    const params = { filtro: "popularidad" };

    for (const filter of list) {
      if (!filter || filter.type_name !== "SelectFilter") {
        continue;
      }

      const value = this.getSelectedValue(filter);

      if (filter.name === "Ordenar por") {
        const [field, order] = value.split("|");
        params.filtro = field;
        params.orden = order;
      } else if (keys[filter.name]) {
        params[keys[filter.name]] = value;
      }
    }

    const result = await this.fetchDirectory(params, page);

    return {
      list: this.directoryList(result.items),
      hasNextPage: result.hasNextPage
    };
  }

  infoField(html, label) {
    const match = html.match(
      new RegExp("<li[^>]*>\\s*<span>\\s*" + label + ":\\s*</span>([\\s\\S]*?)</li>", "i")
    );

    return match ? match[1] : "";
  }

  // The episode API rejects requests without all three session cookies.
  // Mangayomi's default client only exposes the last Set-Cookie header, so the
  // page and the API are requested with the Dart client, which keeps them all.
  async fetchEpisodes(link, page, client) {
    const html = page.body || "";

    const idMatch = html.match(/\/ajax\/episodes\/(\d+)\//i);
    const csrfMatch = html.match(
      /<meta[^>]*name="csrf-token"[^>]*content="([^"]+)"/i
    );
    const cookies = this.getResponseCookies(page);

    if (!idMatch || !csrfMatch || !cookies) {
      throw new Error("JKAnime: no se pudo iniciar la sesión.");
    }

    const headers = {
      ...this.getHeaders(link),
      "Referer": link,
      "Origin": "https://jkanime.net",
      "Cookie": cookies,
      "X-Requested-With": "XMLHttpRequest",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "Accept": "application/json"
    };

    const episodes = [];
    let lastPage = 1;

    for (let number = 1; number <= lastPage && number <= 150; number++) {
      const response = await client.post(
        "https://jkanime.net/ajax/episodes/" + idMatch[1] + "/" + number,
        headers,
        { _token: csrfMatch[1] }
      );

      if (!response || response.statusCode !== 200) {
        throw new Error(
          "JKAnime: error al obtener episodios. HTTP " +
          (response && response.statusCode)
        );
      }

      const json = JSON.parse(response.body);
      const data = Array.isArray(json.data) ? json.data : [];

      // Regular series: the numbering on the page matches the API, so there is
      // no need for one request per 16 episodes (the site rate-limits them).
      if (number === 1) {
        const listed = this.episodesFromPage(html, link);

        if (
          data.length &&
          Number(data[0].number) === 1 &&
          listed.length === Number(json.total)
        ) {
          return listed;
        }
      }

      lastPage = Number(json.last_page) || (data.length ? number + 1 : number);

      for (const item of data) {
        const value = Number(item.number);

        if (Number.isFinite(value)) {
          episodes.push({
            name: this.decodeHtml(item.title) || "Episodio " + value,
            url: link + value + "/"
          });
        }
      }
    }

    return episodes;
  }

  // Fallback without cookies: the anime page links the newest episode while it
  // airs and shows the total once it has finished.
  episodesFromPage(html, link) {
    const slug = link.split("/").filter(Boolean).pop();
    const pattern = new RegExp(
      "/" + slug.replace(/[^a-z0-9_-]/gi, "\\$&") + "/(\\d+)/?[\"']",
      "gi"
    );

    let total = 0;
    let match;

    while ((match = pattern.exec(html)) !== null) {
      total = Math.max(total, Number(match[1]));
    }

    const state = this.decodeHtml(this.infoField(html, "Estado"));

    // For unfinished anime the total is only the planned number of episodes.
    if (!total && /conclu|finaliz/i.test(state)) {
      total = parseInt(
        this.decodeHtml(this.infoField(html, "Episodios")),
        10
      ) || 0;
    }

    const episodes = [];

    for (let number = 1; number <= total; number++) {
      episodes.push({
        name: "Episodio " + number,
        url: link + number + "/"
      });
    }

    return episodes;
  }

  async getDetail(url) {
    const link = this.absoluteUrl(url).replace(/\/?$/, "/");
    const client = new Client({ useDartHttpClient: true });
    const page = await this.fetchResponse(link, client);
    const html = page.body || "";

    const genre = this.decodeHtml(this.infoField(html, "Generos"))
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

    if (genre.some(value => /^hentai$/i.test(value))) {
      throw new Error("JKAnime: este título no está disponible en la extensión.");
    }

    const titleMatch =
      html.match(/class="anime_info">[\s\S]*?<h3>([\s\S]*?)<\/h3>/i) ||
      html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);

    const imageMatch = html.match(
      /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i
    );

    const descriptionMatch = html.match(
      /<meta[^>]*name="description"[^>]*content="([^"]+)"/i
    );

    let episodes = [];
    let failure = null;

    try {
      episodes = await this.fetchEpisodes(link, page, client);
    } catch (error) {
      failure = error;
    }

    if (failure) {
      episodes = this.episodesFromPage(html, link);
    }

    if (!episodes.length && failure) {
      throw failure;
    }

    const state = this.decodeHtml(this.infoField(html, "Estado"));

    return {
      name: titleMatch
        ? this.decodeHtml(titleMatch[1])
        : link.split("/").filter(Boolean).pop(),
      link,
      imageUrl: imageMatch
        ? this.decodeHtml(imageMatch[1])
        : "",
      description: descriptionMatch
        ? this.decodeHtml(descriptionMatch[1])
        : "",
      status: /emisi/i.test(state) ? 0 : /conclu|finaliz/i.test(state) ? 1 : 5,
      genre,
      // Newest first, the order Mangayomi expects.
      episodes: episodes.reverse()
    };
  }

  async getStream(playerUrl, episodeUrl) {
    const response = await new Client().get(playerUrl, {
      ...this.getHeaders(playerUrl),
      "Referer": episodeUrl
    });

    const match = String((response && response.body) || "").match(
      /https?:\/\/[^"'\\\s<>]+\.m3u8(?:\?[^"'\\\s<>]*)?/i
    );

    return match ? match[0].replace(/&amp;/g, "&") : "";
  }

  async getVideoList(url) {
    const episodeUrl = this.absoluteUrl(url);
    const html = await this.fetchHtml(episodeUrl);

    // Desu (um) serves the same stream as Magi (umv); it is only a fallback.
    // Tengu is left out: it disguises its segments and the app cannot play it.
    const servers = [
      { path: "umv", name: "Magi" },
      { path: "um", name: "Desu", fallback: true }
    ];

    const videos = [];

    for (const server of servers) {
      if (server.fallback && videos.length) {
        continue;
      }

      const player = html.match(new RegExp(
        "https?://jkanime\\.net/jkplayer/" + server.path + "\\?[^\"'\\\\\\s<>]+",
        "i"
      ));

      if (!player) {
        continue;
      }

      try {
        const stream = await this.getStream(
          player[0].replace(/&amp;/g, "&"),
          episodeUrl
        );

        if (stream) {
          videos.push({
            url: stream,
            originalUrl: stream,
            quality: server.name,
            headers: {
              "Referer": "https://jkanime.net/",
              "User-Agent": this.getHeaders(stream)["User-Agent"]
            }
          });
        }
      } catch (_) {
        // Try the next server.
      }
    }

    if (!videos.length) {
      throw new Error(
        "JKAnime: ningún servidor devolvió un video para este episodio."
      );
    }

    return videos;
  }

  async getPageList() {
    return [];
  }

  selectFilter(name, options) {
    return {
      type_name: "SelectFilter",
      name,
      state: 0,
      values: options.map(option => ({
        type_name: "SelectOption",
        name: option[0],
        value: option[1]
      }))
    };
  }

  getFilterList() {
    const years = [];

    for (let year = new Date().getFullYear(); year >= 1981; year--) {
      years.push([String(year), String(year)]);
    }

    return [
      {
        type_name: "HeaderFilter",
        name: "Los filtros no se aplican al buscar por texto"
      },
      this.selectFilter("Ordenar por", [
        ["Popularidad", "popularidad|"],
        ["Más recientes", "|"],
        ["Más antiguos", "|asc"],
        ["Nombre (A-Z)", "nombre|asc"],
        ["Nombre (Z-A)", "nombre|"]
      ]),
      this.selectFilter("Género", [["Todos", ""], ...JKANIME_GENRES]),
      this.selectFilter("Tipo", [
        ["Todos", ""],
        ["Series", "animes"],
        ["Películas", "peliculas"],
        ["Especiales", "especiales"],
        ["OVAs", "ovas"],
        ["ONAs", "onas"]
      ]),
      this.selectFilter("Estado", [
        ["Todos", ""],
        ["En emisión", "emision"],
        ["Finalizado", "finalizados"],
        ["Por estrenar", "estrenos"]
      ]),
      this.selectFilter("Categoría", [
        ["Todas", ""],
        ["Donghua", "donghua"],
        ["Latino", "latino"]
      ]),
      this.selectFilter("Demografía", [
        ["Todas", ""],
        ["Niños", "nios"],
        ["Shoujo", "shoujo"],
        ["Shounen", "shounen"],
        ["Seinen", "seinen"],
        ["Josei", "josei"]
      ]),
      this.selectFilter("Año", [["Todos", ""], ...years]),
      this.selectFilter("Temporada", [
        ["Todas", ""],
        ["Invierno", "invierno"],
        ["Primavera", "primavera"],
        ["Verano", "verano"],
        ["Otoño", "otoño"]
      ]),
      this.selectFilter("Letra inicial", [
        ["Todas", ""],
        ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(letter => [letter, letter])
      ])
    ];
  }
}
