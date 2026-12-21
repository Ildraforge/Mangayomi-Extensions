const mangayomiSources = [
  {
    name: "ReadComicsOnline",
    lang: "en",
    langs: ["en"],
    baseUrl: "https://readcomicsonline.lol",
    apiUrl: "",
    iconUrl: "https://readcomicsonline.lol/favicon.png",
    typeSource: "single",
    itemType: 0,
    isManga: true,
    isNsfw: false,
    version: "0.1.0",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "manga/src/en/readcomicsonline.js",
    notes: "Comics en inglés (Marvel, DC, Image y más) con catálogo completo, búsqueda, filtros combinables y lector."
  }
];

const RCO_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Crime",
  "Drama",
  "Fantasy",
  "Graphic Novels",
  "Historical",
  "Horror",
  "Mature",
  "Movies & TV",
  "Mystery",
  "Mythology",
  "Sci-Fi",
  "Slice of Life",
  "Superhero",
  "Supernatural"
];

const RCO_PUBLISHERS = [
  "Ablaze",
  "Alien Books",
  "Dark Horse Comics",
  "DC Comics",
  "Dynamite Entertainment",
  "IDW Publishing",
  "Image Comics",
  "Marvel",
  "Rebellion",
  "Titan Books",
  "Titan Comics",
  "Zenescope Entertainment"
];

