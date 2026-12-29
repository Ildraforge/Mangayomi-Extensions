
# Mangayomi Extensions

Community-maintained JavaScript extensions for [Mangayomi](https://github.com/kodjodevf/mangayomi), focused on Spanish-language manga, manhwa, manhua, webcomics, comics, and anime, plus an English comics source and public-domain books.

> **Disclaimer:** This is an unofficial community project. It is not affiliated with Mangayomi or any of the content providers supported by these extensions.

## Available Extensions

| Extension | Type | Language | Version | Status |
|---|---|---|---|---|
| [ManhwaWeb](https://manhwaweb.com) | Manga | Spanish (`es`) | `0.1.4` | Functional |
| [WEBTOON Español](https://www.webtoons.com/es) | Manga | Spanish (`es`) | `0.3.1` | Experimental |
| [Olympus Scans](https://olympusxyz.com) | Manga | Spanish (`es`) | `0.1.4` | Experimental |
| [MangaOni](https://manga-oni.com) | Manga | Spanish (`es`) | `0.2.0` | Functional |
| [Marmota Comics](https://marmota.me) | Manga (comics) | Spanish (`es`) | `0.1.0` | Functional |
| [ReadComicsOnline](https://readcomicsonline.lol) | Manga (comics) | English (`en`) | `0.1.0` | Functional |
| [MegaBanana](https://megabanana.mx) | Manga (comics) | Spanish (`es`) | `0.1.0` | Experimental |
| [JKAnime](https://jkanime.net) | Anime | Spanish (`es`) | `0.3.0` | Working / Tested in-app |
| [Project Gutenberg](https://www.gutenberg.org) | Novel (books) | Spanish (`es`) by default, plus English and others | `0.1.1` | Functional |

All nine extensions are listed in this repository's `index.json`.

## Installation

1. Install Mangayomi on your device.
2. Open the extension repository settings.
3. Add the following repository URL:

   ```text
   https://raw.githubusercontent.com/Ildraforge/Mangayomi-Extensions/main/index.json
   ```

4. Refresh the extension list.
5. Find and install your preferred extension.
6. Open manga extensions from the manga browsing section, anime extensions from the anime browsing section, or novel extensions from the novel browsing section.

**Note:** ManhwaWeb, MangaOni, Marmota Comics, MegaBanana, and Project Gutenberg contain adult content. Enable NSFW / 18+ extensions in Mangayomi's settings if you want to use those sources.

ReadComicsOnline is an English source. Enable English in Mangayomi's extension language settings if it does not appear.

## Manga Extensions

### ManhwaWeb

**Version:** `0.1.4`  
**Language:** Spanish (`es`)  
**Status:** Functional  
**Content rating:** NSFW / 18+

A JavaScript extension that integrates the Spanish-language ManhwaWeb catalog into Mangayomi.

#### Features

- Browse titles with cover images.
- Search manga, manhwa, manhua, and other supported content.
- View descriptions, authors, publication status, and chapter lists.
- Read chapters directly in Mangayomi.
- Browse popular titles and recent additions.
- Filter by:
  - Content type (Manhwa, Manga, Manhua, Doujinshi, Novel, One-shot).
  - Demographic (Seinen, Shonen, Josei, Shojo).
  - Publication status.
  - Adult content.
  - Genre, with up to four simultaneously selected genres.
- Sort by title, creation date, popularity, or chapter count, in ascending or descending order.

#### Tested Functionality

The catalog, search, filters, chapter lists, and chapter reading have been tested on Mangayomi 0.9.8 for Android.

#### Known Limitations

- Requires an internet connection.
- Availability depends on the ManhwaWeb website and its API.
- Website or API changes may temporarily break the extension.
- Genre filtering follows the source website's limit of four selected genres.

### WEBTOON Español

**Version:** `0.3.1`  
**Language:** Spanish (`es`)  
**Status:** Experimental / Under development

A JavaScript extension intended to provide access to publicly available Spanish-language WEBTOON series through Mangayomi.

#### Current Functionality

- Browse a catalog of Spanish-language WEBTOON series.
- Display series covers and titles.
- Search for series by title.
- Display series details, including descriptions, authors, and genres.
- Extract episode information from WEBTOON pages (currently under investigation).
- Extract publicly accessible episode images (implementation available; Android reading not yet verified).

#### Current Development Status

The extension has been tested on Mangayomi 0.9.8 for Android.

**Confirmed working:**

- Extension installation and recognition.
- Catalog display.
- Series details, including title, cover, description, authors, and genre.

**Implemented but not fully verified:**

- Search functionality.
- Episode image loading.

**Known issue:**

- Series details currently display `0 chapters` despite publicly available episodes being present on the source website.

Version `0.3.1` temporarily limits episode extraction to the first page of a series to help diagnose this issue.

The episode list and chapter reading functionality should not be considered functional until further testing is completed.

#### Limitations

- The current catalog implementation focuses on the Fantasy genre.
- Full catalog coverage and genre browsing are not yet implemented.
- Paid, locked, and app-exclusive episodes are not supported.
- Website changes may affect catalog, metadata, episode, and image extraction.
- This extension does not bypass WEBTOON access restrictions.

### Olympus Scans

**Version:** `0.1.4`  
**Language:** Spanish (`es`)  
**Status:** Experimental

A JavaScript extension integrating the Olympus Scans catalog into Mangayomi.

#### Implemented Features

- Browse series from the Olympus Scans catalog.
- Search for series by title.
- Display series information and cover images.
- Retrieve chapter lists.
- Extract chapter images for reading.
- Access the source website's available catalog data.

#### Limitations

- Functionality depends on the source website and its API.
- Changes to the website may affect search, chapter extraction, or image loading.
- Compatibility and reading behavior should be verified on each supported platform.

### MangaOni

**Version:** `0.2.0`  
**Language:** Spanish (`es`)  
**Status:** Functional  
**Content rating:** NSFW / 18+ (hidden by default in the catalog)

A JavaScript extension integrating the MangaOni catalog (manga, manhwa, manhua, one-shots, and novels) into Mangayomi.

#### Implemented Features

- Browse popular (by views) and recently added titles.
- Search by title.
- Filter by genre, status, type (Manga, Manhwa, One shot, Manhua, Novela), +18 content, sort order, and direction.
- Display covers, alternative titles, authors, genres, status, and synopsis.
- Load the complete chapter list, including dates and uploader names.
- Read chapters, including long-strip ("cascada") chapters.
- Read novels, which the site publishes as page images.

#### Changelog

- `0.2.0`: Added novels to the catalog, search, and type filter.
- `0.1.0`: Initial release.

#### Tested Functionality

Version `0.1.0`: installation, catalog, search, filters, series details, chapter lists, and chapter reading have been tested on Mangayomi 0.9.97 for Android and Windows (beta).

The novels added in `0.2.0` have also been tested in the app.

Also verified with a Node.js test harness against the live site, including series with 1,200+ chapters and manga, manhwa, manhua, one-shot, and novel readers.

#### Known Limitations

- Novels appear in the manga section, not in Mangayomi's novel section: their pages are images, so font settings do not apply.
- Filters are ignored when searching by text (the site's search does not support them).
- Only one genre can be selected at a time, matching the source website.
- Website changes may affect catalog, details, or image extraction.

### Marmota Comics

**Version:** `0.1.0`  
**Language:** Spanish (`es`)  
**Status:** Functional  
**Content rating:** NSFW / 18+ (some titles are flagged as adult by the site; shown by default)

A JavaScript extension integrating the Marmota Comics catalog (DC, Marvel, Image, and independent comics translated into Spanish) into Mangayomi.

#### Implemented Features

- Browse popular (by views) and recently updated comics.
- Search by title, combined with any filter.
- Filter by genre/publisher (one or several, matching any or all), status, author, artist, year, and adult content.
- Sort by relevance, views, latest update, trending, rating, newest, or title.
- Display covers, alternative titles, authors, artists, genres, status, and synopsis.
- Load the complete chapter list with dates, and read chapters.

#### Tested Functionality

Tested on Mangayomi 0.9.97 for Android and Windows (beta). Also verified with a Node.js test harness against the live site: catalog, pagination, search, filters, details, chapter lists, and chapter images.

#### Known Limitations

- The site's sort orders have a fixed direction.
- Website changes may affect catalog, details, or image extraction.

### ReadComicsOnline

**Version:** `0.1.0`  
**Language:** English (`en`)  
**Status:** Functional

A JavaScript extension integrating the ReadComicsOnline catalog (Marvel, DC, Image, and other publishers) into Mangayomi.

#### Implemented Features

- Browse the full catalog by popularity or latest update.
- Search by title, combined with any filter.
- Filter by genre (one or several, matching any or all), publisher, status, and first letter.
- Sort by popularity, latest update, title, or number of issues, in either direction.
- Display covers, authors, artists, publisher, genres, status, and synopsis.
- Load the complete issue list with dates, including annuals and specials, and read issues.

#### Tested Functionality

Tested on Mangayomi 0.9.97 for Android and Windows (beta). Also verified with a Node.js test harness against the live site: full catalog, search, filters, details (including a series with 700+ issues), and issue images.

#### Known Limitations

- Some issues, mostly one-shots whose web address contains `:` or `/` (for example *Wolverine: Old Man Logan*), return a "Page Not Found" error on the website itself and cannot be read.
- Genre and publisher filter options are fixed in the extension; new ones added by the site require an update.
- Some series have no genre assigned on the site and do not appear when filtering by genre.
- Website changes may affect catalog, details, or image extraction.

### MegaBanana

**Version:** `0.1.0`  
**Language:** Spanish (`es`)  
**Status:** Experimental  
**Content rating:** NSFW / 18+ (some comics are for adults; the site does not flag them)

A JavaScript extension integrating MegaBanana's comics in Spanish (Marvel, DC, Image, and other publishers) into Mangayomi through the site's public API.

#### Implemented Features

- Browse readable comics, newest first.
- Search by title, combined with the publisher filter.
- Display covers, synopsis, publisher, and chapters, and read them.

#### Tested Functionality

Verified with a Node.js test harness against the live site: full catalog, search, filter, details, and chapter images. Not yet tested in the app.

#### Known Limitations

- Only comics that use the site's new reader are listed: 191 of 1,378 as of December 2026. The rest are Google Drive files that Mangayomi cannot display. Comics appear on their own as the site moves them to the new reader.
- The site does not provide authors, popularity, or per-chapter dates.
- Pages further down the catalog take longer to load, because the few readable comics there are spread among many that are not.

## Anime Extensions

### JKAnime

**Version:** `0.3.0`  
**Language:** Spanish (`es`)  
**Status:** Working / Tested in-app

A JavaScript anime extension for Mangayomi that integrates the JKAnime catalog and plays its HLS streams.

#### Implemented Features

- Browse the full JKAnime directory (about 5,200 titles) by popularity.
- Browse the latest episodes, followed by recently finished anime.
- Filter by genre, type, status, category (including Latino), demographic, year, season, and initial letter, and sort by popularity, date, or name.
- Search for anime by title.
- Extract titles, covers, synopses, genres, and status.
- Load complete episode lists, including long-running series.
- Play episodes from the Magi server, with Desu as a fallback.

#### Changelog

- `0.3.0`: Added the full paginated catalog, filters, and sorting.
- `0.2.0`: Fixed episode lists failing with HTTP 419 (Mangayomi's default client only exposes the last session cookie), added a cookie-free fallback, reduced the number of requests, and added genres and status.
- `0.1.2`: Fixed the episode-list POST body (form-encoded `_token` with a UTF-8 content type).
- `0.1.1`: Forwards the anime page's session cookies to the episode AJAX request and sends a full browser User-Agent.
- `0.1.0`: Initial experimental implementation.

#### Known Limitations

- The site limits how many requests can be made in a short time. If it is exceeded, the extension asks the user to wait.
- The Tengu server is not supported: it disguises its video segments and the player cannot open them.
- Text search ignores the filters and returns at most 30 results, a limit of the site itself.

## Novel Extensions

### Project Gutenberg

**Version:** `0.1.1`  
**Language:** Spanish (`es`) by default; English and other languages through the language filter  
**Status:** Functional  
**Content rating:** NSFW / 18+ (a small part of the catalog)

A JavaScript novel extension for reading Project Gutenberg's public-domain books as text.

#### Implemented Features

- Browse about 77,000 books by number of downloads or most recent release.
- Search by title and author, ignoring accents.
- Filter by language (23 languages plus "others") and genre, and sort by downloads, release, title, or author.
- Display covers, authors, translators, genres, and summaries.
- Split each book into chapters by its own headings; books without them are divided into parts.

#### Changelog

- `0.1.1`: Marked as NSFW and added the "Sexualidad y erotismo" genre.
- `0.1.0`: Initial release.

#### How It Works

- Project Gutenberg asks automated tools to stay off its main website, so books and covers are loaded from its official mirrors.
- The catalog is a static copy generated from Project Gutenberg's official feeds, stored in `data/gutenberg`. New books appear when that copy is regenerated.

#### Tested Functionality

Verified with a Node.js test harness against the live mirrors: catalog, search, filters, details, chapter splitting (30 varied books), and chapter text. Catalog and reading have also been tested in the app.

#### Known Limitations

- The catalog opens in Spanish. Text search only covers the language selected in the filter.
- Browsing English sorted by anything other than downloads, or searching it, downloads its whole list (about 4.5 MB uncompressed).
- A few books are only published as PDF or other formats and cannot be read.
- The "Sexuality & Erotica" category is included only in part: titles are reviewed one by one, and those that sexualize minors are left out.
- Chapter names depend on how each book was digitized. Most illustrations may not be shown by Mangayomi's novel reader.

## Compatibility

| Property | Value |
|---|---|
| Application | Mangayomi |
| Extension language | JavaScript |
| Catalog languages | Spanish (`es`), English (`en`); more for books |
| Manga sources | 7 |
| Anime sources | 1 |
| Novel sources | 1 |
| ManhwaWeb | `0.1.4` |
| WEBTOON Español | `0.3.1` |
| Olympus Scans | `0.1.4` |
| MangaOni | `0.2.0` |
| Marmota Comics | `0.1.0` |
| ReadComicsOnline | `0.1.0` |
| MegaBanana | `0.1.0` |
| JKAnime | `0.3.0` |
| Project Gutenberg | `0.1.1` |

ManhwaWeb and WEBTOON Español have been tested on Mangayomi 0.9.8 for Android.

MangaOni (`0.1.0`), Marmota Comics, and ReadComicsOnline have been tested on Mangayomi 0.9.97 for Android and Windows (beta).

Compatibility testing for Olympus Scans, MegaBanana, JKAnime, and Project Gutenberg is not fully documented here.

Functionality may vary depending on the Mangayomi version, device platform, and changes to third-party websites.

## Repository Structure

```text
Mangayomi-Extensions/
├── README.md
├── repo.json
├── index.json
├── data/
│   └── gutenberg/
│       └── (generated book catalog)
└── javascript/
    ├── manga/
    │   └── src/
    │       ├── en/
    │       │   └── readcomicsonline.js
    │       └── es/
    │           ├── manhwaweb.js
    │           ├── webtoon.js
    │           ├── olympus.js
    │           ├── mangaoni.js
    │           ├── marmota.js
    │           └── megabanana.js
    ├── anime/
    │   └── src/
    │       └── es/
    │           └── jkanime.js
    └── novel/
        └── src/
            └── es/
                └── gutenberg.js
```

The root `index.json` lists published extensions. Each extension has its own source identifier, version, and JavaScript implementation.

## Updates

Updates are distributed through this GitHub repository.

To check for new versions:

1. Open Mangayomi.
2. Refresh the extension repository list.
3. Check whether an extension update is available.
4. Install the update if applicable.

Development versions may contain incomplete features or temporary diagnostic changes.

## Reporting Issues

If you encounter a problem, open a [GitHub issue](https://github.com/Ildraforge/Mangayomi-Extensions/issues).

Please include:

- Extension name and version.
- Mangayomi version.
- Device platform.
- Description of the problem.
- Steps to reproduce it.
- Screenshots or relevant error messages, if available.

For WEBTOON Español, chapter listing and reading issues are particularly useful during experimental development.

For JKAnime, reports about episode loading, missing video sources, and HLS playback are especially helpful.

## Disclaimer

These extensions are independent integrations with third-party websites.

This repository does not host manga chapters, anime episodes, streaming videos, book texts, or copyrighted media.

All titles, artwork, images, logos, and trademarks belong to their respective owners.

Users are responsible for complying with applicable laws and the terms of service of the websites they access.

These extensions do not bypass paid access, DRM, or other content access restrictions.

## Credits

- [Mangayomi](https://github.com/kodjodevf/mangayomi) — Open-source manga and anime reader.
- [ManhwaWeb](https://manhwaweb.com) — Manga and manhwa content website.
- [WEBTOON](https://www.webtoons.com/es) — WEBTOON publishing platform.
- [Olympus Scans](https://olympusxyz.com) — Manga and manhwa content website.
- [MangaOni](https://manga-oni.com) — Manga, manhwa, manhua, and novel content website.
- [Marmota Comics](https://marmota.me) — Spanish-translated comics website.
- [ReadComicsOnline](https://readcomicsonline.lol) — English comics website.
- [MegaBanana](https://megabanana.mx) — Spanish-language comics website.
- [JKAnime](https://jkanime.net) — Anime catalog and streaming website.
- [Project Gutenberg](https://www.gutenberg.org) — Public-domain ebooks; mirror hosted by Old Dominion University.
```
