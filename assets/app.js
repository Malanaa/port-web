(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const preferences = {
    get(key) { try { return localStorage.getItem(`syed:${key}`); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(`syed:${key}`, value); } catch { /* Optional preferences remain in memory. */ } }
  };
  const savedTheme = preferences.get('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') root.dataset.theme = savedTheme;
  let motionPaused = reducedMotion.matches || preferences.get('motion') === 'paused';
  let chaos = false;
  let toastTimer;
  const notify = message => {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
  };
  const updateThemeButton = () => {
    const button = $('#theme-toggle');
    const dark = root.dataset.theme !== 'light';
    if (button) {
      button.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
      $('span', button).textContent = dark ? 'Light mode' : 'Dark mode';
    }
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#10110f' : '#f3f4ec');
  };
  const toggleTheme = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    preferences.set('theme', root.dataset.theme);
    updateThemeButton();
    scene?.refresh();
  };
  $('#theme-toggle')?.addEventListener('click', toggleTheme);
  updateThemeButton();
  const syncMotion = () => {
    root.classList.toggle('motion-paused', motionPaused);
    const pause = $('#pause-system');
    pause?.setAttribute('aria-pressed', String(motionPaused));
    pause?.setAttribute('aria-label', motionPaused ? 'Resume animations' : 'Pause animations');
    if (pause) pause.textContent = motionPaused ? '▷' : 'Ⅱ';
    const toggle = $('#motion-toggle');
    toggle?.setAttribute('aria-pressed', String(motionPaused));
    if (toggle) $('span', toggle).textContent = motionPaused ? 'Resume motion' : 'Pause motion';
    if ($('#simulation-status')) $('#simulation-status').textContent = motionPaused ? 'MOTION PAUSED' : 'LIVE EXPLORATION';
    scene?.refresh();
  };
  const toggleMotion = () => { motionPaused = !motionPaused; preferences.set('motion', motionPaused ? 'paused' : 'running'); syncMotion(); };
  $('#motion-toggle')?.addEventListener('click', toggleMotion);
  $('#pause-system')?.addEventListener('click', toggleMotion);
  reducedMotion.addEventListener('change', event => { motionPaused = event.matches; syncMotion(); });
  const toggleChaos = () => {
    chaos = !chaos;
    root.classList.toggle('chaos-active', chaos);
    $('#chaos-button')?.setAttribute('aria-pressed', String(chaos));
    scene?.refresh();
    notify(chaos ? 'Chaos engaged. Same equations. More energy.' : 'Back to a reasonable amount of chaos.');
  };
  $('#chaos-button')?.addEventListener('click', toggleChaos);
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  function updateClock() {
    const now = new Date();
    $$('[data-local-time]').forEach(el => {
      el.textContent = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
      el.dateTime = now.toISOString();
    });
  }
  updateClock();
  if ($('[data-local-time]')) setInterval(updateClock, 30000);
  const mobileButton = $('.mobile-menu-button');
  const mobileMenu = $('#mobile-menu');
  const closeMobile = () => {
    if (!mobileMenu) return;
    mobileMenu.hidden = true;
    mobileButton?.setAttribute('aria-expanded', 'false');
    mobileButton?.setAttribute('aria-label', 'Open navigation');
  };
  mobileButton?.addEventListener('click', () => {
    mobileMenu.hidden = !mobileMenu.hidden;
    mobileButton.setAttribute('aria-expanded', String(!mobileMenu.hidden));
    mobileButton.setAttribute('aria-label', mobileMenu.hidden ? 'Open navigation' : 'Close navigation');
  });
  $$('#mobile-menu a').forEach(link => link.addEventListener('click', closeMobile));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMobile(); });
  matchMedia('(min-width: 901px)').addEventListener('change', event => { if (event.matches) closeMobile(); });
  let scrollQueued = false;
  const onScroll = () => {
    const total = root.scrollHeight - innerHeight;
    const progress = $('.reading-progress');
    if (progress) progress.style.width = `${total > 0 ? Math.min(100, scrollY / total * 100) : 0}%`;
    const sections = $$('main > section[id]');
    const active = [...sections].reverse().find(section => section.getBoundingClientRect().top <= innerHeight * .4)?.id;
    $$('.site-header nav a').forEach(link => {
      const selected = link.hash === `#${active}`;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
    scrollQueued = false;
  };
  addEventListener('scroll', () => { if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  const revealElements = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); }
    }), { threshold: .06 });
    revealElements.forEach(el => revealObserver.observe(el));
    root.classList.add('js');
  }
  // The attractors are numerically integrated here, then projected from 3D to canvas.
  // There are no prerecorded frames, remote APIs, or animation dependencies.
  const systems = {
    lorenz: { title: 'The Lorenz attractor', equation: 'dx/dt = σ(y − x)', index: '001', start: [.1, 0, 0], dt: .006,
      step: (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z] },
    rossler: { title: 'The Rössler attractor', equation: 'dx/dt = −y − z', index: '002', start: [.1, 0, 0], dt: .025,
      step: (x, y, z) => [-y - z, x + .2 * y, .2 + z * (x - 5.7)] },
    thomas: { title: 'The Thomas attractor', equation: 'dx/dt = sin(y) − bx', index: '003', start: [.1, 0, 0], dt: .08,
      step: (x, y, z) => [Math.sin(y) - .208186 * x, Math.sin(z) - .208186 * y, Math.sin(x) - .208186 * z] }
  };
  function integrateAttractor(system, count = 3200) {
    let [x, y, z] = system.start;
    const points = new Float32Array(count * 3);
    const minimum = [Infinity, Infinity, Infinity];
    const maximum = [-Infinity, -Infinity, -Infinity];
    // RK4 retains the shape and stability of the continuous systems at modest step sizes.
    for (let i = 0; i < (count + 600) * 3; i++) {
      const dt = system.dt;
      const a = system.step(x, y, z);
      const b = system.step(x + a[0] * dt / 2, y + a[1] * dt / 2, z + a[2] * dt / 2);
      const c = system.step(x + b[0] * dt / 2, y + b[1] * dt / 2, z + b[2] * dt / 2);
      const d = system.step(x + c[0] * dt, y + c[1] * dt, z + c[2] * dt);
      x += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
      y += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
      z += dt / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2]);
      if (i < 1800 || i % 3 !== 0) continue;
      const pointIndex = (i - 1800) / 3;
      [x, y, z].forEach((value, axis) => {
        points[pointIndex * 3 + axis] = value;
        minimum[axis] = Math.min(minimum[axis], value);
        maximum[axis] = Math.max(maximum[axis], value);
      });
    }
    const scale = 2 / Math.max(...maximum.map((value, axis) => value - minimum[axis]));
    const center = maximum.map((value, axis) => (value + minimum[axis]) / 2);
    const raw = points.slice();
    for (let i = 0; i < points.length; i++) points[i] = (points[i] - center[i % 3]) * scale;
    return { points, raw };
  }
  let scene = null;
  function createScene() {
    const canvas = $('#attractor');
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) { $('#simulation-status').textContent = 'CANVAS UNAVAILABLE'; return null; }
    let data = integrateAttractor(systems.lorenz);
    let width = 0, height = 0, frame = 0, angle = -.45, tilt = -.3, time = 0;
    let visible = true, last = 0, pointer = null, dirty = true;
    let colors;
    const refreshColors = () => {
      const styles = getComputedStyle(root);
      colors = { accent: styles.getPropertyValue('--accent').trim(), line: styles.getPropertyValue('--line').trim(), muted: styles.getPropertyValue('--muted').trim() };
    };
    function resize() {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      const ratio = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      dirty = true;
      start();
    }
    function project(x, y, z, radius) {
      // Treat the ODE's vertical z axis as the screen's y axis.
      const rx = x * Math.cos(angle) - y * Math.sin(angle);
      const rz = x * Math.sin(angle) + y * Math.cos(angle);
      const ry = z * Math.cos(tilt) - rz * Math.sin(tilt);
      const depth = z * Math.sin(tilt) + rz * Math.cos(tilt);
      const perspective = 3.6 / (3.6 + depth * .6);
      return [width * .53 + rx * radius * perspective, height * .405 - ry * radius * perspective, depth];
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      const radius = Math.min(width * .41, height * .30);
      ctx.strokeStyle = colors.line; ctx.lineWidth = .6; ctx.globalAlpha = .6;
      // A restrained orbital grid makes spatial orientation visible during rotation.
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath(); ctx.ellipse(width * .53, height * .405, radius * ring / 2.4, radius * ring / 5.8, -.25, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.moveTo(width * .53, 70); ctx.lineTo(width * .53, height * .73); ctx.stroke();
      ctx.setLineDash([]);
      const points = data.points;
      ctx.fillStyle = colors.accent;
      // Depth buckets avoid thousands of canvas state changes per frame.
      const buckets = Array.from({ length: 6 }, () => []);
      for (let i = 0; i < points.length; i += 3) {
        const p = project(points[i], points[i + 1], points[i + 2], radius);
        const bucket = Math.max(0, Math.min(5, Math.floor((p[2] + 1.5) * 2)));
        buckets[bucket].push(p);
      }
      buckets.forEach((bucket, index) => {
        ctx.globalAlpha = .22 + index * .13;
        ctx.beginPath();
        bucket.forEach(p => { const size = chaos ? 1.35 : 1; ctx.rect(p[0], p[1], size, size); });
        ctx.fill();
      });
      // Highlight a travelling sample along the trajectory, without claiming live sensor data.
      const sample = Math.floor(time * (chaos ? 260 : 100)) % (points.length / 3);
      const head = project(points[sample * 3], points[sample * 3 + 1], points[sample * 3 + 2], radius);
      ctx.globalAlpha = .13; ctx.beginPath(); ctx.arc(head[0], head[1], 13, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(head[0], head[1], 3, 0, Math.PI * 2); ctx.fill();
      if (Math.floor(time * 4) !== Math.floor((time - 1 / 30) * 4) || dirty) {
        ['x', 'y', 'z'].forEach((axis, index) => {
          const value = data.raw[sample * 3 + index];
          $(`#coordinate-${axis}`).textContent = `${axis.toUpperCase()} ${value >= 0 ? '+' : ''}${value.toFixed(3)}`;
        });
      }
      dirty = false;
    }
    function tick(now) {
      frame = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const delta = last ? Math.min((now - last) / 1000, .05) : 0;
      if (!last || delta >= 1 / 32 || dirty) {
        if (!motionPaused && !pointer) { angle += delta * (chaos ? .5 : .095); time += delta; }
        draw(); last = now;
      }
      if (!motionPaused) frame = requestAnimationFrame(tick);
      else last = 0;
    }
    function start() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick); }
    canvas.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') return; // Keep touch scrolling natural; use the rotate button on phones.
      pointer = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!pointer) return;
      angle += (event.clientX - pointer.x) * .009;
      tilt = Math.max(-1.2, Math.min(1.2, tilt + (event.clientY - pointer.y) * .006));
      pointer = { x: event.clientX, y: event.clientY }; dirty = true; start();
    });
    const release = () => { pointer = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);
    $('#rotate-system').addEventListener('click', () => { angle += Math.PI / 4; dirty = true; start(); });
    $('#system-select').addEventListener('change', event => {
      const system = systems[event.target.value];
      data = integrateAttractor(system);
      $('#system-title').textContent = system.title;
      $('#system-equation').textContent = system.equation;
      $('#simulation-index').textContent = `SYS. ${system.index}`;
      canvas.setAttribute('aria-label', `Interactive three-dimensional ${system.title.replace('The ', '')}. Drag to rotate, or use the rotate button.`);
      angle = -.45; tilt = -.3; time = 0; dirty = true; start();
    });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else addEventListener('resize', resize);
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) { last = 0; start(); }
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden) start(); });
    refreshColors(); resize();
    return { refresh() { refreshColors(); dirty = true; start(); } };
  }
  scene = createScene();
  syncMotion();
  const digit = ['0111110','0000010','0000100','0001000','0010000','0010000','0010000'];
  const digitGrid = $('#digit-grid');
  if (digitGrid) digit.join('').split('').forEach(bit => { const cell = document.createElement('span'); cell.className = bit === '1' ? 'on' : ''; digitGrid.append(cell); });
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let count = 0;
    $$('.project-card').forEach(card => {
      card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
      if (!card.hidden) { count++; card.classList.add('in-view'); }
    });
    $('#project-count').textContent = `${count} EXPLORATIONS`;
  }));
  const projects = {
    dormpapi: { title: 'dormpapi', category: '01 / FULL-STACK ENGINEERING', intro: 'A college-exclusive marketplace that grew from a personal project into a platform serving 500+ users.', heading: 'From idea to infrastructure', details: ['Built the application with Flask, MongoDB, and RESTful APIs.', 'Used AWS S3, Azure, and Cloudflare to support the cloud infrastructure.', 'Set up CI/CD pipelines for automated deployment and reliability.'], tags: ['Flask', 'MongoDB', 'AWS S3', 'Azure', 'Cloudflare'], url: 'https://dormpapi.com/', link: 'Visit dormpapi ↗' },
    akira: { title: 'Akira', category: '02 / MACHINE LEARNING', intro: 'A handwritten-digit classifier built from first principles, using Python and NumPy instead of an external machine-learning framework.', heading: 'Inside the network', details: ['Implemented a multilayer neural network for MNIST digit classification.', 'Built custom layers and activation functions, with manual forward and backward propagation.', 'Used NumPy, pandas, and Matplotlib to work with data, computation, and visualization.'], tags: ['Python', 'NumPy', 'pandas', 'Matplotlib', 'MNIST'], url: 'https://github.com/Malanaa/akira', link: 'Explore the source ↗' },
    spot: { title: 'Intelligence in motion', category: '03 / ROBOTICS RESEARCH', intro: 'Autonomous navigation and motion planning for Boston Dynamics Spot, with a focus on assistive applications for older adults.', heading: 'Perception to action', details: ['Working with LiDAR perception and SLAM localization for autonomous movement.', 'Exploring machine-learning models for activity recognition and fall detection.', 'Building Python automation with the Boston Dynamics SDK and PyAutoGUI for scripted movement and rapid prototyping.', 'Contributed to “A Robotic Dog Payload for the Elderly,” presented at IMECE 2024.'], tags: ['Boston Dynamics Spot', 'Python', 'LiDAR', 'SLAM', 'Assistive robotics'], url: 'https://doi.org/10.1115/IMECE2024-138030', link: 'Read the publication ↗' },
    xr: { title: 'Beyond the screen', category: '04 / EXTENDED REALITY', intro: 'Cross-platform AR/VR research at xREZ Art + Science Lab, connecting real-time physiological signals with immersive interactions.', heading: 'The human becomes an input', details: ['Built Unity experiences in C# with NASA collaboration.', 'Integrated BrainFlow C# bindings to process real-time EEG biosignal streams.', 'Implemented signal-detection pipelines for adaptive AR/VR interaction.', 'Created responsive interfaces with MRTK and OpenXR.'], tags: ['Unity', 'C#', 'BrainFlow', 'EEG', 'MRTK', 'OpenXR'], url: 'https://www.linkedin.com/in/syedabdullahimam/', link: 'Research background ↗' },
    pysheetsql: { title: 'PySheetSQL', category: '05 / OPEN-SOURCE TOOLING', intro: 'A Python library that brings SQL-like operations to Google Sheets, making spreadsheet data accessible through a familiar query workflow.', heading: 'A small tool for a recurring problem', details: ['Built SQL-like operations on top of the Google Sheets API.', 'Published the library to PyPI with documentation and examples.', 'Focused on data retrieval and query execution for spreadsheet workflows.'], tags: ['Python', 'Google Sheets API', 'PyPI', 'Open source'], url: 'https://github.com/Malanaa/pysheetsql', link: 'Explore the source ↗' }
  };
  const projectDialog = $('#project-dialog');
  const commandDialog = $('#command-dialog');
  function openProject(key) {
    const project = projects[key];
    if (!project || !projectDialog) return;
    $('#project-dialog-title').textContent = project.title;
    $('#project-dialog-category').textContent = project.category;
    $('#project-dialog-intro').textContent = project.intro;
    const details = $('#project-dialog-details');
    details.replaceChildren();
    const heading = document.createElement('h3'); heading.textContent = project.heading;
    const list = document.createElement('ul');
    project.details.forEach(detail => { const li = document.createElement('li'); li.textContent = detail; list.append(li); });
    details.append(heading, list);
    const tags = $('#project-dialog-tags'); tags.replaceChildren();
    project.tags.forEach(tag => { const span = document.createElement('span'); span.textContent = tag; tags.append(span); });
    $('#project-dialog-link').href = project.url;
    $('#project-dialog-link').textContent = project.link;
    projectDialog.showModal();
    projectDialog.scrollTop = 0;
  }
  $$('[data-project]').forEach(button => button.addEventListener('click', () => openProject(button.dataset.project)));
  $$('dialog').forEach(dialog => {
    $('[data-close-dialog]', dialog)?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  async function copyEmail() {
    try { await navigator.clipboard.writeText('syednorthtexas@gmail.com'); notify('Email copied. Say hello.'); }
    catch { notify('Email: syednorthtexas@gmail.com'); }
  }
  $('.copy-email')?.addEventListener('click', copyEmail);
  const go = hash => { location.hash = hash; };
  const commands = [
    { name: 'Selected work', hint: 'SECTION 01', keywords: 'projects work engineering research', run: () => go('work') },
    { name: 'Experience', hint: 'SECTION 02', keywords: 'career experience ayoka research', run: () => go('experience') },
    { name: 'About Syed', hint: 'SECTION 03', keywords: 'about skills education', run: () => go('about') },
    { name: 'Get in touch', hint: 'SECTION 04', keywords: 'contact email', run: () => go('contact') },
    { name: 'Writing', hint: 'READ', keywords: 'writing articles essay blog', run: () => { location.href = 'articles/'; } },
    { name: 'Download résumé', hint: 'PDF ↗', keywords: 'resume résumé cv', run: () => { location.href = 'info/resume_syed_imam.pdf'; } },
    ...Object.entries(projects).map(([key, value]) => ({ name: value.title, hint: 'PROJECT', keywords: `${key} ${value.title} ${value.tags.join(' ')}`.toLowerCase(), run: () => openProject(key) })),
    { name: 'Toggle light / dark', hint: 'APPEARANCE', keywords: 'theme light dark color', run: toggleTheme },
    { name: 'Toggle motion', hint: 'ACCESSIBILITY', keywords: 'pause resume motion animation', run: toggleMotion },
    { name: 'Toggle chaos', hint: 'EXPERIMENT', keywords: 'chaos crazy', run: toggleChaos },
    { name: 'Copy email address', hint: 'CLIPBOARD', keywords: 'email copy contact', run: copyEmail },
    { name: 'Open terminal', hint: 'EXPLORE', keywords: 'terminal cli help', run: () => { $('#terminal-input')?.focus(); } }
  ];
  let commandIndex = 0;
  let filteredCommands = commands;
  function runCommand(index) {
    const selected = filteredCommands[index];
    if (!selected) return;
    commandDialog.close();
    selected.run();
  }
  function selectCommand(index) {
    commandIndex = index;
    $$('#command-results button').forEach((button, i) => {
      button.classList.toggle('selected', i === commandIndex);
      if (i === commandIndex) button.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  }
  function renderCommands() {
    const query = $('#command-search').value.trim().toLowerCase();
    filteredCommands = commands.filter(command => `${command.name} ${command.keywords}`.toLowerCase().includes(query));
    const results = $('#command-results'); results.replaceChildren(); commandIndex = 0;
    if (!filteredCommands.length) {
      const empty = document.createElement('p'); empty.textContent = 'No matches. Try “work”, “résumé”, or “chaos”.'; results.append(empty); return;
    }
    filteredCommands.forEach((command, index) => {
      const button = document.createElement('button');
      const name = document.createElement('span'); name.textContent = command.name;
      const hint = document.createElement('small'); hint.textContent = command.hint;
      button.append(name, hint); button.classList.toggle('selected', index === 0);
      button.addEventListener('click', () => runCommand(index));
      button.addEventListener('focus', () => selectCommand(index));
      results.append(button);
    });
  }
  function openCommands() {
    if (!commandDialog) return;
    if (projectDialog?.open) projectDialog.close();
    closeMobile();
    $('#command-search').value = '';
    renderCommands();
    commandDialog.showModal();
    $('#command-search').focus();
  }
  $$('[data-command-open]').forEach(button => button.addEventListener('click', openCommands));
  $('#command-search')?.addEventListener('input', renderCommands);
  commandDialog?.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!filteredCommands.length) return;
      selectCommand((commandIndex + (event.key === 'ArrowDown' ? 1 : -1) + filteredCommands.length) % filteredCommands.length);
      $$('#command-results button')[commandIndex]?.focus({ preventScroll: true });
    }
    if (event.key === 'Enter' && event.target === $('#command-search')) { event.preventDefault(); runCommand(commandIndex); }
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && commandDialog) {
      event.preventDefault(); if (commandDialog.open) commandDialog.close(); else openCommands();
    }
  });
  const terminal = $('#terminal-output');
  const terminalInput = $('#terminal-input');
  const history = []; let historyIndex = 0;
  function terminalLine(text, className = '') {
    if (!terminal) return;
    const line = document.createElement('p'); line.textContent = text; line.className = className; terminal.append(line);
    while (terminal.children.length > 80) terminal.firstElementChild.remove();
    terminal.scrollTop = terminal.scrollHeight;
  }
  const terminalCommands = {
    help: () => terminalLine('about       Meet the human\nprojects    Explore the work\nexperience  The trajectory\nskills      Working toolkit\ncontact     Say hello\nresume      Open the PDF résumé\nwriting     Read an essay\nlorenz      Switch to the Lorenz system\nrossler     Switch to the Rössler system\nthomas      Switch to the Thomas system\nchaos       Turn the energy up (or down)\ntheme       Switch light / dark\nmotion      Pause / resume animation\nclear       Clear this terminal\n\nTip: ↑ / ↓ recalls commands. ⌘ / Ctrl K jumps anywhere.'),
    about: () => terminalLine('Syed Abdullah Imam.\nMathematics + Computer Science @ UNT. Class of 2027.\nI build software and explore the connections between\nintelligent systems, human experiences, and mathematics.'),
    projects: () => {
      terminalLine('Choose an exploration:');
      Object.entries(projects).forEach(([key, project]) => {
        const line = document.createElement('p'); const button = document.createElement('button'); button.textContent = `↗ ${project.title}`; button.className = 'accent'; button.addEventListener('click', () => openProject(key)); line.append(button); terminal.append(line);
      });
    },
    experience: () => { terminalLine('Ayoka · UNT Student Investment Group · xREZ · CRA REU · UNT Biomedical Engineering\nOpening the full trajectory…'); go('experience'); },
    skills: () => terminalLine('BUILD     Python, C/C++, TypeScript, JavaScript, C#, Java, SQL\nSHIP      Docker, Kubernetes, AWS, Azure, GCP, Cloudflare\nEXPLORE   TensorFlow, OpenCV, NumPy, Unity, BrainFlow, OpenXR'),
    contact: () => { terminalLine('syednorthtexas@gmail.com\nGitHub: github.com/Malanaa\nLinkedIn: linkedin.com/in/syedabdullahimam'); },
    resume: () => {
      const line = document.createElement('p'); const link = document.createElement('a'); link.href = 'info/resume_syed_imam.pdf'; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open the current résumé ↗'; line.append(link); terminal.append(line);
    },
    writing: () => { location.href = 'articles/'; },
    chaos: () => { toggleChaos(); terminalLine(chaos ? 'Chaos mode enabled. Deterministic ≠ predictable.' : 'Chaos mode disabled. Curiosity remains enabled.'); },
    theme: () => { toggleTheme(); terminalLine(`Switched to ${root.dataset.theme} mode.`); },
    motion: () => { toggleMotion(); terminalLine(motionPaused ? 'Motion paused. Take your time.' : 'Motion resumed.'); },
    clear: () => terminal.replaceChildren(),
    whoami: () => terminalLine('A curious visitor. You’re in good company.'),
    sudo: () => terminalLine('Nice try. Curiosity already has root access.')
  };
  Object.keys(systems).forEach(key => {
    terminalCommands[key] = () => {
      const select = $('#system-select'); select.value = key; select.dispatchEvent(new Event('change'));
      terminalLine(`${systems[key].title} selected. Scroll up to explore it.`);
    };
  });
  $('#terminal-form')?.addEventListener('submit', event => {
    event.preventDefault(); const value = terminalInput.value.trim(); if (!value) return;
    terminalLine(`visitor ~ → ${value}`, 'muted');
    history.push(value); if (history.length > 50) history.shift(); historyIndex = history.length;
    terminalInput.value = '';
    const command = value.toLowerCase();
    if (Object.hasOwn(terminalCommands, command)) terminalCommands[command]();
    else terminalLine(`Unknown command: ${value}. Type “help” to see what’s possible.`);
    terminal.scrollTop = terminal.scrollHeight;
  });
  terminalInput?.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
    terminalInput.value = history[historyIndex] || '';
  });
  $('#essay-search')?.addEventListener('input', event => {
    const query = event.target.value.trim().toLowerCase();
    let count = 0;
    $$('[data-essay]').forEach(essay => { essay.hidden = !essay.dataset.essay.includes(query); if (!essay.hidden) count++; });
    $('#essay-count').textContent = `${count} ${count === 1 ? 'ESSAY' : 'ESSAYS'}`;
    $('#essay-empty').hidden = count > 0;
  });
})();
