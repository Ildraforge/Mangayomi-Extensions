const mangayomiSources = [
  {
    name: "MegaBanana",
    lang: "es",
    langs: ["es"],
    baseUrl: "https://megabanana.mx",
    apiUrl: "https://megabanana.mx/wp-json",
    iconUrl: "https://megabanana.mx/wp-content/uploads/2022/11/cropped-ico.png",
    typeSource: "single",
    itemType: 0,
    isManga: true,
    isNsfw: true,
    version: "0.1.0",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "manga/src/es/megabanana.js",
    notes: "Comics en español (Marvel, DC, Image y más). Solo muestra los que usan el lector nuevo del sitio. Incluye algunos títulos para adultos."
  }
];

// The site's API returns at most 48 items per page.
const MEGABANANA_PAGE_SIZE = 48;

// Most comics are still Google Drive files that Mangayomi cannot read, and the
// API cannot leave them out. Nearly all the readable ones are the newest, so
// after these first pages the site's pages are read several at a time.
const MEGABANANA_SINGLE_PAGES = 3;
const MEGABANANA_GROUP_SIZE = 9;
const MEGABANANA_CONCURRENCY = 3;

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://megabanana.mx";
    this.apiUrl = "https://megabanana.mx/wp-json";
  }

  getHeaders() {
    return {
      "Accept": "application/json",
      "Referer": `${this.baseUrl}/`
    };
  }

  async fetchJson(path) {
    const response = await new Client().get(
      `${this.apiUrl}/${path}`,
      this.getHeaders()
    );
    let data = null;

    try {
      data = JSON.parse(response.body);
    } catch (error) {
      // Handled below, together with the HTTP status.
    }

    if (data?.code === "mb_reader_not_found") {
      throw new Error(
        "MegaBanana: este comic aún no usa el lector nuevo del sitio y no se puede leer aquí"
      );
    }

    if (!data || (response.statusCode && response.statusCode >= 400)) {
      throw new Error(
        `MegaBanana: error HTTP ${response.statusCode} en ${path}`
      );
    }

    return data;
  }

  cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  // "Leer Milk Wars Comic Online en Español" -> "Milk Wars"
  cleanTitle(value) {
    const original = this.cleanText(value);
    const title = original
      .replace(/^leer\s+/i, "")
      .replace(/^c[oó]mic\s+/i, "")
      .replace(/\b(c[oó]mics?\s+)?online(\s+en)?\s+espa[a-zñ]+/gi, " ")
      .replace(/\b(c[oó]mics?\s+)?en\s+espa[a-zñ]+(\s+online)?/gi, " ")
      .replace(/\s+online\s*$/i, "")
      .replace(/\s+/g, " ")
      .replace(/[\s,–-]+$/, "")
      .trim();

    return title || original;
  }

  // --- Catalog -----------------------------------------------------------

  async fetchCatalogPage(number, category, query) {
    const params = [
      ["per_page", MEGABANANA_PAGE_SIZE],
      ["page", number],
      ["category", category]
    ];

    if (query) params.push(["search", query]);

    return this.fetchJson(
      `megabanana/v1/catalog?${params
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&")}`
    );
  }

  async fetchPages(first, last, category, query) {
    const pages = [];

    for (let start = first; start <= last; start += MEGABANANA_CONCURRENCY) {
      const batch = [];

      for (
        let number = start;
        number <= last && number < start + MEGABANANA_CONCURRENCY;
        number++
      ) {
        batch.push(this.fetchCatalogPage(number, category, query));
      }

      pages.push(...await Promise.all(batch));
    }

    return pages;
  }

  async fetchCatalog(page, category, query) {
    const number = Math.max(1, Number(page) || 1);
    const single = number <= MEGABANANA_SINGLE_PAGES;
    const first = single
      ? number
      : MEGABANANA_SINGLE_PAGES + 1 +
        (number - MEGABANANA_SINGLE_PAGES - 1) * MEGABANANA_GROUP_SIZE;

    const start = await this.fetchCatalogPage(first, category, query);
    const total = Number(start.pages) || 0;
    let last = single ? first : first + MEGABANANA_GROUP_SIZE - 1;

    // Short lists (most searches) are read whole.
    if (number === 1 && total <= MEGABANANA_SINGLE_PAGES) last = total;

    const pages = [start].concat(
      await this.fetchPages(first + 1, Math.min(last, total), category, query)
    );
    const list = [];
    const seen = new Set();

    for (const item of pages.flatMap(entry => entry.items || [])) {
      if (!item.readerReady || !item.url || seen.has(item.id)) continue;

      seen.add(item.id);

      list.push({
        name: this.cleanTitle(item.title),
        imageUrl: item.thumbnail || "",
        // The API works with ids, which the page address does not include.
        link: `${item.url}#${item.id}`
      });
    }

    return { list, hasNextPage: last < total };
  }

  async getPopular(page) {
    return this.fetchCatalog(page, "comics", "");
  }

  // The site only sorts by date, so the popular list already is the latest.
  get supportsLatest() {
    return false;
  }

  async getLatestUpdates(page) {
    return this.getPopular(page);
  }

  async search(query, page, filters) {
    const list = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];
    const filter = list.find(item => item?.name === "Editorial");
    const selected = (filter?.values || [])[Number(filter?.state || 0)];

    return this.fetchCatalog(
      page,
      selected?.value ? String(selected.value) : "comics",
      this.cleanText(query)
    );
  }

  // --- Comic -------------------------------------------------------------

  async getDetail(url) {
    const link = String(url || "");
    const id = (link.match(/#(\d+)/) || [])[1];

    if (!id) throw new Error("MegaBanana: dirección de comic no válida");

    const [reader, post] = await Promise.all([
      this.fetchJson(`megabanana/v1/reader/${id}`),
      this.fetchJson(
        `wp/v2/posts/${id}?_embed=wp:featuredmedia,wp:term` +
        "&_fields=title,content,date_gmt,_links,_embedded"
      )
    ]);

    const embedded = post._embedded || {};
    const name = this.cleanTitle(
      new Document(`<p>${reader.title || post.title?.rendered || ""}</p>`)
        .selectFirst("p")?.text
    );
    const description = new Document(post.content?.rendered || "")
      .select("p")
      .map(element => this.cleanText(element.text))
      .filter(Boolean)
      .join("\n\n");
    const genre = (embedded["wp:term"] || [])
      .flat()
      .filter(term => term?.taxonomy === "category" && term.slug !== "comics")
      .map(term => term.name.charAt(0).toUpperCase() + term.name.slice(1));
    const date = Date.parse(`${post.date_gmt}Z`);
    const dateUpload = date > 0 ? String(date) : "";
    const entries = reader.chapters || [];
    const lastTitle = entries[entries.length - 1]?.title || "";

    const chapters = entries
      .map(chapter => ({
        name: this.cleanText(chapter.title) || `Capítulo ${chapter.number}`,
        url: `${link}-${chapter.number}`,
        dateUpload
      }))
      .reverse();

    return {
      name,
      title: name,
      link,
      imageUrl: embedded["wp:featuredmedia"]?.[0]?.source_url || "",
      description,
      author: "",
      artist: "",
      genre,
      // The site marks the last chapter as "(Fin)" when the comic is complete.
      status: /\bfin\b/i.test(lastTitle) ? 1 : 5,
      episodes: chapters,
      chapters
    };
  }

  async getPageList(url) {
    const [, id, number] = String(url || "").match(/#(\d+)-(\d+)/) || [];

    if (!id) throw new Error("MegaBanana: dirección de capítulo no válida");

    const reader = await this.fetchJson(
      `megabanana/v1/reader/${id}?chapter=${number}`
    );

    // For an unknown chapter the site answers with another one.
    if (String(reader.currentChapter) !== number) {
      throw new Error("MegaBanana: el capítulo ya no existe; actualiza el comic");
    }

    const headers = {
      "Referer": `${this.baseUrl}/`,
      "Accept": "image/avif,image/webp,image/*,*/*"
    };
    const pages = (reader.pages || [])
      .filter(Boolean)
      .map(imageUrl => ({ url: imageUrl, headers }));

    if (!pages.length) {
      throw new Error("MegaBanana: no se encontraron las imágenes del capítulo");
    }

    return pages;
  }

  getFilterList() {
    return [
      {
        type_name: "SelectFilter",
        name: "Editorial",
        state: 0,
        values: [
          ["Todas", ""],
          ["Marvel", "marvel"],
          ["DC", "dc"],
          ["Image", "image"],
          ["IDW", "idw"],
          ["Dark Horse", "dark-horse"],
          ["Vertigo", "vertigo"],
          ["Dynamite", "dynamite"],
          ["Independientes", "independientes"]
        ].map(([name, value]) => ({ type_name: "SelectOption", name, value }))
      }
    ];
  }
}
