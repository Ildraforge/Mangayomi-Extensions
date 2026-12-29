const mangayomiSources = [
  {
    name: "Project Gutenberg",
    lang: "es",
    langs: ["es"],
    baseUrl: "https://www.gutenberg.org",
    apiUrl: "",
    iconUrl: "https://www.gutenberg.org/gutenberg/apple-icon.png",
    typeSource: "single",
    itemType: 2,
    isManga: false,
    isNsfw: true,
    version: "0.1.1",
    dateFormat: "",
    dateFormatLocale: "",
    pkgPath: "novel/src/es/gutenberg.js",
    notes: "Libros de dominio público. Abre en español; el filtro Idioma da acceso al catálogo en inglés y otros idiomas."
  }
];

// Project Gutenberg asks automated tools to stay off its main site, so books
// come from the mirrors it lists in https://www.gutenberg.org/MIRRORS.ALL
const GUTENBERG_MIRRORS = [
  "https://mirror.cs.odu.edu/gutenberg-epub",
  "https://gutenberg.pglaf.org/cache/epub"
];

// Static catalog generated from Project Gutenberg's official feeds, sorted by
// downloads. The test branch is only used until the files reach main.
const GUTENBERG_CATALOGS = [
  "https://raw.githubusercontent.com/Ildraforge/Mangayomi-Extensions/main/data/gutenberg",
  "https://raw.githubusercontent.com/Ildraforge/Mangayomi-Extensions/test/data/gutenberg"
];

const GUTENBERG_LANGUAGES = [
  ["Español", "es"],
  ["Inglés", "en"],
  ["Francés", "fr"],
  ["Finés", "fi"],
  ["Alemán", "de"],
  ["Neerlandés", "nl"],
  ["Italiano", "it"],
  ["Portugués", "pt"],
  ["Húngaro", "hu"],
  ["Chino", "zh"],
  ["Sueco", "sv"],
  ["Griego", "el"],
  ["Esperanto", "eo"],
  ["Latín", "la"],
  ["Catalán", "ca"],
  ["Danés", "da"],
  ["Tagalo", "tl"],
  ["Polaco", "pl"],
  ["Noruego", "no"],
  ["Frisón", "fy"],
  ["Japonés", "ja"],
  ["Afrikáans", "af"],
  ["Galés", "cy"],
  ["Otros idiomas", "other"]
];

// [label, Project Gutenberg category]. The position is the genre code used in
// the catalog files (character 48 + index): append only, never reorder.
const GUTENBERG_GENRES = [
  ["Novelas", "Novels"],
  ["Cuentos", "Short Stories"],
  ["Clásicos de la literatura", "Classics of Literature"],
  ["Aventuras", "Adventure"],
  ["Ciencia ficción y fantasía", "Science-Fiction & Fantasy"],
  ["Romance", "Romance"],
  ["Crimen, suspenso y misterio", "Crime, Thrillers and Mystery"],
  ["Novela histórica", "Historical Novels"],
  ["Humor", "Humour"],
  ["Infantil y juvenil", "Children & Young Adult Reading"],
  ["Mitología, leyendas y folclore", "Mythology, Legends & Folklore"],
  ["Poesía", "Poetry"],
  ["Teatro y cine", "Plays/Films/Dramas"],
  ["Literatura estadounidense", "American Literature"],
  ["Literatura británica", "British Literature"],
  ["Literatura francesa", "French Literature"],
  ["Literatura alemana", "German Literature"],
  ["Literatura rusa", "Russian Literature"],
  ["Otras literaturas", "Literature - Other"],
  ["Biografías", "Biographies"],
  ["Ensayos, cartas y discursos", "Essays, Letters & Speeches"],
  ["Diarios y revistas", "Journals"],
  ["Viajes", "Travel Writing"],
  ["Filosofía y ética", "Philosophy & Ethics"],
  ["Religión y espiritualidad", "Religion/Spirituality"],
  ["Psicología y psiquiatría", "Psychiatry/Psychology"],
  ["Arte", "Art"],
  ["Música", "Music"],
  ["Arquitectura", "Architecture"],
  ["Política", "Politics"],
  ["Economía", "Economics"],
  ["Sociología", "Sociology"],
  ["Naturaleza, jardinería y animales", "Nature/Gardening/Animals"],
  ["Cocina y bebidas", "Cooking & Drinking"],
  ["Salud y medicina", "Health & Medicine"],
  ["Deportes y pasatiempos", "Sports/Hobbies"],
  ["Manuales prácticos", "How To ..."],
  ["Historia antigua", "History - Ancient"],
  ["Historia medieval", "History - Medieval/Middle Ages"],
  ["Historia moderna temprana (1450-1750)", "History - Early Modern (c. 1450-1750)"],
  ["Historia moderna (desde 1750)", "History - Modern (1750+)"],
  ["Historia de América (EE. UU.)", "History - American"],
  ["Historia británica", "History - British"],
  ["Historia europea", "History - European"],
  ["Historia militar", "History - Warfare"],
  ["Historia de las religiones", "History - Religious"],
  ["Historia de la realeza", "History - Royalty"],
  ["Otra historia", "History - Other"],
  ["Sexualidad y erotismo", "Sexuality & Erotica"]
];

