# Syed’s corner

The existing static portfolio at **syedimam.work**, in the `Malanaa/port-web` repository. GitHub Pages serves the checked in HTML, CSS, JavaScript, and résumé directly. No application server, runtime API, package dependencies, or hosted website service is needed.

## Working locally

```sh
npm run dev
```

Starts a Python static server at `http://127.0.0.1:5173`.

```sh
npm run generate
npm run check
npm run build
```

Generation writes the complete HTML pages and discovery files. Checks validate local destinations, headings, labels, project bindings, identity metadata, publication data, punctuation, the preserved original essay, and the mathematical attractors. The optional build runs generation and copies public files into `dist/`. The repository root remains directly publishable through the existing GitHub Pages setup, with `CNAME` and `.nojekyll` preserved.

## Editing the notebook

`content/essays.json` contains the essay titles, descriptions, topics, dates, sections, references, and related reading. There are 28 essays in this edition. Each gets its own static page, unique title, canonical address, author byline, and structured article metadata. Five curated collection pages provide links to every essay.

Add or edit content in that JSON file, then run `npm run generate`. Article prose uses neither dash punctuation nor semicolons. Keep valid date and URL syntax in the metadata. References are optional arrays of objects with `label` and `url` fields. Related reading contains two existing essay slugs.

The original seven paragraphs of “Her Happy Thoughts” live in `content/original-essay.html`. Validation protects them with a checksum. All pages are readable before JavaScript runs. The design uses typography instead of photographs.

`content/projects.json` supplies both the homepage project dialogs and five crawlable project pages. Edit the project information there and regenerate to keep both versions consistent.

## Main files

| File | Purpose |
| --- | --- |
| `index.html` | Portfolio content, interactive art, and notebook entry points |
| `assets/style.css` | Shared layout and accessible controls |
| `assets/atelier.css` | Portfolio typography, ink palettes, and computational art presentation |
| `assets/notebook.css` | Typographic journal, article reader, author profile, and project pages |
| `assets/app.js` | Attractor simulation, command search, project dialogs, and terminal |
| `assets/notebook.js` | Essay search, filters, sorting, bookmarks, reading progress, and reader preferences |
| `scripts/generate.mjs` | Static pages, project and essay search data, sitemap, and RSS |
| `scripts/check-seo.py` | Publication graph and content validation |
| `info/resume_syed_imam.pdf` | Current résumé |

## Reader behavior

Search covers the full essay text and supports shareable topic and query URLs. Readers can switch between poster and index layouts, save essays, follow related reading, or take a random route through the visible results. Bookmarks, type size, focus mode, theme, and reading positions are stored only on the current device. Storage failures fall back gracefully. No account is needed.

The homepage command palette searches all essays and projects. The Lorenz, Rössler, and Thomas attractors use RK4 integration and pause when outside the viewport or when the tab is hidden. Reduced motion preferences are respected. Frame export is generated locally.

Search metadata associates the work and writing with Syed Abdullah Imam through bylines, an author profile, Person data, and the LinkedIn and GitHub profile links. Page titles stay focused on their subject. `sitemap.xml`, `robots.txt`, and `feed.xml` are generated or maintained in the repository. Search engine crawling and ranking happen after deployment and remain outside the site’s control.