const RCO_PAGE_SIZE = 60;
const RCO_CACHE_MS = 10 * 60 * 1000;

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://readcomicsonline.lol";
    this.catalog = null;
    this.catalogTime = 0;
  }

  getHeaders() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Referer": `${this.baseUrl}/`
    };
  }

  async fetchHtml(url) {
    const response = await new Client().get(url, this.getHeaders());

    if (response.statusCode && response.statusCode >= 400) {
      throw new Error(
        `ReadComicsOnline: error HTTP ${response.statusCode} en ${url}`
      );
    }

    return response.body || "";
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

  // Lowercase, no accents or punctuation: "Spider-Man" matches "spider man".
  normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  // The site is a Next.js app: its data travels as string chunks in
  // self.__next_f.push([1,"..."]). A value can span chunks, so join them all.
  getPageData(html) {
    const pattern = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
    let data = "";
    let match;

    while ((match = pattern.exec(html)) !== null) {
      data += JSON.parse(match[1]);
    }

    return data;
  }

  // Reads the JSON array that follows `"key":` and starts with an {"id": object.
  extractArray(data, key) {
    const marker = `"${key}":[{"id"`;
    const found = data.indexOf(marker);

    if (found < 0) return null;

    const start = found + key.length + 3;
    let depth = 0;
    let inString = false;

    for (let i = start; i < data.length; i++) {
      const char = data[i];

      if (inString) {
        if (char === "\\") i++;
        else if (char === '"') inString = false;
      } else if (char === '"') {
        inString = true;
      } else if (char === "[") {
        depth++;
      } else if (char === "]" && --depth === 0) {
        return JSON.parse(data.slice(start, i + 1));
      }
    }

    return null;
  }

  // "$D2026-10-28T06:19:38.398Z" or "2026-11-25" -> ms (0 when missing).
  parseDate(value) {
    const time = Date.parse(String(value || "").replace(/^\$D/, ""));
    return Number.isNaN(time) ? 0 : time;
  }

  // /comics ships the whole library in one page; keep it briefly in memory.
  async getCatalog() {
    if (this.catalog && Date.now() - this.catalogTime < RCO_CACHE_MS) {
      return this.catalog;
    }

    const html = await this.fetchHtml(`${this.baseUrl}/comics`);
    const comics = this.extractArray(this.getPageData(html), "comics");

    if (!comics) {
      throw new Error("ReadComicsOnline: no se pudo leer el catálogo");
    }

    this.catalog = comics.map(comic => ({
      slug: comic.slug,
      title: this.cleanText(comic.title),
      cover: comic.cover || "",
      status: comic.status || "",
      publisher: comic.publisher || "",
      genres: String(comic.genres || "")
        .split(",")
        .map(genre => genre.trim())
        .filter(Boolean),
      views: Number(comic.views) || 0,
      issues: Number(comic.issueCount) || 0,
      updated: this.parseDate(comic.lastUpdated)
    }));
    this.catalogTime = Date.now();

    return this.catalog;
  }

  sortComics(comics, order, ascending) {
    const compare = {
      views: (a, b) => a.views - b.views,
      updated: (a, b) => a.updated - b.updated,
      issues: (a, b) => a.issues - b.issues,
      title: (a, b) => {
        const x = this.normalize(a.title);
        const y = this.normalize(b.title);
        return x < y ? -1 : x > y ? 1 : 0;
      }
    }[order];

    return comics
      .slice()
      .sort((a, b) => (ascending ? compare(a, b) : compare(b, a)));
  }

  toResult(comics, page) {
    const start = (Math.max(1, Number(page) || 1) - 1) * RCO_PAGE_SIZE;

    return {
      list: comics.slice(start, start + RCO_PAGE_SIZE).map(comic => ({
        name: comic.title,
        // covers-sm is the thumbnail version the site uses in its own grid.
        imageUrl: comic.cover.replace("/covers/", "/covers-sm/"),
        link: `${this.baseUrl}/comic/${encodeURIComponent(comic.slug)}`
      })),
      hasNextPage: start + RCO_PAGE_SIZE < comics.length
    };
  }

  async getPopular(page) {
    return this.toResult(
      this.sortComics(await this.getCatalog(), "views", false),
      page
    );
  }

  get supportsLatest() {
    return true;
  }

  async getLatestUpdates(page) {
    return this.toResult(
      this.sortComics(await this.getCatalog(), "updated", false),
      page
    );
  }

  readFilters(filters) {
    const filterList = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];
    const result = { genres: [] };
    const keys = {
      "Coincidencia de géneros": "genreMode",
      "Editorial": "publisher",
      "Estado": "status",
      "Letra inicial": "letter",
      "Ordenar por": "order",
      "Dirección": "direction"
    };

    for (const filter of filterList) {
      if (!filter) continue;

      if (filter.type_name === "GroupFilter" && filter.name === "Géneros") {
        result.genres = (filter.state || [])
          .filter(item => item.state === true)
          .map(item => String(item.value));
      } else if (filter.type_name === "SelectFilter" && keys[filter.name]) {
        const selected = (filter.values || [])[Number(filter.state || 0)];
        result[keys[filter.name]] = selected
          ? String(selected.value ?? "")
          : "";
      }
    }

    return result;
  }

  async search(query, page, filters) {
    const terms = this.normalize(query).split(" ").filter(Boolean);
    const options = this.readFilters(filters);

    const comics = (await this.getCatalog()).filter(comic => {
      const title = this.normalize(`${comic.title} ${comic.slug}`);

      if (!terms.every(term => title.includes(term))) return false;
      if (options.publisher && comic.publisher !== options.publisher) return false;
      if (options.status && comic.status !== options.status) return false;

      if (options.genres.length) {
        const has = genre => comic.genres.includes(genre);
        const matches = options.genreMode === "any"
          ? options.genres.some(has)
          : options.genres.every(has);

        if (!matches) return false;
      }

      if (options.letter) {
        const first = this.normalize(comic.title).charAt(0);

        return options.letter === "#"
          ? /[0-9]/.test(first)
          : first === options.letter;
      }

      return true;
    });

    return this.toResult(
      this.sortComics(
        comics,
        options.order || "views",
        options.direction === "asc"
      ),
      page
    );
  }

  getStatus(value) {
    const status = String(value || "").toLowerCase();

    if (status === "ongoing") return 0;
    if (status === "completed") return 1;
    if (status.includes("hiatus")) return 2;
    if (status.includes("cancel")) return 3;

    return 5;
  }

  // The page's schema.org block with the series data.
  getSeriesData(html) {
    const pattern = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
    let match;

    while ((match = pattern.exec(html)) !== null) {
      try {
        const data = JSON.parse(match[1]);
        if (data["@type"] === "ComicSeries") return data;
      } catch (error) {
        // Not the block we want.
      }
    }

    return null;
  }

  async getDetail(url) {
    const link = this.absoluteUrl(url);
    const slug = link.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
    const html = await this.fetchHtml(link);
    const series = this.getSeriesData(html);

    if (!series) {
      throw new Error("ReadComicsOnline: no se encontraron los detalles");
    }

    // The series page does not state its status; the catalog does.
    let entry = null;

    try {
      entry = (await this.getCatalog()).find(
        comic => comic.slug === decodeURIComponent(slug)
      );
    } catch (error) {
      // Details still work without the status.
    }

    const names = person => []
      .concat(person || [])
      .map(item => this.cleanText(item.name || item))
      .filter(Boolean)
      .join(", ");

    const genre = [].concat(series.genre || []).filter(Boolean);
    const publisher = names(series.publisher);

    if (publisher && !genre.includes(publisher)) {
      genre.unshift(publisher);
    }

    const issues = this.extractArray(this.getPageData(html), "issues") || [];

    // Site order: annuals and specials on top, then newest to oldest.
    const chapters = issues.map(issue => {
      const time = this.parseDate(issue.releaseDate);

      return {
        name: this.cleanText(issue.title) || `Issue #${issue.slug}`,
        // Some slugs carry ":" or "'".
        url: `${this.baseUrl}/comic/${slug}/${encodeURIComponent(issue.slug)}`,
        dateUpload: time ? String(time) : ""
      };
    });

    return {
      name: this.cleanText(series.name),
      title: this.cleanText(series.name),
      link,
      imageUrl: this.absoluteUrl(series.image),
      description: this.cleanText(series.description),
      author: names(series.author),
      artist: names(series.illustrator),
      genre,
      status: this.getStatus(entry?.status),
      episodes: chapters,
      chapters
    };
  }

  async getPageList(url) {
    const html = await this.fetchHtml(this.absoluteUrl(url));
    const pages = this.extractArray(this.getPageData(html), "pages");

    if (!pages || !pages.length) {
      // The site answers its own 404 page (with HTTP 200) for issues whose
      // slug has ":" or "/", even from its own links.
      throw new Error(
        "ReadComicsOnline: el sitio no tiene disponible este número (página 404)"
      );
    }

    const headers = {
      "Referer": `${this.baseUrl}/`,
      "Accept": "image/avif,image/webp,image/*,*/*"
    };

    return pages
      .filter(page => page.url)
      .sort((a, b) => a.pageNumber - b.pageNumber)
      .map(page => ({ url: this.absoluteUrl(page.url), headers }));
  }

  getFilterList() {
    const select = (name, entries) => ({
      type_name: "SelectFilter",
      name,
      state: 0,
      values: entries.map(entry => ({
        type_name: "SelectOption",
        name: entry[0],
        value: entry[1]
      }))
    });

    return [
      {
        type_name: "GroupFilter",
        name: "Géneros",
        state: RCO_GENRES.map(genre => ({
          type_name: "CheckBox",
          name: genre,
          value: genre,
          state: false
        }))
      },
      select("Coincidencia de géneros", [
        ["Todos los seleccionados", "all"],
        ["Cualquiera de los seleccionados", "any"]
      ]),
      select("Editorial", [
        ["Todas", ""],
        ...RCO_PUBLISHERS.map(name => [name, name])
      ]),
      select("Estado", [
        ["Todos", ""],
        ["En curso", "Ongoing"],
        ["Completado", "Completed"]
      ]),
      select("Letra inicial", [
        ["Todas", ""],
        ["#", "#"],
        ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"
          .split("")
          .map(letter => [letter, letter.toLowerCase()])
      ]),
      select("Ordenar por", [
        ["Popularidad", "views"],
        ["Actualización", "updated"],
        ["Alfabético", "title"],
        ["Cantidad de números", "issues"]
      ]),
      select("Dirección", [
        ["Descendente", "desc"],
        ["Ascendente", "asc"]
      ])
    ];
  }
}