const GUTENBERG_PAGE_SIZE = 30;
// Visible characters. Longer sections are split by subheadings, then in parts.
const GUTENBERG_LONG_SECTION = 80000;
const GUTENBERG_PART_SIZE = 40000;
const GUTENBERG_SHORT_SECTION = 200;

const GUTENBERG_DIVISION =
  /^(part|book|volume|vol|act|libro|parte|tomo|acto|jornada|livre|partie|tome|acte|teil|buch|band|deel|boek|osa|primera|segunda|tercera|cuarta|quinta|sexta|first|second|third|fourth|fifth)\b/i;
const GUTENBERG_CONTENTS =
  /^(the )?(table of )?(contents|illustrations|list of illustrations|índice.*|indice.*|contenido|ilustraciones|tabla de materias|sommaire|table( des .*)?|inhalt.*|inhoud|sisällys.*|sumário|index)[.:]?$/i;

const GUTENBERG_BYLINE = /^(by|por|par|von|di) /i;

// Last book opened, so reading on does not download it again.
let gutenbergBook = null;

class DefaultExtension extends MProvider {
  constructor() {
    super();
    this.baseUrl = "https://www.gutenberg.org";
  }

  cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  // Tries each base URL in order and returns the first good response body.
  async fetchFirst(bases, path) {
    let status = "";

    for (const base of bases) {
      try {
        const response = await new Client().get(`${base}/${path}`, {
          "Accept": "*/*"
        });

        if (response.statusCode === 200 && response.body) {
          return response.body;
        }

        // A plain "not found" says more than a later connection failure.
        status = status || `HTTP ${response.statusCode}`;
      } catch (error) {
        status = status || String(error?.message || error);
      }
    }

    throw new Error(`Project Gutenberg: no se pudo cargar ${path} (${status})`);
  }

  // --- Catalog -----------------------------------------------------------

  async fetchChunk(language, number) {
    const body = await this.fetchFirst(
      GUTENBERG_CATALOGS,
      `${language}-${number}.txt`
    );
    const lines = body.split("\n").filter(Boolean);
    const header = lines[0]?.startsWith("#") ? lines.shift() : "#1";

    return { lines, chunks: Number(header.slice(1).split("\t")[0]) || 1 };
  }

  normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  async fetchCatalog(page, options) {
    const { language = "es", genre = "", sort = "", query = "" } = options || {};
    const words = this.normalize(query).split(/[\s,.;:]+/).filter(Boolean);
    const start = (Math.max(1, Number(page) || 1) - 1) * GUTENBERG_PAGE_SIZE;
    const end = start + GUTENBERG_PAGE_SIZE;

    const matches = line => {
      const fields = line.split("\t");

      if (genre && !(fields[3] || "").includes(genre)) return false;
      if (!words.length) return true;

      const text = this.normalize(`${fields[1]} ${fields[2]}`);

      return words.every(word => text.includes(word));
    };

    const first = await this.fetchChunk(language, 1);
    let found = first.lines.filter(matches);

    if (words.length || sort) {
      // These need the whole catalog of the language.
      const rest = [];

      for (let number = 2; number <= first.chunks; number++) {
        rest.push(this.fetchChunk(language, number));
      }

      for (const chunk of await Promise.all(rest)) {
        found = found.concat(chunk.lines.filter(matches));
      }
    } else {
      // Already in order of popularity: stop as soon as the page is full.
      for (
        let number = 2;
        number <= first.chunks && found.length <= end;
        number++
      ) {
        const chunk = await this.fetchChunk(language, number);

        found = found.concat(chunk.lines.filter(matches));
      }
    }

    if (sort === "recent") {
      found = found
        .map(line => [parseInt(line, 10), line])
        .sort((a, b) => b[0] - a[0])
        .map(entry => entry[1]);
    } else if (sort === "title" || sort === "author") {
      const field = sort === "title" ? 1 : 2;

      found = found
        .map(line => [this.normalize(line.split("\t")[field]), line])
        // Books without an author go last.
        .sort((a, b) => {
          if (!a[0] !== !b[0]) return a[0] ? -1 : 1;
          return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
        })
        .map(entry => entry[1]);
    }

    return {
      list: found.slice(start, end).map(line => {
        const [id, title] = line.split("\t");

        return {
          name: title,
          imageUrl: this.coverUrl(id),
          link: `${this.baseUrl}/ebooks/${id}`
        };
      }),
      hasNextPage: found.length > end
    };
  }

  coverUrl(id) {
    return `${GUTENBERG_MIRRORS[0]}/${id}/pg${id}.cover.medium.jpg`;
  }

  async getPopular(page) {
    return this.fetchCatalog(page);
  }

  get supportsLatest() {
    return true;
  }

  async getLatestUpdates(page) {
    return this.fetchCatalog(page, { sort: "recent" });
  }

  async search(query, page, filters) {
    const options = { query };
    const names = {
      "Idioma": "language",
      "Género": "genre",
      "Ordenar por": "sort"
    };
    const list = Array.isArray(filters)
      ? filters
      : Array.isArray(filters?.filters)
        ? filters.filters
        : [];

    for (const filter of list) {
      const key = names[filter?.name];
      const selected = (filter?.values || [])[Number(filter?.state || 0)];

      if (key && selected?.value) options[key] = String(selected.value);
    }

    return this.fetchCatalog(page, options);
  }

  // --- Book --------------------------------------------------------------

  bookId(url) {
    const match = String(url || "").match(/\/(?:ebooks|epub)\/(\d+)/);

    if (!match) {
      throw new Error("Project Gutenberg: dirección de libro no válida");
    }

    return match[1];
  }

