const mangayomiSources = [
  {
    name: "XOXO Comics",
    lang: "en",
    langs: ["en"],
    baseUrl: "https://xoxocomic.com",
    apiUrl: "",
    iconUrl: "https://xoxocomic.com/favicon.ico",
    typeSource: "single",
    itemType: 0,
    isManga: true,
    isNsfw: false,
    version: "0.1.0",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "manga/src/en/xoxocomic.js",
    notes: "Comics en inglés con catálogo amplio, búsqueda, filtros y lector. Experimental: el sitio puede negar algunas páginas."
  }
];

const XOXO_GENRES = [
  ["Todos", ""],
  ["Action", "action"],
  ["Adventure", "adventure"],
  ["Anthology", "anthology"],
  ["Anthropomorphic", "anthropomorphic"],
  ["Biography", "biography"],
  ["Children", "children"],
  ["Comedy", "comedy"],
  ["Crime", "crime"],
  ["Dark Horse", "dark-horse"],
  ["DC Comics", "dc-comics"],
  ["Drama", "drama"],
  ["Family", "family"],
  ["Fantasy", "fantasy"],
  ["Fighting", "fighting"],
  ["Graphic Novels", "graphic-novels"],
  ["Historical", "historical"],
  ["Horror", "horror"],
  ["Leading Ladies", "leading-ladies"],
  ["LGBTQ", "lgbtq"],
  ["Literature", "literature"],
  ["Manga", "manga"],
  ["Martial Arts", "martial-arts"],
  ["Marvel", "marvel"],
  ["Military", "military"],
  ["Mini-Series", "mini-series"],
  ["Movies & TV", "movies-tv"],
  ["Music", "music"],
  ["Mystery", "mystery"],
  ["Mythology", "mythology"],
  ["Personal", "personal"],
  ["Political", "political"],
  ["Post-Apocalyptic", "post-apocalyptic"],
  ["Psychological", "psychological"],
  ["Pulp", "pulp"],
  ["Religious", "religious"],
  ["Robots", "robots"],
  ["Romance", "romance"],
  ["School Life", "school-life"],
  ["Sci-Fi", "sci-fi"],
  ["Slice of Life", "slice-of-life"],
  ["Sport", "sport"],
  ["Spy", "spy"],
  ["Superhero", "superhero"],
  ["Supernatural", "supernatural"],
  ["Suspense", "suspense"],
  ["Teen", "teen"],
  ["Thriller", "thriller"],
  ["Vampires", "vampires"],
  ["Video Games", "video-games"],
  ["War", "war"],
  ["Western", "western"],
  ["Zombies", "zombies"]
];

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://xoxocomic.com";
  }

  getHeaders() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Referer": `${this.baseUrl}/`
    };
  }

  async fetchDocument(url) {
    const response = await new Client().get(url, this.getHeaders());

    if (response.statusCode && response.statusCode >= 400) {
      throw new Error(
        `XOXO Comics: error HTTP ${response.statusCode} en ${url}`
      );
    }

    return new Document(response.body || "");
  }

  absoluteUrl(url) {
    const value = String(url || "").trim();

    if (!value) return "";
    if (value.startsWith("http")) return value.replace(/^http:/, "https:");
    if (value.startsWith("//")) return `https:${value}`;
    return `${this.baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
  }

  cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  // The site has a grid (.items .item) and a table (li.row) layout; in both,
  // a.jtip holds the title and the cover is lazy loaded from data-original.
  async fetchList(path, page) {
    const number = Math.max(1, Number(page) || 1);
    const doc = await this.fetchDocument(
      `${this.baseUrl}/${path}${path.includes("?") ? "&" : "?"}page=${number}`
    );
    const list = [];
    const seen = new Set();

    for (const card of doc.select(".items .item, li.row")) {
      const anchor = card.selectFirst("a.jtip");
      const link = this.absoluteUrl(anchor?.attr("href"));

      if (!link || seen.has(link)) continue;

      seen.add(link);

      list.push({
        name: this.cleanText(anchor.text),
        imageUrl: this.absoluteUrl(
          card.selectFirst("img[data-original]")?.attr("data-original")
        ),
        link
      });
    }

    return {
      list,
      hasNextPage: !!doc.selectFirst('a[rel="next"]')
    };
  }

  async getPopular(page) {
    return this.fetchList("popular-comic", page);
  }

  get supportsLatest() {
    return true;
  }

  async getLatestUpdates(page) {
    return this.fetchList("comic-update", page);
  }

  async search(query, page, filters) {
    const term = this.cleanText(query);

    // The site's search takes no filters, so a text query goes alone.
    if (term) {
      return this.fetchList(
        `search-comic?keyword=${encodeURIComponent(term)}`,
        page
      );
    }

    const filterList = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];
    const selected = {};

    for (const filter of filterList) {
      if (filter && filter.type_name === "SelectFilter") {
        const option = (filter.values || [])[Number(filter.state || 0)];
        selected[filter.name] = option ? String(option.value ?? "") : "";
      }
    }

    const genre = selected["Género"];
    const status = selected["Estado (requiere género)"];
    const order = selected["Ordenar por"];
    const letter = selected["Letra inicial (sin género)"];

    // /<genre>-comic[/<status>][/<order>]
    if (genre) {
      return this.fetchList(
        [`${genre}-comic`, status, order].filter(Boolean).join("/"),
        page
      );
    }

    if (letter) {
      return this.fetchList(`comic-list?c=${letter}`, page);
    }

    if (order === "popular") return this.getPopular(page);
    if (order === "latest") return this.getLatestUpdates(page);

    return this.fetchList("comic-list", page);
  }

  getStatus(value) {
    const status = this.cleanText(value).toLowerCase();

    if (status.includes("ongoing")) return 0;
    if (status.includes("complet")) return 1;
    if (status.includes("hiatus") || status.includes("hold")) return 2;
    if (status.includes("cancel")) return 3;

    return 5;
  }

  // "06/02/2010" (month first) -> ms timestamp string. New issues say "Today".
  parseDate(value) {
    const text = this.cleanText(value);
    const match = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);

    if (match) {
      return String(Date.UTC(
        Number(match[3]), Number(match[1]) - 1, Number(match[2])
      ));
    }

    return /today/i.test(text) ? String(Date.now()) : "";
  }

  parseChapters(doc) {
    const chapters = [];

    for (const row of doc.select("#nt_listchapter li.row")) {
      const anchor = row.selectFirst(".chapter a");
      const url = this.absoluteUrl(anchor?.attr("href"));

      if (!url) continue;

      chapters.push({
        name: this.cleanText(anchor.text) || "Issue",
        url,
        dateUpload: this.parseDate(row.selectFirst(".text-center")?.text)
      });
    }

    return chapters;
  }

  async getDetail(url) {
    const link = this.absoluteUrl(url).replace(/[?#].*$/, "");
    const doc = await this.fetchDocument(link);
    const title = this.cleanText(
      doc.selectFirst("h1.title-detail")?.text
    ).replace(/\s+Comic$/, "");

    if (!title) {
      throw new Error("XOXO Comics: no se encontraron los detalles");
    }

    const fields = {};

    for (const row of doc.select(".list-info li")) {
      const cells = row.select("p");

      if (cells.length > 1) {
        fields[this.cleanText(cells[0].text).toLowerCase()] =
          this.cleanText(cells[1].text);
      }
    }

    const description = doc
      .select(".detail-content p")
      .map(element => this.cleanText(element.text))
      .filter(Boolean);

    if (fields["released"]) {
      description.push(`Publicación: ${fields["released"]}`);
    }

    // The issue list is paginated (50 per page); the last page is linked.
    const chapters = this.parseChapters(doc);
    let lastPage = 1;

    for (const anchor of doc.select('.pagination a[href*="page="]')) {
      const match = anchor.attr("href").match(/page=(\d+)/);
      if (match) lastPage = Math.max(lastPage, Number(match[1]));
    }

    // A few at a time, to keep the load on the site low.
    for (let first = 2; first <= lastPage; first += 4) {
      const numbers = [];

      for (let i = first; i < first + 4 && i <= lastPage; i++) {
        numbers.push(i);
      }

      const docs = await Promise.all(
        numbers.map(number => this.fetchDocument(`${link}?page=${number}`))
      );

      for (const pageDoc of docs) {
        chapters.push(...this.parseChapters(pageDoc));
      }
    }

    const author = fields["author(s)"] || "";

    return {
      name: title,
      title,
      link,
      imageUrl: this.absoluteUrl(
        doc.selectFirst(".col-image img")?.attr("src")
      ),
      description: description.join("\n\n"),
      author: /^(updating|n\/a)$/i.test(author) ? "" : author,
      genre: doc
        .select(".list-info .kind a")
        .map(element => this.cleanText(element.text))
        .filter(Boolean),
      status: this.getStatus(fields["status"]),
      episodes: chapters,
      chapters
    };
  }

  async getPageList(url) {
    // "/all" shows every page of the issue at once.
    const link = `${this.absoluteUrl(url).replace(/\/+(all)?$/, "")}/all`;
    const doc = await this.fetchDocument(link);
    const headers = {
      "Referer": link,
      "Accept": "image/avif,image/webp,image/*,*/*"
    };

    const pages = doc
      .select(".page-chapter img")
      .map(image => this.absoluteUrl(
        image.attr("data-original") || image.attr("src")
      ))
      .filter(imageUrl => imageUrl.startsWith("http"))
      .map(imageUrl => ({ url: imageUrl, headers }));

    if (!pages.length) {
      throw new Error(
        "XOXO Comics: no se encontraron las imágenes del número"
      );
    }

    return pages;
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
        type_name: "HeaderFilter",
        name: "Los filtros no se aplican al buscar por texto."
      },
      select("Género", XOXO_GENRES),
      select("Estado (requiere género)", [
        ["Todos", ""],
        ["En curso", "ongoing"],
        ["Completado", "completed"]
      ]),
      select("Ordenar por", [
        ["Alfabético", ""],
        ["Popularidad", "popular"],
        ["Actualización", "latest"]
      ]),
      select("Letra inicial (sin género)", [
        ["Todas", ""],
        ["#", "0"],
        ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"
          .split("")
          .map(letter => [letter, letter.toLowerCase()])
      ])
    ];
  }
}
