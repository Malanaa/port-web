(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const $$ = selector => [...document.querySelectorAll(selector)]
  const root = document.documentElement
  const storage = {
    get(key) { try { return localStorage.getItem(`syed:${key}`) } catch { return null } },
    set(key, value) { try { localStorage.setItem(`syed:${key}`, value); return true } catch { return false } }
  }
  let toastTimer
  const notify = text => {
    const toast = $('#toast')
    if (!toast) return
    toast.textContent = text
    toast.classList.add('visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3500)
  }
  // A small reader script replaces the simulation bundle on editorial pages.
  const applyTheme = () => {
    const dark = root.dataset.theme === 'dark'
    const button = $('#theme-toggle')
    button?.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`)
    if (button) button.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode'
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#191a18' : '#f4f0e8')
  }
  const theme = storage.get('theme')
  if (theme === 'dark' || theme === 'light') root.dataset.theme = theme
  const ink = storage.get('ink')
  if (['ember', 'cobalt', 'moss'].includes(ink)) root.dataset.ink = ink
  applyTheme()
  $('#theme-toggle')?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'
    storage.set('theme', root.dataset.theme)
    applyTheme()
  })
  function readSaved() {
    try {
      const result = JSON.parse(storage.get('saved') || '[]')
      return new Set(Array.isArray(result) ? result.filter(value => typeof value === 'string').slice(0, 100) : [])
    } catch { return new Set() }
  }
  let saved = readSaved()
  function refreshSaved() {
    $$('[data-save-note]').forEach(button => {
      const selected = saved.has(button.dataset.saveNote)
      const title = button.dataset.noteTitle || button.getAttribute('aria-label').replace(/^(Save|Remove saved) /, '')
      button.dataset.noteTitle = title
      button.setAttribute('aria-pressed', String(selected))
      button.setAttribute('aria-label', `${selected ? 'Remove saved' : 'Save'} ${title}`)
      button.firstChild.textContent = selected ? '♥ ' : '♡ '
      button.querySelector('span').textContent = selected ? 'Saved' : 'Save for later'
    })
    const savedFilter = $('[data-note-filter="saved"]')
    if (savedFilter) savedFilter.textContent = `Saved ♡ ${saved.size}`
  }
  $$('[data-save-note]').forEach(button => button.addEventListener('click', () => {
    const slug = button.dataset.saveNote
    if (saved.has(slug)) saved.delete(slug)
    else saved.add(slug)
    const persisted = storage.set('saved', JSON.stringify([...saved]))
    refreshSaved()
    if (grid) filterNotes()
    notify(saved.has(slug) ? (persisted ? 'Saved on this device.' : 'Saved for this visit.') : 'Removed from your saved notes.')
  }))
  const grid = $('#notebook-grid')
  const cards = grid ? [...grid.querySelectorAll('[data-essay]')] : []
  const search = $('#essay-search')
  const sort = $('#essay-sort')
  let topic = 'all'
  const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  function filterNotes(updateUrl = true) {
    const query = normalize(search.value)
    const words = query.split(/\s+/).filter(Boolean)
    let count = 0
    const ordered = [...cards]
    if (sort.value === 'newest') ordered.sort((a, b) => b.dataset.date.localeCompare(a.dataset.date))
    if (sort.value === 'shortest') ordered.sort((a, b) => Number(a.dataset.minutes) - Number(b.dataset.minutes))
    ordered.forEach(card => {
      const matches = words.every(word => normalize(card.dataset.essay).includes(word))
      const inTopic = topic === 'all' || card.dataset.topic === topic || (topic === 'saved' && saved.has(card.dataset.slug))
      card.hidden = !matches || !inTopic
      if (!card.hidden) count++
      grid.append(card)
    })
    grid.classList.toggle('filtered', query.length > 0 || topic !== 'all' || sort.value !== 'curated')
    $('#essay-count').textContent = `${count} ${count === 1 ? 'ESSAY' : 'ESSAYS'}`
    $('#essay-empty').hidden = count > 0
    $$('[data-note-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.noteFilter === topic)))
    if (updateUrl && location.protocol !== 'file:') {
      const address = new URL(location.href)
      if (query) address.searchParams.set('q', search.value.trim())
      else address.searchParams.delete('q')
      if (topic !== 'all') address.searchParams.set('topic', topic)
      else address.searchParams.delete('topic')
      if (sort.value !== 'curated') address.searchParams.set('sort', sort.value)
      else address.searchParams.delete('sort')
      history.replaceState(null, '', address)
    }
  }
  function restoreQuery() {
    const params = new URLSearchParams(location.search)
    search.value = params.get('q') || ''
    const candidate = params.get('topic') || 'all'
    topic = $$('[data-note-filter]').some(button => button.dataset.noteFilter === candidate) ? candidate : 'all'
    sort.value = ['newest', 'shortest'].includes(params.get('sort')) ? params.get('sort') : 'curated'
    filterNotes(false)
  }
  if (grid) {
    search.addEventListener('input', () => filterNotes())
    sort.addEventListener('change', () => filterNotes())
    $$('[data-note-filter]').forEach(button => button.addEventListener('click', () => { topic = button.dataset.noteFilter; filterNotes() }))
    $('#reset-notes').addEventListener('click', () => { search.value = ''; topic = 'all'; sort.value = 'curated'; filterNotes(); search.focus() })
    addEventListener('popstate', restoreQuery)
    restoreQuery()
  }
  const viewButton = $('#notebook-view')
  if (grid && viewButton) {
    const setView = compact => {
      grid.classList.toggle('index-view', compact)
      viewButton.setAttribute('aria-pressed', String(compact))
      viewButton.querySelector('span').textContent = compact ? 'Poster view' : 'Index view'
    }
    setView(storage.get('notebook-view') === 'index')
    viewButton.addEventListener('click', () => {
      const compact = !grid.classList.contains('index-view')
      setView(compact)
      storage.set('notebook-view', compact ? 'index' : 'poster')
    })
  }
  $('[data-wander]')?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const available = cards.filter(card => !card.hidden)
    if (!available.length) return
    const choice = available[Math.floor(Math.random() * available.length)]
    event.currentTarget.href = choice.querySelector('h2 a').href
  })
  refreshSaved()
  addEventListener('storage', event => {
    if (event.key === 'syed:saved') { saved = readSaved(); refreshSaved(); if (grid) filterNotes(false) }
  })
  const article = $('#essay')
  const readingPage = $('.reading-page')
  let readerSize = Number(storage.get('reader-size')) || 100
  readerSize = Math.max(100, Math.min(150, readerSize))
  const updateReaderSize = () => {
    article.style.setProperty('--reading-scale', readerSize / 100)
    $('#type-size').textContent = `${readerSize}%`
    $('#type-smaller').disabled = readerSize === 100
    $('#type-larger').disabled = readerSize === 150
  }
  if (article) {
    updateReaderSize()
    $('#type-smaller').addEventListener('click', () => { readerSize = Math.max(100, readerSize - 10); updateReaderSize(); storage.set('reader-size', readerSize) })
    $('#type-larger').addEventListener('click', () => { readerSize = Math.min(150, readerSize + 10); updateReaderSize(); storage.set('reader-size', readerSize) })
    const focusButton = $('#reading-focus')
    const setFocus = enabled => { root.classList.toggle('reading-focus', enabled); focusButton.setAttribute('aria-pressed', String(enabled)) }
    setFocus(storage.get('reader-focus') === 'true')
    focusButton.addEventListener('click', () => { const enabled = !root.classList.contains('reading-focus'); setFocus(enabled); storage.set('reader-focus', String(enabled)) })
    $('#share-essay').addEventListener('click', async () => {
      const link = $('link[rel="canonical"]').href
      try { await navigator.clipboard.writeText(link); notify('Essay link copied.') }
      catch { notify(`Copy this address: ${link}`) }
    })
    const resume = $('#resume-reading')
    const position = Number(storage.get(`reading:${readingPage.dataset.articleSlug}`))
    if (resume && position > .1 && position < .9) {
      resume.hidden = false
      resume.addEventListener('click', () => {
        const target = scrollY + article.getBoundingClientRect().top + article.offsetHeight * position
        scrollTo({ top: target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
        resume.hidden = true
      })
    }
  }
  let queued = false
  let lastStored = 0
  const sections = article ? [...article.querySelectorAll('.essay-section')] : []
  function updateProgress() {
    const documentDistance = root.scrollHeight - innerHeight
    let progress = documentDistance > 0 ? scrollY / documentDistance : 0
    if (article) {
      const rect = article.getBoundingClientRect()
      progress = Math.max(0, Math.min(1, (innerHeight * .25 - rect.top) / article.offsetHeight))
      const remaining = Math.max(0, Math.ceil(Number(readingPage.dataset.minutes) * (1 - progress)))
      $('#reading-estimate').textContent = remaining > 0 ? `${remaining} ${remaining === 1 ? 'MINUTE' : 'MINUTES'} TO WANDER` : 'A THOUGHT TO TAKE WITH YOU'
      const active = [...sections].reverse().find(section => section.getBoundingClientRect().top < innerHeight * .4)
      $$('.essay-toc a').forEach(link => {
        if (active && link.hash === `#${active.id}`) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
      if (performance.now() - lastStored > 1500 && progress > .08) {
        storage.set(`reading:${readingPage.dataset.articleSlug}`, String(progress))
        lastStored = performance.now()
      }
    }
    const bar = $('.reading-progress')
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, progress * 100))}%`
    queued = false
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(updateProgress) } }, { passive: true })
  addEventListener('resize', updateProgress)
  updateProgress()
})()
