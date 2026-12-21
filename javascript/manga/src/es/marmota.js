const mangayomiSources = [
  {
    name: "Marmota Comics",
    lang: "es",
    langs: ["es"],
    baseUrl: "https://marmota.me",
    apiUrl: "",
    iconUrl: "https://marmota.me/wp-content/uploads/2022/08/marmota-logo.png",
    typeSource: "single",
    itemType: 0,
    isManga: true,
    isNsfw: true,
    version: "0.1.0",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "manga/src/es/marmota.js",
    notes: "Comics en español (DC, Marvel, Image y más) con catálogo, búsqueda, filtros combinables y lector. Incluye algunos títulos para adultos."
  }
];

const MARMOTA_GENRES = [
  ["20th Century Studios", "20th-century-studios"],
  ["AfterShock", "aftershock"],
  ["Archie Comics", "archie-comics"],
  ["Black Label", "black-label"],
  ["Boom Studios", "boom-studios"],
  ["Crossovers", "crossovers"],
  ["Dark Horse", "dark-horse"],
  ["DC Comics", "dc-comics"],
  ["DC Horror", "dc-horror"],
  ["Dynamite", "dynamite"],
  ["Editorial Awa", "editorial-awa"],
  ["Europeo", "europeo"],
  ["Eventos DC", "eventos-dc"],
  ["Eventos Marvel", "eventos-marvel"],
  ["IDW", "idw"],
  ["Image Comics", "image-comics"],
  ["Indies", "indies"],
  ["Mad Cave", "mad-cave"],
  ["Manga", "manga"],
  ["Marvel Comics", "marvel-comics"],
  ["Oni Press", "oni-press"],
  ["Rebellion Developments", "rebellion-developments"],
  ["Vertigo", "vertigo"],
  ["Virus", "virus"],
  ["Zenescope", "zenescope"]
];

const MARMOTA_STATUSES = [
  ["En curso", "on-going"],
  ["Completado", "end"],
  ["En pausa", "on-hold"],
  ["Cancelado", "canceled"],
  ["Próximamente", "upcoming"]
];

