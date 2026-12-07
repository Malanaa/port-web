# Syed Abdullah Imam

Personal site at [syedimam.work](https://syedimam.work/). The homepage links to Syed’s research papers, Google Scholar profile, and paintings. Project details and experience are at `/about/`.

## Working locally

- `npm run dev` serves the site at `http://127.0.0.1:5173`.
- `npm run generate` rebuilds the HTML and sitemap.
- `npm run check` validates links, metadata, research entries, and project routes.
- `npm run build` regenerates the site and copies its public files into `dist/`.

The paper list is in `content/research.json`, with titles and years taken from [Google Scholar](https://scholar.google.com/citations?user=g1M2hWkAAAAJ&hl=en). Each entry links to the manuscript or publisher. Project details are in `content/projects.json`. After editing either file, regenerate before publishing.

GitHub Pages serves the checked-in HTML. The site has no runtime JavaScript or external font dependencies.
