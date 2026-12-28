
const mangayomiSources = [
  {
    name: "MangaOni",
    lang: "es",
    langs: ["es"],
    baseUrl: "https://manga-oni.com",
    apiUrl: "",
    iconUrl: "https://manga-oni.com/public/favicon.ico",
    typeSource: "single",
    itemType: 0,
    isManga: true,
    isNsfw: true,
    version: "0.2.0",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "manga/src/es/mangaoni.js",
    notes: "Catálogo con filtros, búsqueda, capítulos y lector de MangaOni, incluidas sus novelas (páginas en imágenes). Incluye contenido +18 (oculto por defecto en el catálogo)."
  }
];

const MANGAONI_GENRES = [
  ["Todos", ""],
  ["Acción", "3"],
  ["Artes Marciales", "35"],
  ["Aventura", "7"],
  ["Ciencia ficción", "31"],
  ["Comedia", "1"],
  ["Demonios", "37"],
  ["Deportes", "10"],
  ["Drama", "2"],
  ["Ecchi", "6"],
  ["Eroge", "42"],
  ["Escolar", "4"],
  ["Fantasía", "12"],
  ["Ficción", "20"],
  ["Gore", "14"],
  ["Harem", "21"],
  ["Histórico", "27"],
  ["Horror", "36"],
  ["Isekai", "43"],
  ["Josei", "33"],
  ["Magia", "34"],
  ["Mecha", "13"],
  ["Militar", "41"],
  ["Misterio", "17"],
  ["Musical", "30"],
  ["Psicológico", "11"],
  ["Recuentos de la vida", "39"],
  ["Romance", "5"],
  ["Seinen", "19"],
  ["Shōjo", "9"],
  ["Shōjo-ai", "32"],
  ["Shōnen", "8"],
  ["Shōnen ai", "40"],
  ["Sobrenatural", "18"],
  ["Supervivencia", "38"],
  ["Webtoon", "25"],
  ["Yaoi", "15"],
  ["Yuri", "16"]
];

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://manga-oni.com";
  }

  getHeaders() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,*/*",
      "Accept-Language": "es-ES,es;q=0.9",
      "Referer": `${this.baseUrl}/`
    };
  }

  async fetchHtml(url) {
    const response = await new Client().get(url, this.getHeaders());

    if (response.statusCode && response.statusCode >= 400) {
      throw new Error(
        `MangaOni: error HTTP ${response.statusCode} en ${url}`
      );
    }

    return response.body || "";
  }

  async fetchDocument(url) {
    return new Document(await this.fetchHtml(url));
  }

  absoluteUrl(url) {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    if (url.startsWith("//")) return `https:${url}`;
    return `${this.baseUrl}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  // Cards are shared by /directorio and /buscar: a[itemprop=url] wrapping the cover <img>.
  // The path depends on the type: /manga/, /manhwa/, /manhua/, /oneshot/, /novela/.
  // Novels are included: their chapters are scanned pages, i.e. images.
  parseMangaList(doc) {
    const list = [];
    const seen = new Set();

    for (const anchor of doc.select('a[itemprop="url"]')) {
      const link = this.absoluteUrl(anchor.attr("href"));
      const image = anchor.selectFirst("img");

      if (!link || !image || seen.has(link)) {
        continue;
      }

      seen.add(link);

      list.push({
        name: this.cleanText(image.attr("alt")),
        imageUrl: this.absoluteUrl(
          image.attr("data-src") || image.attr("src")
        ),
        link
      });
    }

    return {
      list,
      hasNextPage: !!doc.selectFirst('a[rel="next"]')
    };
  }

  buildDirectoryUrl(page, params) {
    const query = [
      `genero=${params.genero || "false"}`,
      `estado=${params.estado || "false"}`,
      `filtro=${params.filtro || "id"}`,
      `tipo=${params.tipo || "false"}`,
      `adulto=${params.adulto || "0"}`,
      `orden=${params.orden || "desc"}`,
      `p=${Math.max(1, Number(page) || 1)}`
    ].join("&");

    return `${this.baseUrl}/directorio?${query}`;
  }

  async getPopular(page) {
    const doc = await this.fetchDocument(
      this.buildDirectoryUrl(page, { filtro: "visitas" })
    );

    return this.parseMangaList(doc);
  }

  get supportsLatest() {
    return true;
  }

  async getLatestUpdates(page) {
    const doc = await this.fetchDocument(
      this.buildDirectoryUrl(page, { filtro: "id" })
    );

    return this.parseMangaList(doc);
  }

  getSelectedValue(filter) {
    if (!filter || !Array.isArray(filter.values)) {
      return "";
    }

    const selected = filter.values[Number(filter.state || 0)];

    return selected ? String(selected.value ?? "") : "";
  }

  async search(query, page, filters) {
    const term = this.cleanText(query);

    // The site's search ignores directory filters, so a text query takes priority.
    if (term) {
      const doc = await this.fetchDocument(
        `${this.baseUrl}/buscar?q=${encodeURIComponent(term)}` +
        `&p=${Math.max(1, Number(page) || 1)}`
      );

      return this.parseMangaList(doc);
    }

    const params = {};
    const filterList = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];

    const keys = {
      "Género": "genero",
      "Estado": "estado",
      "Tipo": "tipo",
      "Contenido +18": "adulto",
      "Ordenar por": "filtro",
      "Dirección": "orden"
    };

    for (const filter of filterList) {
      if (filter && filter.type_name === "SelectFilter" && keys[filter.name]) {
        params[keys[filter.name]] = this.getSelectedValue(filter);
      }
    }

    const doc = await this.fetchDocument(
      this.buildDirectoryUrl(page, params)
    );

    return this.parseMangaList(doc);
  }

  getStatus(value) {
    const status = this.cleanText(value).toLowerCase();

    if (status.includes("desarrollo") || status.includes("emisi")) return 0;
    if (status.includes("complet") || status.includes("finaliz")) return 1;
    if (status.includes("pausa") || status.includes("hiato")) return 2;
    if (status.includes("cancel")) return 3;

    return 5;
  }

  // "Autor: X <br>" style lines inside #info-i.
  getInfoField(infoHtml, label) {
    const match = infoHtml.match(
      new RegExp(`<strong>\\s*${label}:\\s*</strong>([\\s\\S]*?)<br`, "i")
    );

    return match
      ? this.cleanText(match[1].replace(/<[^>]+>/g, " "))
      : "";
  }

  // "2026-12-14 07:00:55" -> ms timestamp string.
  parseDate(value) {
    const match = String(value || "").match(
      /(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/
    );

    if (!match) return "";

    const time = Date.UTC(
      Number(match[1]), Number(match[2]) - 1, Number(match[3]),
      Number(match[4]), Number(match[5]), Number(match[6])
    );

    return Number.isNaN(time) ? "" : String(time);
  }

  async getDetail(url) {
    const link = this.absoluteUrl(url);
    const doc = await this.fetchDocument(link);

    const title = this.cleanText(
      doc.selectFirst("h1.post-title")?.text ||
      doc.selectFirst("h1")?.text
    );

    if (!title) {
      throw new Error("MangaOni: no se encontraron los detalles");
    }

    const cover =
      doc.selectFirst(".portada img")?.attr("src") ||
      doc.selectFirst('meta[property="og:image"]')?.attr("content") ||
      "";

    const infoHtml = doc.selectFirst("#info-i")?.innerHtml || "";

    let description = this.cleanText(
      doc.selectFirst("#sinopsis")?.text
    ).replace(/^Sinopsis\s*/i, "");

    const alternative = this.getInfoField(infoHtml, "Alterno");

    if (alternative) {
      description += `${description ? "\n\n" : ""}Títulos alternativos: ${alternative}`;
    }

    const genre = doc
      .select("#categ a")
      .map(element => this.cleanText(element.text))
      .filter(Boolean);

    const type = this.cleanText(doc.selectFirst(".portada span")?.text);

    if (type && !genre.includes(type)) {
      genre.unshift(type.charAt(0).toUpperCase() + type.slice(1));
    }

    const chapters = [];

    // Chapter links are /lector/<slug>/<id>/, or /leer/... for novels.
    for (const anchor of doc.select("#c_list a")) {
      const href = anchor.attr("href") || "";

      if (!/\/(lector|leer)\//.test(href)) continue;

      const time = anchor.selectFirst(".timeago");

      chapters.push({
        name: this.cleanText(anchor.selectFirst("h3")?.text) || "Capítulo",
        url: this.absoluteUrl(href),
        dateUpload: this.parseDate(time?.attr("datetime")),
        scanlator: this.cleanText(time?.attr("data-user"))
      });
    }

    return {
      name: title,
      title,
      link,
      imageUrl: this.absoluteUrl(cover),
      description,
      author: this.getInfoField(infoHtml, "Autor"),
      genre,
      status: this.getStatus(this.getInfoField(infoHtml, "Estado")),
      episodes: chapters,
      chapters
    };
  }

  // Plain-JS base64 -> UTF-8 string (atob is not guaranteed in the app runtime).
  decodeBase64(input) {
    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const clean = String(input || "").replace(/[^A-Za-z0-9+/]/g, "");
    const bytes = [];
    let buffer = 0;
    let bits = 0;

    for (const char of clean) {
      buffer = (buffer << 6) | alphabet.indexOf(char);
      bits += 6;

      if (bits >= 8) {
        bits -= 8;
        bytes.push((buffer >> bits) & 0xff);
        buffer &= (1 << bits) - 1;
      }
    }

    let output = "";

    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i];

      if (byte < 0x80) {
        output += String.fromCharCode(byte);
      } else if (byte >= 0xe0) {
        output += String.fromCharCode(
          ((byte & 0x0f) << 12) |
          ((bytes[++i] & 0x3f) << 6) |
          (bytes[++i] & 0x3f)
        );
      } else {
        output += String.fromCharCode(
          ((byte & 0x1f) << 6) | (bytes[++i] & 0x3f)
        );
      }
    }

    return output;
  }

  async getPageList(url) {
    const html = await this.fetchHtml(this.absoluteUrl(url));
    const match = html.match(/var\s+unicap\s*=\s*['"]([^'"]+)['"]/);

    if (!match) {
      throw new Error(
        "MangaOni: no se encontraron las imágenes del capítulo"
      );
    }

    // Decoded format: "<base url>||[\"001.webp?up=...\", ...]||<next chapter id>"
    const parts = this.decodeBase64(match[1]).split("||");

    if (parts.length < 2) {
      throw new Error("MangaOni: formato de imágenes desconocido");
    }

    const base = parts[0];
    let files;

    try {
      files = JSON.parse(parts[1]);
    } catch (error) {
      throw new Error("MangaOni: lista de imágenes inválida");
    }

    const headers = {
      "Referer": `${this.baseUrl}/`,
      "Accept": "image/avif,image/webp,image/*,*/*"
    };

    return files
      .filter(file => typeof file === "string" && file)
      .map(file => ({
        url: file.startsWith("http") ? file : `${base}${file}`,
        headers
      }));
  }

  getFilterList() {
    const select = (name, entries, defaultIndex = 0) => ({
      type_name: "SelectFilter",
      name,
      state: defaultIndex,
      values: entries.map(entry => ({
        type_name: "SelectOption",
        name: entry[0],
        value: entry[1]
      }))
    });

    return [
      {
        type_name: "HeaderFilter",
        name: "Los filtros no se aplican al buscar por texto."
      },
      select("Género", MANGAONI_GENRES),
      select("Estado", [
        ["Todos", "false"],
        ["En desarrollo", "1"],
        ["Completo", "0"]
      ]),
      select("Tipo", [
        ["Todos", "false"],
        ["Manga", "0"],
        ["Manhwa", "1"],
        ["One shot", "2"],
        ["Manhua", "3"],
        ["Novela", "4"]
      ]),
      select("Contenido +18", [
        ["Ocultar +18", "0"],
        ["Mostrar todo", "false"],
        ["Solo +18", "1"]
      ]),
      select("Ordenar por", [
        ["Recientes", "id"],
        ["Alfabético", "nombre"],
        ["Visitas", "visitas"]
      ]),
      select("Dirección", [
        ["Descendente", "desc"],
        ["Ascendente", "asc"]
      ])
    ];
  }
}
