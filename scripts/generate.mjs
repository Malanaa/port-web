import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const origin = 'https://syedimam.work'
const author = 'Syed Abdullah Imam'
const scholar = 'https://scholar.google.com/citations?user=g1M2hWkAAAAJ&hl=en'
const painting = 'https://paintbysyed.com/'
const github = 'https://github.com/Malanaa'
const linkedIn = 'https://www.linkedin.com/in/syedabdullahimam/'
const papers = JSON.parse(await readFile(join(root, 'content/research.json'), 'utf8'))
const projects = JSON.parse(await readFile(join(root, 'content/projects.json'), 'utf8'))
const sitemap = []
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const person = {
  '@type': 'Person', '@id': origin + '/#person', name: author, url: origin + '/',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of North Texas' },
  sameAs: [scholar, painting, github, linkedIn]
}
async function write(path, content) {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), content.trim().replace(/^[ \t]+$/gm, '') + '\n')
}

async function page(path, { title, description, body, entity, noindex = false }) {
  const isHome = path === 'index.html'
  const prefix = path === '404.html' ? '/' : '../'.repeat(path.split('/').length - 1)
  const canonical = origin + '/' + path.replace(/index\.html$/, '')
  if (!noindex) sitemap.push(canonical)
  const schema = { '@context': 'https://schema.org', '@graph': [person, ...(entity ? [entity] : [])] }
  await write(path, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="${author}">
  ${noindex ? '<meta name="robots" content="noindex, follow">' : ''}
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta name="twitter:card" content="summary">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'/%3E">
  <link rel="stylesheet" href="${prefix}assets/style.css">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
</head>
<body>
  ${isHome ? '' : `<header><a class="home-link" href="${prefix || './'}">← ${author}</a></header>`}
  <main id="main">${body}</main>
  <footer id="contact">
    <a href="mailto:syednorthtexas@gmail.com">Email</a>
    <a href="${github}" rel="me">GitHub</a>
    <a href="${prefix}info/resume_syed_imam.pdf">Résumé</a>
    ${isHome ? '<a id="work" href="about/">Projects &amp; experience</a>' : ''}
  </footer>
</body>
</html>`)
}

const years = [...new Set(papers.map(paper => paper.year))].sort((a, b) => b - a)
const research = years.map(year => `<div class="year-group">
  <h3>${year}</h3>
  <ul>${papers.filter(p => p.year === year).map(p => `<li><a href="${esc(p.url)}">${esc(p.title)}</a></li>`).join('\n    ')}</ul>
</div>`).join('\n')
await page('index.html', {
  title: author,
  description: 'Syed Abdullah Imam’s personal site, with his papers, paintings, and projects.',
  entity: { '@type': 'ProfilePage', url: origin + '/', mainEntity: { '@id': person['@id'] } },
  body: `<header id="home">
    <h1>${author}</h1>
    <p>I play poker and study math</p>
    <p><a href="${painting}" rel="me">I also paint</a>.</p>
    <p>I’m currently finishing my bachelor’s in math at UNT.</p>
  </header>
  <section id="research" aria-labelledby="research-title">
    <h2 id="research-title">Research</h2>
    ${research}
    <p class="scholar"><a href="${esc(scholar)}" rel="me">Google Scholar</a></p>
  </section>`
})

const experience = [
  ['May to Aug 2026', 'Software Engineering Intern', 'Ayoka Systems', 'Built production software in PHP and Laravel, and deployed services with Docker and Kubernetes.'],
  ['Sep 2025 to present', 'Senior Equity Research Analyst', 'UNT Student Investment Group', 'Built Python models and data pipelines to support research for a $1.5M portfolio, using Bloomberg and Excel data.'],
  ['Sep 2024 to present', 'VR/AR Research Intern', 'xREZ Art + Science Lab', 'Built Unity experiences in collaboration with NASA and integrated real time EEG signals into immersive interfaces.'],
  ['Aug to Dec 2024', 'Machine Learning Research Assistant', 'CRA REU, University of North Texas', 'Studied how the CLRNet lane detection model performs under Gaussian and motion blur.'],
  ['Sep 2023 to present', 'AI/ML Research Assistant', 'Biomedical Engineering, University of North Texas', 'Worked on navigation, localization, and assistive applications for Boston Dynamics Spot.']
]
await page('about/index.html', {
  title: 'Projects and experience | Syed Imam',
  description: 'Software projects and research experience of Syed Abdullah Imam at the University of North Texas and Ayoka Systems.',
  body: `<h1>Projects &amp; experience</h1>
    <section id="work"><h2>Projects</h2><ul class="project-list">${Object.entries(projects).map(([key, p]) =>
      `<li><a href="../projects/${key}/">${esc(p.title)}</a></li>`).join('')}</ul></section>
    <section id="experience"><h2>Experience</h2>${experience.map(([date, role, place, detail]) =>
      `<article><h3>${esc(role)}</h3><p class="detail">${esc(place)} · ${esc(date)}</p><p>${esc(detail)}</p></article>`).join('')}</section>`
})

for (const [key, project] of Object.entries(projects)) {
  const path = `projects/${key}/index.html`
  await page(path, {
    title: `${project.title} | Syed Imam`, description: project.intro,
    entity: { '@type': 'CreativeWork', name: project.title, creator: { '@id': person['@id'] }, url: origin + '/projects/' + key + '/', sameAs: project.url },
    body: `<h1>${esc(project.title)}</h1><p>${esc(project.intro)}</p>
      <section><h2>${esc(project.heading)}</h2><ul class="details">${project.details.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      <p><a href="${esc(project.url)}">${esc(project.link)}</a></p></section>
      <p class="back"><a href="../../about/#work">All projects</a></p>`
  })
}

await page('privacy/privacy.html', {
  title: 'Privacy policy | Syed Imam', description: 'Privacy policy for syedimam.work.',
  body: await readFile(join(root, 'content/privacy.html'), 'utf8')
})
await page('404.html', {
  title: 'Page not found | Syed Imam', description: 'Return to Syed Abdullah Imam’s homepage.', noindex: true,
  body: '<h1>Page not found</h1><p><a href="/">Return to the homepage</a></p>'
})
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map(location => `  <url><loc>${esc(location)}</loc></url>`).join('\n')}
</urlset>`)
console.log(`Generated the homepage with ${papers.length} research links, project pages, and sitemap.`)
