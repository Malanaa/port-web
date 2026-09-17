import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const origin = 'https://syedimam.work'
const author = 'Syed Abdullah Imam'
const modified = '2026-09-17'
const essays = JSON.parse(await readFile(join(root, 'content/essays.json'), 'utf8'))
const projects = JSON.parse(await readFile(join(root, 'content/projects.json'), 'utf8'))
const original = await readFile(join(root, 'content/original-essay.html'), 'utf8')
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const plain = value => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c')
const url = path => origin + '/' + path.replace(/index\.html$/, '')
const route = essay => essay.path.replace(/index\.html$/, '')
const formattedDate = date => new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
const sectionId = index => `thought-${index + 1}`
const textOf = essay => essay.original ? plain(original) : essay.sections.flatMap(section => section.paragraphs).join(' ')
const wordCount = essay => textOf(essay).split(/\s+/).length
const minutes = essay => Math.max(1, Math.ceil(wordCount(essay) / 220))
const number = essay => String(essays.indexOf(essay) + 1).padStart(2, '0')
const titleArt = title => { const words = title.split(' '); return `${esc(words.slice(0, -2).join(' '))} <em>${esc(words.slice(-2).join(' '))}</em>` }
const topics = [...new Set(essays.map(essay => essay.topic))].sort((a, b) => essays.filter(e => e.topic === b).length - essays.filter(e => e.topic === a).length)
const collections = [
  { slug: 'music', title: 'Music', topics: ['Music'], line: 'The noise that stays.', description: 'Opinionated essays on Kanye West, Travis Scott, Burial, Jai Paul, billy woods, Dean Blunt, Autechre, and the art of listening closely.', intro: 'Records as rooms. Voices as weather. These are listening notes about the sounds that refuse to become background, from Kanye and Travis Scott to the stranger corners of electronic music and rap.' },
  { slug: 'mathematics', title: 'Mathematics', topics: ['Mathematics'], line: 'Proof, with feeling.', description: 'Essays on mathematical proof, AI reasoning, counterexamples, probability, and the difference between a correct answer and a useful understanding.', intro: 'A correct answer can close a problem without ending its questions. These essays follow the space between proof and understanding, including what AI can contribute and what we still need to ask.' },
  { slug: 'ai-and-art', title: 'AI and art', topics: ['AI','Art','Technology'], line: 'Tools. Taste. Doubt.', description: 'Essays on AI art, creative judgment, machine companionship, and the tools that change how we make things and think about ourselves.', intro: 'What should a tool make easier, and what should remain difficult? Notes on taste, authorship, attention, and the appeal of a machine that always seems ready with an answer.' },
  { slug: 'work-and-money', title: 'Work and money', topics: ['Labour','Finance','Economy'], line: 'Who gets the future?', description: 'Opinion essays on entry level hiring, productivity, bargaining power, financial models, market prices, and the purpose of economic growth.', intro: 'A faster process still needs a purpose. A larger total still needs a distribution. These essays ask what sits outside the spreadsheet and who gets to make the decisions inside it.' },
  { slug: 'being-human', title: 'Being human', topics: ['Belief','Life','Attention'], line: 'A little less certain.', description: 'Personal essays on belief, happiness, attention, and the parts of life that resist being optimized, beginning with Her Happy Thoughts.', intro: 'The notebook began with a choir, a conversation, and a doubt about the usefulness of always being right. These thoughts keep returning to the uneasy relationship between clarity and kindness.' }
]
const collectionFor = essay => collections.find(collection => collection.topics.includes(essay.topic))
const person = {
  '@type': 'Person', '@id': origin + '/#person', name: author, givenName: 'Syed Abdullah', familyName: 'Imam',
  alternateName: ['Syed Imam', 'Syed Abdullah'], url: origin + '/about/',
  description: 'Syed Abdullah Imam studies Mathematics and Computer Science at the University of North Texas and works across software, machine learning, robotics, and immersive research.',
  jobTitle: 'Software engineer and researcher',
  affiliation: { '@type': 'CollegeOrUniversity', name: 'University of North Texas', url: 'https://www.unt.edu/' },
  knowsAbout: ['Software engineering', 'Machine learning', 'Robotics', 'Mathematics', 'Extended reality', 'Quantitative research'],
  sameAs: ['https://www.linkedin.com/in/syedabdullahimam/', 'https://github.com/Malanaa']
}
const website = { '@type': 'WebSite', '@id': origin + '/#website', url: origin + '/', name: 'Syed’s corner', alternateName: 'Syed Imam', inLanguage: 'en', publisher: { '@id': person['@id'] } }
const breadcrumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: item.url })) })
const graph = objects => `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': objects })}</script>`
function head({ title, description, canonical, prefix, type = 'website', schemas = [], article, noindex = false }) {
  return `<!DOCTYPE html>
<html lang="en" data-theme="light"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f4f0e8"><title>${esc(title)}</title>
<meta name="description" content="${esc(description)}"><meta name="author" content="${author}">
<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-snippet:-1'}">
<link rel="canonical" href="${canonical}"><link rel="author" href="${prefix}about/">
<meta property="og:site_name" content="Syed’s corner"><meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type}"><meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}">
${article ? `<meta property="article:author" content="${origin}/about/"><meta property="article:published_time" content="${article.date}"><meta property="article:section" content="${article.topic}">` : ''}
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="The notebook" href="${prefix}feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&amp;family=DM+Mono:wght@400;500&amp;family=Space+Grotesk:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="${prefix}assets/style.css"><link rel="stylesheet" href="${prefix}assets/atelier.css"><link rel="stylesheet" href="${prefix}assets/notebook.css">
<script src="${prefix}assets/notebook.js" defer></script>
${graph([person, website, ...schemas])}
</head><body>`
}
function header(prefix) {
  return `<a class="skip-link" href="#main">Skip to content</a><div class="reading-progress" aria-hidden="true"></div>
<header class="site-header notebook-nav"><a class="wordmark" href="${prefix}" aria-label="${author}, home">si<span class="wordmark-dot">.</span><span class="wordmark-caption">SYED ABDULLAH IMAM<br>ENGINEERING & RESEARCH</span></a>
<nav aria-label="Main navigation"><a href="${prefix}#work">Work <span>01</span></a><a href="${prefix}about/">About <span>02</span></a><a href="${prefix}articles/">Writing <span>03</span></a></nav><a class="contact-nav" href="${prefix}#contact">Say hello <span>↗</span></a></header>`
}
function footer(prefix) {
  return `<footer class="site-footer shell"><div><a class="footer-author" href="${prefix}about/">${author}</a><p class="mono muted">A WORK IN PROGRESS. LIKE THE REST OF US.</p></div><div class="social-links"><a href="${prefix}articles/">The notebook ↗</a><a href="${prefix}feed.xml">RSS ↗</a></div><div class="footer-controls"><button id="theme-toggle" aria-label="Switch to dark theme">◐ <span>Dark mode</span></button><a href="#main" aria-label="Back to top">↑</a></div></footer><div id="toast" class="toast" role="status" aria-live="polite"></div></body></html>`
}
function card(essay, prefix, featured = false) {
  const target = prefix + route(essay)
  return `<article class="note-card ${featured ? 'note-featured' : ''}" data-essay="${esc((essay.title + ' ' + essay.deck + ' ' + essay.topic + ' ' + textOf(essay)).toLowerCase())}" data-topic="${essay.topic}" data-date="${essay.date}" data-title="${esc(essay.title)}" data-slug="${essay.slug}" data-minutes="${minutes(essay)}">
<div class="note-card-meta mono"><span>${essay.topic}</span><span>${minutes(essay)} MIN</span></div><span class="note-index" aria-hidden="true">${number(essay)}</span>
<h2><a href="${target}">${titleArt(essay.title)}</a></h2><p>${esc(essay.deck)}</p><div class="note-card-bottom"><a href="${target}" class="note-read mono" aria-label="Read ${esc(essay.title)}">${essay.original ? 'WHERE IT BEGAN' : 'READ THE ESSAY'} ↗</a><button class="save-note" data-save-note="${essay.slug}" aria-label="Save ${esc(essay.title)}" aria-pressed="false">♡ <span>Save</span></button></div></article>`
}
async function output(path, html) {
  await mkdir(dirname(join(root, path)), { recursive: true })
  await writeFile(join(root, path), html + '\n')
}
function sourceList(essay) {
  if (!essay.sources?.length) return ''
  return `<section class="essay-sources" aria-labelledby="sources-title"><h2 id="sources-title">${essay.topic === 'Music' ? 'On the turntable' : 'Reading and references'}</h2><ol>${essay.sources.map(source => `<li><a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.label)} ↗</a></li>`).join('')}</ol></section>`
}
const blog = { '@type': 'Blog', '@id': origin + '/articles/#blog', url: origin + '/articles/', name: 'The notebook', author: { '@id': person['@id'] }, inLanguage: 'en' }
for (const essay of essays) {
  const prefix = '../../'
  const canonical = url(essay.path)
  const collection = collectionFor(essay)
  const structuredArticle = { '@type': 'BlogPosting', '@id': canonical + '#article', url: canonical, headline: essay.title,
    description: essay.description, author: { '@type': 'Person', '@id': person['@id'], name: author, url: origin + '/about/' },
    publisher: { '@id': person['@id'] }, isPartOf: { '@id': blog['@id'] }, mainEntityOfPage: canonical,
    datePublished: essay.date, dateModified: essay.date, inLanguage: 'en', articleSection: essay.topic, genre: 'Opinion', wordCount: wordCount(essay),
    ...(essay.sources?.length ? { citation: essay.sources.map(source => source.url) } : {}), copyrightHolder: { '@id': person['@id'] } }
  const crumb = breadcrumbs([{ name: 'Home', url: origin + '/' }, { name: 'Writing', url: origin + '/articles/' }, { name: collection.title, url: origin + '/articles/topics/' + collection.slug + '/' }, { name: essay.title, url: canonical }])
  const toc = essay.original ? '<a href="#essay">The essay</a>' : essay.sections.map((section, index) => `<a href="#${sectionId(index)}">${String(index + 1).padStart(2, '0')} <span>${esc(section.title)}</span></a>`).join('')
  const body = essay.original ? original : essay.sections.map((section, index) => `<section id="${sectionId(index)}" class="essay-section"><span class="section-index mono" aria-hidden="true">${String(index + 1).padStart(2, '0')} /</span><h2>${esc(section.title)}</h2>${section.paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join('\n')}</section>`).join('\n')
  const related = essay.related.map(slug => essays.find(other => other.slug === slug))
  const html = head({ title: essay.title, description: essay.description, canonical, prefix, type: 'article', schemas: [blog, structuredArticle, crumb], article: essay }) + header(prefix) + `
<main id="main" class="reading-page" data-topic="${essay.topic}" data-article-slug="${essay.slug}" data-minutes="${minutes(essay)}">
<nav class="breadcrumbs shell mono" aria-label="Breadcrumb"><a href="${prefix}">Home</a><span>/</span><a href="../">Writing</a><span>/</span><a href="../topics/${collection.slug}/">${collection.title}</a></nav>
<header class="essay-heading shell"><div class="essay-issue mono"><span>NOTE ${number(essay)} / ${essay.topic.toUpperCase()}</span><span>${essay.original ? 'THE ORIGINAL ESSAY' : 'A POINT OF VIEW'}</span></div><h1>${titleArt(essay.title)}</h1><p class="essay-deck">${esc(essay.deck)}</p><div class="essay-byline"><a href="${prefix}about/" rel="author">${author}</a><span>·</span><time datetime="${essay.date}">${formattedDate(essay.date)}</time><span>·</span><span>${minutes(essay)} minute read</span></div><button id="resume-reading" class="resume-reading text-link" hidden>Pick up where you left off ↗</button></header>
<div class="essay-interlude shell"><span class="essay-edition mono">${essay.topic === 'Music' ? 'LISTEN CLOSELY' : 'LEAVE ROOM FOR DOUBT'}<br>${wordCount(essay)} WORDS / ONE THOUGHT</span><p>${esc(essay.quote)}</p><span class="interlude-star" aria-hidden="true">✳</span></div>
<div class="essay-layout shell"><aside class="essay-margin"><div class="essay-tools"><span class="eyebrow">IN THE MARGINS</span><nav class="essay-toc" aria-label="Table of contents">${toc}</nav><div class="reader-controls"><button id="reading-focus" aria-pressed="false">◎ <span>Focus mode</span></button><div class="type-controls" role="group" aria-label="Reading text size"><button id="type-smaller" aria-label="Smaller text">A−</button><span id="type-size" class="mono" aria-live="polite">100%</span><button id="type-larger" aria-label="Larger text">A+</button></div><button class="save-note" data-save-note="${essay.slug}" aria-label="Save ${esc(essay.title)}" aria-pressed="false">♡ <span>Save for later</span></button><button id="share-essay">↗ <span>Copy essay link</span></button></div><p class="reading-estimate mono" id="reading-estimate" aria-hidden="true">${minutes(essay)} MINUTES TO WANDER</p></div></aside>
<article id="essay" class="article-body essay-prose" aria-label="${esc(essay.title)}">${body}
<footer id="author" class="article-author">${sourceList(essay)}<p class="eyebrow">WORDS BY</p><h2><a href="${prefix}about/">${author}</a></h2><p>Syed studies Mathematics and Computer Science at the University of North Texas. He works across software, robotics, and immersive research, and writes about music, art, technology, and the questions that keep following him home.</p><a class="text-link" href="${prefix}about/">Meet the person behind the words ↗</a></footer></article>
<aside class="quote-margin" aria-label="A line from the essay"><span class="quote-mark" aria-hidden="true">“</span><blockquote>${esc(essay.quote)}</blockquote><span class="mono">SOMETHING TO KEEP</span></aside></div>
<section class="related-notes shell" aria-labelledby="related-title"><div class="related-heading"><p class="eyebrow">THE THREAD CONTINUES</p><h2 id="related-title">Follow the <em>feeling.</em></h2><a class="text-link" href="../">All the notes ↗</a></div><div class="related-grid">${related.map(entry => card(entry, prefix)).join('')}</div></section>
</main>` + footer(prefix)
  await output(essay.path, html)
}
const listSchema = (path, title, entries) => ({ '@type': 'CollectionPage', '@id': url(path) + '#page', url: url(path), name: title, isPartOf: { '@id': website['@id'] }, author: { '@id': person['@id'] }, mainEntity: { '@type': 'ItemList', itemListElement: entries.map((essay, index) => ({ '@type': 'ListItem', position: index + 1, url: url(essay.path), name: essay.title })) } })
const collectionLinks = prefix => `<nav class="reading-shelves" aria-label="Reading collections">${collections.map((collection, index) => `<a href="${prefix}articles/topics/${collection.slug}/"><span class="mono">0${index + 1}</span><span>${collection.title}</span><small class="mono">${String(essays.filter(e => collection.topics.includes(e.topic)).length).padStart(2, '0')} ↗</small></a>`).join('')}</nav>`
const indexSchema = listSchema('articles/', 'The notebook', essays)
await output('articles/index.html', head({ title: 'The notebook | Music, art, AI and unfinished thoughts', description: 'Opinionated essays by Syed Abdullah Imam on music, art, AI, mathematics, labour, finance, and the uneasy business of being human.', canonical: origin + '/articles/', prefix: '../', schemas: [blog, indexSchema, breadcrumbs([{ name: 'Home', url: origin + '/' }, { name: 'Writing', url: origin + '/articles/' }])] }) + header('../') + `
<main id="main"><section class="notebook-heading shell"><div class="notebook-kicker mono"><span>THE NOTEBOOK / SYED ABDULLAH IMAM</span><span>VOL. 01 / ${essays.length} OPEN QUESTIONS</span></div><h1>Noise, numbers<br>& <em>other feelings.</em><span class="notebook-asterisk" aria-hidden="true">✳</span></h1><div class="notebook-intro"><span class="handwritten" aria-hidden="true">a mind, left open ↘</span><p>Some things sound better than they explain.<br>Some things refuse to add up. I write about both.</p><a class="wander-link mono" data-wander href="../${route(essays[5])}">TAKE A CHANCE ↗</a></div>${collectionLinks('../')}</section>
<section class="notebook-collection shell" aria-label="Essay collection"><div class="notebook-toolbar"><div class="notebook-filters" role="group" aria-label="Filter essays"><button data-note-filter="all" aria-pressed="true">Everything <span>${essays.length}</span></button>${topics.map(topic => `<button data-note-filter="${topic}" aria-pressed="false">${topic}</button>`).join('')}<button data-note-filter="saved" aria-pressed="false">Saved ♡</button></div><div class="notebook-search"><label class="sr-only" for="essay-search">Search the essays</label><input id="essay-search" type="search" placeholder="A thought, an artist, an argument…" autocomplete="off"><label class="sr-only" for="essay-sort">Sort essays</label><select id="essay-sort"><option value="curated">Notebook order</option><option value="newest">Newest first</option><option value="shortest">Shortest first</option></select><button id="notebook-view" class="view-toggle mono" aria-pressed="false">☷ <span>Index view</span></button></div></div><div class="notebook-count mono"><span id="essay-count" aria-live="polite">${essays.length} ESSAYS</span><a href="../feed.xml">THE NOTEBOOK, DELIVERED VIA RSS ↗</a></div>
<div class="notebook-grid" id="notebook-grid">${essays.map((essay, index) => card(essay, '../', index === 0)).join('')}</div><div id="essay-empty" class="essay-empty" hidden><p>That thought isn’t here yet.</p><span>Try another word, choose Everything, or save an essay to keep it close.</span><button id="reset-notes" class="text-link">Start again ↗</button></div><p class="notebook-colophon">Strong opinions. Open windows.<br>A little room to change my mind.</p></section></main>` + footer('../'))
for (const collection of collections) {
  const entries = essays.filter(essay => collection.topics.includes(essay.topic))
  const path = `articles/topics/${collection.slug}/index.html`
  await output(path, head({ title: `${collection.title} | The notebook`, description: collection.description, canonical: url(path), prefix: '../../../', schemas: [blog, listSchema(path, collection.title, entries), breadcrumbs([{ name: 'Home', url: origin + '/' }, { name: 'Writing', url: origin + '/articles/' }, { name: collection.title, url: url(path) }])] }) + header('../../../') + `<main id="main" class="collection-page" data-topic="${entries[0].topic}"><section class="collection-heading shell"><a class="text-link" href="../../">← The whole notebook</a><p class="eyebrow">${collection.title.toUpperCase()} / ${entries.length} ESSAYS</p><h1>${titleArt(collection.line)}</h1><p>${collection.intro}</p></section><section class="shell collection-essays" aria-label="${collection.title} essays"><div class="notebook-grid">${entries.map(essay => card(essay, '../../../')).join('')}</div>${collectionLinks('../../../')}</section></main>` + footer('../../../'))
}
for (const [key, project] of Object.entries(projects)) {
  const path = `projects/${key}/index.html`
  const work = { '@type': 'CreativeWork', '@id': url(path) + '#work', name: project.title, description: project.intro, url: url(path), creator: { '@id': person['@id'] }, keywords: project.tags, sameAs: project.url }
  await output(path, head({ title: `${project.title} | Selected work`, description: project.intro, canonical: url(path), prefix: '../../', schemas: [work, breadcrumbs([{ name: 'Home', url: origin + '/' }, { name: project.title, url: url(path) }])] }) + header('../../') + `<main id="main" class="project-page shell"><a class="text-link" href="../../#work">← Selected work</a><p class="eyebrow">${project.category}</p><h1>${titleArt(project.title)}</h1><p class="project-page-intro">${esc(project.intro)}</p><div class="project-page-layout"><aside><p class="mono">THE WORKING MATERIALS</p><div class="tags">${project.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div><p class="project-credit">A project by <a rel="author" href="../../about/">${author}</a></p></aside><section><h2>${project.heading}</h2><ol>${project.details.map(detail => `<li>${esc(detail)}</li>`).join('')}</ol><a class="button button-primary" href="${project.url}" target="_blank" rel="noopener">${project.link}</a></section></div><nav class="project-next" aria-label="Other projects"><p class="eyebrow">KEEP EXPLORING</p>${Object.entries(projects).filter(([id]) => id !== key).map(([id, p]) => `<a href="../${id}/">${p.title} ↗</a>`).join('')}</nav></main>` + footer('../../'))
}
const profile = { '@type': 'ProfilePage', '@id': origin + '/about/#page', url: origin + '/about/', name: `About ${author}`, mainEntity: { '@id': person['@id'] }, isPartOf: { '@id': website['@id'] }, dateModified: modified }
await output('about/index.html', head({ title: `About Syed | Code, research and other interests`, description: 'Meet Syed Abdullah Imam, a UNT Mathematics and Computer Science student working in software engineering, machine learning, robotics, and AR and VR research.', canonical: origin + '/about/', prefix: '../', schemas: [profile, breadcrumbs([{ name: author, url: origin + '/' }, { name: 'About', url: origin + '/about/' }])] }) + header('../') + `
<main id="main" class="author-page shell"><p class="eyebrow">THE PERSON BEHIND THE WORK</p><h1>Syed Abdullah<br><em>Imam.</em></h1><p class="author-lead">Most people call me Syed.<br>I’m interested in the things that don’t fit neatly in one subject.</p><div class="author-layout"><section aria-labelledby="author-story"><h2 id="author-story">A little <em>context.</em></h2><p>I study Mathematics and Computer Science at the University of North Texas, where I expect to graduate in May 2027. My work moves between software engineering, machine learning, robotics, and immersive research.</p><p>At Ayoka Systems, I built production software with PHP and Laravel and worked with Docker and Kubernetes. At xREZ Art + Science Lab, I work with Unity, real time EEG streams, and adaptive AR and VR experiences.</p><p>My robotics research at UNT explores autonomous navigation for Boston Dynamics Spot using LiDAR and SLAM. I also build Python models and data pipelines for the UNT Student Investment Group, supporting research for a $1.5M portfolio.</p><p>Beyond the technical work, I write about music, art, mathematics, AI, work, and money. I like questions that make my first answer feel less comfortable.</p><div class="author-links"><a class="button button-primary" href="../#work">Explore the work ↗</a><a class="text-link" href="../info/resume_syed_imam.pdf">Read my résumé ↗</a></div></section><aside class="author-facts"><p class="eyebrow">CURRENT COORDINATES</p><dl><dt>Name</dt><dd>Syed Abdullah Imam</dd><dt>Based in</dt><dd>Denton, Texas</dd><dt>Studying</dt><dd>Honors BS in Mathematics and Computer Science</dd><dt>University</dt><dd>University of North Texas</dd><dt>Expected graduation</dt><dd>May 2027</dd><dt>Elsewhere</dt><dd><a rel="me noopener" target="_blank" href="https://www.linkedin.com/in/syedabdullahimam/">LinkedIn ↗</a><br><a rel="me noopener" target="_blank" href="https://github.com/Malanaa">GitHub ↗</a></dd></dl></aside></div><section class="author-writing"><p class="eyebrow">A DIFFERENT KIND OF WORK</p><h2>The questions<br><em>outside the code.</em></h2><ul>${essays.slice(0, 8).map(essay => `<li><a href="../${essay.path.replace(/index\.html$/, '')}">${esc(essay.title)} <span>↗</span></a></li>`).join('')}</ul><a class="text-link" href="../articles/">The whole notebook ↗</a></section></main>` + footer('../'))
// Keep metadata and entry points deterministic for publishing straight from the repository.
let home = await readFile(join(root, 'index.html'), 'utf8')
const homeTitle = 'Syed’s corner | Code, art and unfinished thoughts'
const homeDescription = 'Syed Abdullah Imam is a software engineer, researcher, and writer at UNT. Explore his work in machine learning, robotics, mathematics, and immersive technology.'
home = home.replace(/<title>[^<]*<\/title>/, `<title>${homeTitle}</title>`)
for (const [name, value] of [['description', homeDescription], ['author', author]]) home = home.replace(new RegExp(`<meta name="${name}" content="[^"]*">`), `<meta name="${name}" content="${value}">`)
home = home.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${homeTitle}">`).replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${homeDescription}">`)
home = home.replace(/<!-- SEARCH METADATA START -->[\s\S]*?<!-- SEARCH METADATA END -->\n?/g, '')
const homePage = { '@type': 'WebPage', '@id': origin + '/#page', url: origin + '/', name: homeTitle, description: homeDescription, mainEntity: { '@id': person['@id'] }, isPartOf: { '@id': website['@id'] }, inLanguage: 'en' }
const searchMeta = `<!-- SEARCH METADATA START -->\n<meta name="robots" content="index, follow, max-snippet:-1"><meta property="og:site_name" content="Syed’s corner"><meta property="og:locale" content="en_US"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${homeTitle}"><meta name="twitter:description" content="${homeDescription}"><link rel="author" href="about/"><link rel="alternate" type="application/rss+xml" title="The notebook" href="feed.xml">\n${graph([person, website, homePage])}\n<!-- SEARCH METADATA END -->\n`
home = home.replace('</head>', searchMeta + '</head>')
const featured = ['kanye-and-contradiction', 'ai-lemmas-and-understanding', 'growth-and-well-being'].map(slug => essays.find(essay => essay.slug === slug))
const teaser = `<section class="home-notebook shell" aria-labelledby="home-notes-title"><div class="home-notes-heading"><p class="eyebrow">SOUND / THOUGHT / FEELING</p><h2 id="home-notes-title">I have<br><em>a few opinions.</em></h2><a class="text-link" href="articles/">All ${essays.length} essays ↗</a></div><div class="home-notes-grid">${featured.map(essay => `<article data-topic="${essay.topic}"><span class="home-note-number" aria-hidden="true">${number(essay)}</span><p class="mono">${essay.topic.toUpperCase()} / ${minutes(essay)} MIN READ</p><h3><a href="${route(essay)}">${titleArt(essay.title)} ↗</a></h3><p class="home-note-deck">${esc(essay.deck)}</p></article>`).join('')}</div>${collectionLinks('')}</section>`
home = home.replace(/<!-- NOTEBOOK START -->[\s\S]*?<!-- NOTEBOOK END -->/, `<!-- NOTEBOOK START -->${teaser}<!-- NOTEBOOK END -->`)
await writeFile(join(root, 'index.html'), home)
const sitemapPages = [{ path: '', modified }, { path: 'about/', modified }, { path: 'articles/', modified }, ...collections.map(collection => ({ path: `articles/topics/${collection.slug}/`, modified })), ...Object.keys(projects).map(key => ({ path: `projects/${key}/`, modified })), ...essays.map(essay => ({ path: route(essay), modified: essay.date }))]
await output('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPages.map(page => `  <url><loc>${origin}/${page.path}</loc><lastmod>${page.modified}</lastmod></url>`).join('\n')}\n</urlset>`)
const sorted = [...essays].sort((a, b) => b.date.localeCompare(a.date))
await output('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>The notebook</title><link>${origin}/articles/</link><description>Opinionated essays on music, art, AI, mathematics, work, money, and being human.</description><language>en</language><atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml"/>${sorted.map(essay => `<item><title>${esc(essay.title)}</title><link>${url(essay.path)}</link><guid isPermaLink="true">${url(essay.path)}</guid><dc:creator>${author}</dc:creator><pubDate>${new Date(essay.date + 'T12:00:00Z').toUTCString()}</pubDate><category>${essay.topic}</category><description>${esc(essay.deck)}</description></item>`).join('')}</channel></rss>`)
await output('assets/notes-data.js', `window.PORTFOLIO_NOTES = ${json(essays.map(essay => ({ name: essay.title, url: route(essay), topic: essay.topic, minutes: minutes(essay) })))}\n`)
await output('assets/projects-data.js', `window.PORTFOLIO_PROJECTS = ${json(projects)}\n`)
await output('404.html', head({ title: 'A small detour | Syed’s corner', description: 'This page could not be found. Return to the portfolio or explore the notebook.', canonical: origin + '/404.html', prefix: '/', noindex: true }) + header('/') + '<main id="main" class="lost-page shell"><p class="eyebrow">404 / A SMALL DETOUR</p><h1>A thought<br><em>gone wandering.</em></h1><p>This page is not here. There are other things worth getting lost in.</p><a class="button button-primary" href="/">Back to Syed’s portfolio ↗</a><a class="text-link" href="/articles/">Find a new thought ↗</a></main>' + footer('/'))
console.log(`Generated ${essays.length} essays, ${collections.length} reading collections, ${Object.keys(projects).length} project pages, author profile, sitemap, RSS, and search data.`)