  decode(value) {
    const named = {
      amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " "
    };

    return String(value || "").replace(
      /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
      (entity, code) => {
        if (code[0] !== "#") return named[code.toLowerCase()] ?? entity;

        const number = /^#x/i.test(code)
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);

        return number > 0 && number < 0x110000
          ? String.fromCodePoint(number)
          : "";
      }
    );
  }

  visibleText(html) {
    return this.cleanText(this.decode(String(html).replace(/<[^>]*>/g, " ")));
  }

  // Keeps the text only: page numbers go away, links are unwrapped, and images
  // used as initials or as whole titles are replaced by their description.
  cleanBook(html) {
    return html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<\/?a\b[^>]*>/gi, "")
      .replace(
        /<span\b[^>]*class="[^"]*(?:pagenum|pageno|page-?num|pgnum)[^"]*"[^>]*>[^<]*(?:<(?!\/span)[^>]*>[^<]*)*<\/span>/gi,
        ""
      )
      .replace(/<img\b[^>]*>/gi, tag => {
        const alt = (tag.match(/\balt="([^"]*)"/i) || [])[1] || "";

        return alt.trim().length <= 2 ? alt.trim() : tag;
      });
  }

  // Leaves in the HTML only what the reader needs, with every tag closed.
  tidyHtml(html, id) {
    const open = [];
    const voids = /^(br|hr|img|wbr|col)$/;
    const result = html.replace(
      /<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi,
      (tag, closing, rawName, attributes) => {
        const name = rawName.toLowerCase();

        if (/^(html|head|body|meta|link|input|button|form)$/.test(name)) {
          return "";
        }

        if (voids.test(name)) {
          if (name !== "img") return `<${name}>`;

          const src = (attributes.match(/\bsrc="([^"]*)"/i) || [])[1];
          const alt = (attributes.match(/\balt="([^"]*)"/i) || [])[1] || "";

          if (!src || /^data:/i.test(src)) return "";

          return `<img src="${/^https?:/.test(src)
            ? src
            : `${GUTENBERG_MIRRORS[0]}/${id}/${src}`}" alt="${alt}">`;
        }

        if (!closing) {
          open.push(name);

          const span = attributes.match(/\b(?:col|row)span="?\d+"?/gi);

          return `<${name}${span ? ` ${span.join(" ")}` : ""}>`;
        }

        const index = open.lastIndexOf(name);

        // Closes a tag opened in an earlier chapter.
        if (index < 0) return "";

        return open.splice(index).reverse().map(item => `</${item}>`).join("");
      }
    );

    return result + open.reverse().map(item => `</${item}>`).join("");
  }

  headingTitle(html) {
    const clean = html
      .replace(
        /<(span|div|p)\b[^>]*class="[^"]*caption[^"]*"[^>]*>[\s\S]*?<\/\1>/gi,
        " "
      );
    const title = this.visibleText(clean);

    if (title) return title;

    const alt = (html.match(/\balt="([^"]+)"/i) || [])[1];

    return this.cleanText(this.decode(alt));
  }

  // Splits html at every heading of the given level.
  splitAtLevel(html, level) {
    const heading = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, "gi");
    const sections = [];
    let start = 0;
    let title = "";
    let match;

    while ((match = heading.exec(html))) {
      sections.push({ title, html: html.slice(start, match.index) });
      start = match.index;
      title = this.headingTitle(match[1]);
    }

    sections.push({ title, html: html.slice(start) });

    return sections
      .map(section => ({
        ...section,
        length: this.visibleText(section.html).length
      }))
      .filter(section => section.length);
  }

  // Books do not agree on which heading level holds the chapters, so a level is
  // only used while the sections it leaves are still too long.
  splitSection(section, level) {
    if (section.length <= GUTENBERG_LONG_SECTION) return [section];
    if (level > 5) return this.splitInParts(section);

    const pieces = this.splitAtLevel(section.html, level);

    // One piece splits nothing; hundreds of tiny ones are numbered verses.
    if (
      pieces.length < 2 ||
      (pieces.length > 20 && section.length / pieces.length < 1500)
    ) {
      return this.splitSection(section, level + 1);
    }

    return pieces.flatMap((piece, index) =>
      this.splitSection(
        {
          ...piece,
          title: piece.title || (index ? "" : section.title),
          parent: index ? section.title : section.parent
        },
        level + 1
      )
    );
  }

  splitInParts(section) {
    const paragraphs = section.html.split(/(?=<(?:p|h[1-6]|table)\b)/i);
    const parts = [];
    let html = "";
    let length = 0;

    for (const paragraph of paragraphs) {
      html += paragraph;
      length += paragraph.replace(/<[^>]*>/g, "").length;

      if (length >= GUTENBERG_PART_SIZE) {
        parts.push({ html, length });
        html = "";
        length = 0;
      }
    }

    if (length) parts.push({ html, length });

    // Avoids a last part of a few lines.
    if (parts.length > 1 && parts[parts.length - 1].length < 4000) {
      const last = parts.pop();

      parts[parts.length - 1].html += last.html;
      parts[parts.length - 1].length += last.length;
    }

    return parts.map((part, index) => ({
      ...part,
      parent: section.parent,
      title: parts.length === 1
        ? section.title
        : this.cleanText(`${section.title} (parte ${index + 1})`)
    }));
  }

  splitBook(source, id) {
    const begin = source.match(
      /\*\*\*\s*START OF TH[^*]*\*\*\*[\s\S]{0,60}?<\/(?:header|section|div)>/i
    ) || source.match(/\*\*\*\s*START OF TH[^*]*\*\*\*/i);
    let html = begin
      ? source.slice(begin.index + begin[0].length)
      : source.replace(/^[\s\S]*?<body[^>]*>/i, "");
    const finish = html.search(
      /<(?:footer|section|div)\b[^>]*id="pg-footer"|\*\*\*\s*END OF TH/i
    );

    if (finish >= 0) html = html.slice(0, finish);

    html = this.cleanBook(html);

    // The first two levels always split: they hold titles, parts and chapters.
    let sections = this.splitAtLevel(html, 1)
      .flatMap(section => this.splitAtLevel(section.html, 2).map(piece => ({
        ...piece,
        title: piece.title || section.title
      })));

    if (sections.length > 400) {
      sections = [{ title: "", html, length: this.visibleText(html).length }];
    }

    sections = sections.flatMap(section => this.splitSection(section, 3));

    const chapters = [];
    let pending = "";
    let division = "";

    for (const section of sections) {
      if (GUTENBERG_CONTENTS.test(section.title) && section.length < 12000) {
        continue;
      }

      const body = section.length - section.title.length;

      // A lone title ("PART ONE", the title page) opens the next chapter.
      if (body < GUTENBERG_SHORT_SECTION) {
        pending += section.html;

        if (GUTENBERG_DIVISION.test(section.title)) {
          division = section.title;
        }

        continue;
      }

      chapters.push({
        title: [division, section.title].filter(Boolean).join(" · "),
        parent: section.parent || "",
        html: pending + section.html
      });
      pending = "";
      division = "";
    }

    if (pending) {
      if (chapters.length) chapters[chapters.length - 1].html += pending;
      else chapters.push({ title: "", parent: "", html: pending });
    }

    const repeated = () => {
      const counts = {};

      for (const { title } of chapters) counts[title] = (counts[title] || 0) + 1;

      return title => title && counts[title] > 1;
    };

    for (const chapter of chapters) {
      if (GUTENBERG_BYLINE.test(chapter.title)) chapter.title = "";
    }

    // "I." repeated in every part: say which part it belongs to and, if that
    // is not enough, number it.
    let isRepeated = repeated();

    for (const chapter of chapters) {
      if (
        isRepeated(chapter.title) &&
        chapter.parent &&
        chapter.parent !== chapter.title
      ) {
        chapter.title = `${chapter.parent} · ${chapter.title}`;
      }
    }

    isRepeated = repeated();

    return chapters.map((chapter, index) => {
      let title = isRepeated(chapter.title)
        ? `${index + 1}. ${chapter.title}`
        : chapter.title;

      if (!title) {
        title = chapters.length === 1
          ? "Texto completo"
          : index ? `Sección ${index + 1}` : "Inicio";
      }

      if (title.length > 120) title = `${title.slice(0, 117)}...`;

      return { title, html: chapter.html };
    });
  }

  async fetchBook(id) {
    if (gutenbergBook?.id === id) return gutenbergBook.chapters;

    let source;

    try {
      source = await this.fetchFirst(GUTENBERG_MIRRORS, `${id}/pg${id}-images.html`);
    } catch (error) {
      if (!/HTTP 404/.test(String(error?.message))) throw error;

      throw new Error(
        "Project Gutenberg: este libro no tiene versión de texto para leer en línea"
      );
    }

    const chapters = this.splitBook(source, id);

    gutenbergBook = { id, chapters };

    return chapters;
  }

  async getDetail(url) {
    const id = this.bookId(url);
    const link = `${this.baseUrl}/ebooks/${id}`;
    const [record, sections] = await Promise.all([
      this.fetchFirst(GUTENBERG_MIRRORS, `${id}/pg${id}.rdf`),
      this.fetchBook(id)
    ]);

    const all = (pattern, text = record) =>
      [...text.matchAll(pattern)].map(match => this.cleanText(this.decode(match[1])));
    const people = tag => all(
      /<pgterms:name>([\s\S]*?)<\/pgterms:name>/g,
      [...record.matchAll(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>`, "g"))]
        .map(match => match[0])
        .join("")
    ).map(name => {
      const [last, first] = name.replace(/\s*\([^)]*\)/g, "").split(", ");

      return first ? `${first} ${last}` : last;
    });

    const title = all(/<dcterms:title>([\s\S]*?)<\/dcterms:title>/g)[0] ||
      `Libro ${id}`;
    const shelves = [...record.matchAll(/<pgterms:bookshelf>[\s\S]*?<\/pgterms:bookshelf>/g)]
      .map(match => all(/<rdf:value>([\s\S]*?)<\/rdf:value>/g, match[0])[0] || "");
    const genre = GUTENBERG_GENRES
      .filter(entry => shelves.includes(`Category: ${entry[1]}`))
      .map(entry => entry[0]);
    const code = (record.match(
      /<dcterms:language>[\s\S]*?<rdf:value[^>]*>([^<]*)</
    ) || [])[1];
    const language = GUTENBERG_LANGUAGES.find(entry => entry[1] === code)?.[0];
    const issued = (record.match(/<dcterms:issued[^>]*>(\d{4}-\d{2}-\d{2})/) || [])[1];
    const translators = people("marcrel:trl");

    const description = all(/<pgterms:marc520>([\s\S]*?)<\/pgterms:marc520>/g)
      .map(text => text.replace(
        "(This is an automatically generated summary.)",
        "(Resumen generado automáticamente por Project Gutenberg.)"
      ));

    if (language) description.push(`Idioma: ${language}`);
    if (translators.length) {
      description.push(`Traducción: ${translators.join(", ")}`);
    }

    const dateUpload = issued ? String(Date.parse(`${issued}T00:00:00Z`)) : "";
    const chapters = sections
      .map((section, index) => ({
        name: section.title,
        url: `${link}#cap-${index + 1}`,
        dateUpload
      }))
      .reverse();

    return {
      name: title,
      title,
      link,
      imageUrl: this.coverUrl(id),
      description: description.join("\n\n"),
      author: people("dcterms:creator").join(", "),
      artist: "",
      genre,
      status: 1,
      episodes: chapters,
      chapters
    };
  }

  // Older app versions pass only the URL.
  async getHtmlContent(name, url) {
    const link = url || name;
    const id = this.bookId(link);
    const number = Number((String(link).match(/#cap-(\d+)/) || [])[1]) || 1;
    const chapter = (await this.fetchBook(id))[number - 1];

    if (!chapter) {
      throw new Error(
        "Project Gutenberg: el capítulo ya no existe; actualiza el libro"
      );
    }

    return this.tidyHtml(chapter.html, id);
  }

  async cleanHtmlContent(html) {
    return html;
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
      select("Idioma", GUTENBERG_LANGUAGES),
      select("Género", [
        ["Todos", ""],
        ...GUTENBERG_GENRES.map((entry, index) => [
          entry[0],
          String.fromCharCode(48 + index)
        ])
      ]),
      select("Ordenar por", [
        ["Más descargados", ""],
        ["Más recientes", "recent"],
        ["Título", "title"],
        ["Autor", "author"]
      ])
    ];
  }
}