const MARMOTA_MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
];

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://marmota.me";
  }

  getHeaders() {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,*/*",
      "Accept-Language": "es-ES,es;q=0.9",
      "Referer": `${this.baseUrl}/`
    };
  }

  checkResponse(response, url) {
    if (response.statusCode && response.statusCode >= 400) {
      throw new Error(
        `Marmota Comics: error HTTP ${response.statusCode} en ${url}`
      );
    }

    return new Document(response.body || "");
  }

  async fetchDocument(url) {
    return this.checkResponse(
      await new Client().get(url, this.getHeaders()),
      url
    );
  }

  // Also upgrades http:// to https://: the reader lists its images over http,
  // which Android blocks by default.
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

  imageUrl(image) {
    if (!image) return "";

    // While lazy loading, src is only a placeholder.
    return this.absoluteUrl(image.attr("data-src") || image.attr("src"));
  }

  // Everything (popular, latest, search, filters) goes through the
  // theme's advanced search, which accepts all parameters together.
  async fetchCatalog(page, params) {
    const number = Math.max(1, Number(page) || 1);
    const query = [["s", ""], ["post_type", "wp-manga"]]
      .filter(entry => !params.some(param => param[0] === entry[0]))
      .concat(params)
      .map(([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
      )
      .join("&");

    const doc = await this.fetchDocument(
      `${this.baseUrl}/${number > 1 ? `page/${number}/` : ""}?${query}`
    );

    const list = [];
    const seen = new Set();

    for (const card of doc.select(".c-tabs-item__content")) {
      const anchor = card.selectFirst(".post-title a");
      const link = this.absoluteUrl(anchor?.attr("href"));

      if (!link || seen.has(link)) continue;

      seen.add(link);

      list.push({
        name: this.cleanText(anchor.text),
        imageUrl: this.imageUrl(card.selectFirst(".tab-thumb img")),
        link
      });
    }

    return {
      list,
      // "Entradas antiguas": the theme calls the next page "previous".
      hasNextPage: !!doc.selectFirst(".nav-previous a")
    };
  }

  async getPopular(page) {
    return this.fetchCatalog(page, [["m_orderby", "views"]]);
  }

  get supportsLatest() {
    return true;
  }

  async getLatestUpdates(page) {
    return this.fetchCatalog(page, [["m_orderby", "latest"]]);
  }

  async search(query, page, filters) {
    const params = [["s", this.cleanText(query)]];
    const filterList = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];

    const groups = {
      "Géneros y editoriales": "genre[]",
      "Estado": "status[]"
    };
    const selects = {
      "Coincidencia de géneros": "op",
      "Contenido para adultos": "adult",
      "Ordenar por": "m_orderby"
    };
    const texts = {
      "Autor": "author",
      "Artista": "artist",
      "Año": "release"
    };

    for (const filter of filterList) {
      if (!filter) continue;

      if (filter.type_name === "GroupFilter" && groups[filter.name]) {
        for (const item of filter.state || []) {
          if (item.state === true) {
            params.push([groups[filter.name], String(item.value)]);
          }
        }
      } else if (filter.type_name === "SelectFilter" && selects[filter.name]) {
        const selected = (filter.values || [])[Number(filter.state || 0)];

        if (selected?.value) {
          params.push([selects[filter.name], String(selected.value)]);
        }
      } else if (filter.type_name === "TextFilter" && texts[filter.name]) {
        const value = this.cleanText(filter.state);

        if (value) params.push([texts[filter.name], value]);
      }
    }

    return this.fetchCatalog(page, params);
  }

  getStatus(value) {
    const status = this.cleanText(value).toLowerCase();

    if (status.includes("going") || status.includes("curso")) return 0;
    if (status.includes("complet") || status === "end") return 1;
    if (status.includes("hold") || status.includes("pausa")) return 2;
    if (status.includes("cancel")) return 3;

    return 5;
  }

  // "14 de noviembre de 2026" -> ms timestamp string.
  parseDate(value) {
    const match = this.cleanText(value)
      .toLowerCase()
      .match(/(\d{1,2}) de ([a-z]+) de (\d{4})/);

    if (!match) return "";

    const month = MARMOTA_MONTHS.indexOf(match[2]);

    return month < 0
      ? ""
      : String(Date.UTC(Number(match[3]), month, Number(match[1])));
  }

  async getDetail(url) {
    const link = this.absoluteUrl(url).replace(/\/*$/, "/");
    const doc = await this.fetchDocument(link);
    const title = this.cleanText(doc.selectFirst(".post-title h1")?.text);

    if (!title) {
      throw new Error("Marmota Comics: no se encontraron los detalles");
    }

    const fields = {};

    for (const item of doc.select(".post-content_item")) {
      const label = this.cleanText(
        item.selectFirst(".summary-heading")?.text
      ).toLowerCase();

      if (label) {
        fields[label] = this.cleanText(
          item.selectFirst(".summary-content")?.text
        );
      }
    }

    const texts = selector => doc
      .select(selector)
      .map(element => this.cleanText(element.text))
      .filter(Boolean);

    // Some synopses carry injected spam links, styled to look like plain text.
    const summary = new Document(
      (doc.selectFirst(".summary__content")?.innerHtml || "")
        .replace(/<a\b[^>]*color:\s*inherit[^>]*>[\s\S]*?<\/a>/gi, "")
    );
    const description = summary
      .select("p")
      .map(element => this.cleanText(element.text))
      .filter(Boolean);

    if (fields["nombre alternativo"]) {
      description.push(`Nombre alternativo: ${fields["nombre alternativo"]}`);
    }

    if (fields["publicación"]) {
      description.push(`Publicación: ${fields["publicación"]}`);
    }

    // The chapter list is loaded separately by the site.
    const chaptersUrl = `${link}ajax/chapters/`;
    const chaptersDoc = this.checkResponse(
      await new Client().post(
        chaptersUrl,
        {
          ...this.getHeaders(),
          "Referer": link,
          "X-Requested-With": "XMLHttpRequest"
        },
        {}
      ),
      chaptersUrl
    );

    const chapters = [];

    for (const item of chaptersDoc.select("li.wp-manga-chapter")) {
      const anchor = item.selectFirst("a");
      const chapterUrl = this.absoluteUrl(anchor?.attr("href"));

      if (!chapterUrl) continue;

      chapters.push({
        name: this.cleanText(anchor.text) || "Capítulo",
        url: chapterUrl,
        dateUpload: this.parseDate(
          item.selectFirst(".chapter-release-date")?.text
        )
      });
    }

    return {
      name: title,
      title,
      link,
      imageUrl: this.imageUrl(doc.selectFirst(".summary_image img")),
      description: description.join("\n\n"),
      author: texts(".author-content a").join(", "),
      artist: texts(".artist-content a").join(", "),
      genre: texts(".genres-content a"),
      status: this.getStatus(fields["estado"]),
      episodes: chapters,
      chapters
    };
  }

  async getPageList(url) {
    const doc = await this.fetchDocument(this.absoluteUrl(url));
    const headers = {
      "Referer": `${this.baseUrl}/`,
      "Accept": "image/avif,image/webp,image/*,*/*"
    };

    const pages = doc
      .select("img.wp-manga-chapter-img")
      .map(image => this.imageUrl(image))
      .filter(Boolean)
      .map(imageUrl => ({ url: imageUrl, headers }));

    if (!pages.length) {
      throw new Error(
        "Marmota Comics: no se encontraron las imágenes del capítulo"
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

    const group = (name, entries) => ({
      type_name: "GroupFilter",
      name,
      state: entries.map(entry => ({
        type_name: "CheckBox",
        name: entry[0],
        value: entry[1],
        state: false
      }))
    });

    const text = name => ({ type_name: "TextFilter", name, state: "" });

    return [
      group("Géneros y editoriales", MARMOTA_GENRES),
      select("Coincidencia de géneros", [
        ["Cualquiera de los seleccionados", ""],
        ["Todos los seleccionados", "1"]
      ]),
      group("Estado", MARMOTA_STATUSES),
      text("Autor"),
      text("Artista"),
      text("Año"),
      select("Contenido para adultos", [
        ["Mostrar todo", ""],
        ["Ocultar", "0"],
        ["Solo adultos", "1"]
      ]),
      select("Ordenar por", [
        ["Relevancia", ""],
        ["Más vistos", "views"],
        ["Actualización", "latest"],
        ["Tendencia", "trending"],
        ["Calificación", "rating"],
        ["Nuevos", "new-manga"],
        ["Alfabético", "alphabet"]
      ])
    ];
  }
}
