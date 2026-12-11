const API_ORIGIN = (location.hostname === '127.0.0.1' || location.hostname === 'localhost')
  ? 'http://127.0.0.1:8000'
  : 'https://p01--alpha25-api--p7cz6nh2qszw.code.run';

const NAV_PRIMARY = [
  ['Home', '../index.html'],
  ['Classes', 'classes.html'],
  ['Audio', 'audio.html'],
  ['Worksheets', 'worksheet2.html'],
  ['GK', 'gk.html'],
  ['Spoken English', 'spoken-english.html'],
  ['Phonics', 'phonics.html'],
  ['Games', 'games.html'],
  ['Drawing', 'drawing.html'],
  ['eBooks', 'ebooks.html']
];

const NAV_ICONS = [
  ['About', 'about.html', 'about', 'About us'],
  ['Contact', 'contact.html', 'contact', 'Contact us']
];

const NAV_LINKS = [...NAV_PRIMARY, ...NAV_ICONS.map(([label, href]) => [label, href])];

function currentPage() {
  return location.pathname.split('/').pop() || 'index.html';
}

function homeHref(base = '') {
  return base === 'root' ? 'index.html' : '../index.html';
}

function logoMarkup(base = '') {
  return `
    <a class="site-logo" href="${homeHref(base)}" aria-label="Alpha Kids Learning Lab home">
      <span class="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="44" height="44">
          <defs>
            <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#00a896"/>
              <stop offset="55%" stop-color="#1f7aec"/>
              <stop offset="100%" stop-color="#ff6b4a"/>
            </linearGradient>
          </defs>
          <rect class="logo-plate" x="4" y="4" width="56" height="56" rx="16" fill="url(#logoGrad)"/>
          <circle class="logo-sun" cx="46" cy="18" r="8" fill="#ffb703"/>
          <path class="logo-book" d="M16 42 V20 c8-4 14-4 22 0 v22 c-8-4 -14-4 -22 0 z" fill="#fff" fill-opacity="0.95"/>
          <path d="M27 22 v18" stroke="#00a896" stroke-width="2.4" stroke-linecap="round"/>
          <text class="logo-25" x="32" y="50" text-anchor="middle" font-size="13" font-weight="800" fill="#043447" font-family="Nunito, Segoe UI, sans-serif">25</text>
        </svg>
      </span>
      <span class="logo-text">
        <strong>Alpha 25</strong>
        <small>Learning Lab</small>
      </span>
    </a>
  `;
}

function resolveHref(href, base = '') {
  if (base === 'root') {
    if (href === '../index.html') return 'index.html';
    if (!href.startsWith('http')) return 'pages/' + href;
  }
  return href;
}

function navIconSvg(kind) {
  if (kind === 'about') {
    return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 10.5v5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4.5 6.5h15v11h-15z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 7l7 5.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function navLink(label, href, base = '', extraClass = '') {
  const url = resolveHref(href, base);
  const file = url.split('/').pop();
  const active = file === currentPage() ? ' active' : '';
  return `<a class="nav-link${active}${extraClass ? ` ${extraClass}` : ''}" href="${url}">${label}</a>`;
}

function iconNavLink(label, href, kind, title, base = '', extraClass = '') {
  const url = resolveHref(href, base);
  const file = url.split('/').pop();
  const active = file === currentPage() ? ' active' : '';
  return `<a class="nav-icon-link${active}${extraClass ? ` ${extraClass}` : ''}" href="${url}" title="${title}" aria-label="${title}">${navIconSvg(kind)}<span class="nav-icon-label">${label}</span></a>`;
}

function buildNav(base = '') {
  const primary = NAV_PRIMARY.map(([label, href]) => navLink(label, href, base)).join('');
  const icons = NAV_ICONS.map(([label, href, kind, title]) => iconNavLink(label, href, kind, title, base)).join('');
  const drawer = [
    ...NAV_PRIMARY.map(([label, href]) => navLink(label, href, base, 'nav-drawer-link')),
    ...NAV_ICONS.map(([label, href, kind, title]) => iconNavLink(label, href, kind, title, base, 'nav-drawer-link'))
  ].join('');

  return `
    <div class="nav-inner">
      ${logoMarkup(base)}
      <nav class="nav-links" aria-label="Main">
        ${primary}
        <div class="nav-icons" aria-label="About and contact">${icons}</div>
      </nav>
      <button type="button" class="nav-toggle" aria-label="Open menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="nav-drawer" hidden>
      <div class="nav-drawer-links">${drawer}</div>
    </div>
  `;
}

function syncNavOffset() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const height = `${nav.offsetHeight}px`;
  document.body.style.paddingTop = height;
  document.documentElement.style.setProperty('--nav-h', height);
}

function wireNavInteractions(nav) {
  if (nav._navAbort) nav._navAbort.abort();
  nav._navAbort = new AbortController();
  const { signal } = nav._navAbort;
  const toggle = nav.querySelector('.nav-toggle');
  const drawer = nav.querySelector('.nav-drawer');

  toggle?.addEventListener('click', () => {
    const open = drawer.hasAttribute('hidden');
    if (open) drawer.removeAttribute('hidden');
    else drawer.setAttribute('hidden', '');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('nav-open', open);
    syncNavOffset();
  }, { signal });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 980 && drawer && !drawer.hasAttribute('hidden')) {
      drawer.setAttribute('hidden', '');
      toggle?.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('nav-open');
    }
    syncNavOffset();
  }, { signal });
}

function ensurePlayfulBackground() {
  if (document.querySelector('.bg-fun')) return;
  const layer = document.createElement('div');
  layer.className = 'bg-fun';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <span class="bg-orb bg-orb-1"></span>
    <span class="bg-orb bg-orb-2"></span>
    <span class="bg-orb bg-orb-3"></span>
    <span class="bg-orb bg-orb-4"></span>
    <span class="bg-orb bg-orb-5"></span>
  `;
  document.body.prepend(layer);
}

function canUseCursorFun() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(pointer: coarse)').matches) return false;
  return true;
}

function ensureCursorFun() {
  if (!canUseCursorFun()) return;
  let layer = document.querySelector('.cursor-fun');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'cursor-fun';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `<span class="cursor-ring"></span><span class="cursor-dot"></span>`;
    document.body.appendChild(layer);
  }

  if (window.__cursorFunBound) return;
  window.__cursorFunBound = true;

  const colors = ['#0d9488', '#2563eb', '#ff6b4a', '#ffb703', '#ec4899', '#8b5cf6'];
  let lastTrail = 0;

  const getParts = () => {
    const root = document.querySelector('.cursor-fun');
    return {
      layer: root,
      ring: root?.querySelector('.cursor-ring'),
      dot: root?.querySelector('.cursor-dot'),
    };
  };

  const moveRing = (x, y) => {
    const { ring, dot } = getParts();
    if (!ring || !dot) return;
    ring.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  const spawnSpark = (x, y, options = {}) => {
    const { layer: root } = getParts();
    if (!root) return;
    const spark = document.createElement('span');
    const kind = options.kind || 'dot';
    const color = colors[Math.floor(Math.random() * colors.length)];
    const angle = options.angle ?? Math.random() * Math.PI * 2;
    const distance = options.distance ?? (18 + Math.random() * 42);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    spark.className = `cursor-spark${kind === 'star' ? ' is-star' : ''}${kind === 'heart' ? ' is-heart' : ''}`;
    spark.style.background = kind === 'heart' ? 'transparent' : color;
    spark.style.boxShadow = kind === 'heart' ? 'none' : `0 0 10px ${color}`;
    spark.style.setProperty('--sx', `${x}px`);
    spark.style.setProperty('--sy', `${y}px`);
    spark.style.setProperty('--dx', `${dx}px`);
    spark.style.setProperty('--dy', `${dy}px`);
    root.appendChild(spark);
    window.setTimeout(() => spark.remove(), 750);
  };

  const spawnTrail = (x, y) => {
    const now = performance.now();
    if (now - lastTrail < 28) return;
    lastTrail = now;
    spawnSpark(x, y, {
      kind: Math.random() > 0.82 ? 'star' : 'dot',
      angle: Math.random() * Math.PI * 2,
      distance: 8 + Math.random() * 16
    });
  };

  const burst = (x, y) => {
    for (let i = 0; i < 12; i += 1) {
      const kind = i % 5 === 0 ? 'heart' : (i % 3 === 0 ? 'star' : 'dot');
      spawnSpark(x, y, {
        kind,
        angle: (Math.PI * 2 * i) / 12 + Math.random() * 0.25,
        distance: 28 + Math.random() * 48
      });
    }
  };

  const skipTarget = (target) => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('canvas, input, textarea, select, [contenteditable="true"]'));
  };

  document.addEventListener('mousemove', (event) => {
    moveRing(event.clientX, event.clientY);
    if (!skipTarget(event.target)) spawnTrail(event.clientX, event.clientY);
  }, { passive: true });

  document.addEventListener('mousedown', (event) => {
    getParts().ring?.classList.add('is-press');
    if (!skipTarget(event.target)) burst(event.clientX, event.clientY);
  });

  document.addEventListener('mouseup', () => {
    getParts().ring?.classList.remove('is-press');
  });

  document.addEventListener('mouseleave', () => {
    moveRing(-100, -100);
  });
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isSmoothNavLink(anchor) {
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if (anchor.target && anchor.target !== '_self') return false;
  if (anchor.hasAttribute('download')) return false;
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
    return false;
  }
  let url;
  try {
    url = new URL(anchor.href, location.href);
  } catch {
    return false;
  }
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname && url.search === location.search) return false;
  return true;
}

function syncPageStyles(doc, pageUrl) {
  const nextHrefs = [...doc.querySelectorAll('link[rel="stylesheet"]')].map((link) => (
    new URL(link.getAttribute('href'), pageUrl).href
  ));
  const nextSet = new Set(nextHrefs);
  [...document.head.querySelectorAll('link[rel="stylesheet"]')].forEach((link) => {
    if (!nextSet.has(link.href)) link.remove();
  });
  nextHrefs.forEach((href) => {
    if ([...document.head.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === href)) return;
    const el = document.createElement('link');
    el.rel = 'stylesheet';
    el.href = href;
    document.head.appendChild(el);
  });
}

function bootPage() {
  document.body.classList.remove('nav-open', 'is-navigating');
  document.documentElement.classList.remove('soft-leaving', 'soft-entering');
  ensurePlayfulBackground();
  ensureCursorFun();
  ensureChatBot();
  const nav = ensureSiteNav();
  const isRoot = !location.pathname.includes('/pages/');
  nav.innerHTML = buildNav(isRoot ? 'root' : '');
  wireNavInteractions(nav);
  syncNavOffset();
  // Re-measure after fonts/layout settle so padding never collapses to 0.
  window.requestAnimationFrame(() => syncNavOffset());
}

function isPersistentNode(node) {
  if (!(node instanceof Element)) return false;
  // Keep the menu across soft navigations so it never remounts empty/hidden.
  return node.id === 'nav'
    || node.classList.contains('bg-fun')
    || node.classList.contains('cursor-fun')
    || node.classList.contains('page-veil')
    || node.classList.contains('kids-loader')
    || node.classList.contains('kids-chat');
}

function markSoftPageRoots() {
  [...document.body.children].forEach((child) => {
    if (isPersistentNode(child)) {
      child.classList.remove('soft-page-root');
      return;
    }
    child.classList.add('soft-page-root');
  });
}

function ensureSiteNav() {
  let nav = document.getElementById('nav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.id = 'nav';
  }
  // Always pin menu at the top of the document flow (fixed bar).
  if (document.body.firstChild !== nav) {
    document.body.insertBefore(nav, document.body.firstChild);
  }
  return nav;
}

function runSoftPageCleanup() {
  // Page scripts (e.g. ebook reader) register window listeners; soft nav must drop them
  // before the old DOM is removed or resize/keydown handlers crash on missing nodes.
  if (typeof window.__ebookReaderCleanup === 'function') {
    try { window.__ebookReaderCleanup(); } catch { /* ignore */ }
    window.__ebookReaderCleanup = null;
  }
  if (typeof window.__pageCleanup === 'function') {
    try { window.__pageCleanup(); } catch { /* ignore */ }
    window.__pageCleanup = null;
  }
  window.clearTimeout(window.__ebookResizeTimer);
}

function swapPageBody(doc) {
  runSoftPageCleanup();

  const keep = [...document.body.children].filter((child) => isPersistentNode(child));
  const nextNodes = [];
  const nextScripts = [];

  [...doc.body.childNodes].forEach((node) => {
    if (node.nodeName === 'SCRIPT') {
      const src = node.getAttribute?.('src') || '';
      if (src.includes('app.js')) return;
      nextScripts.push(node);
      return;
    }
    // Skip incoming nav — persistent site menu is kept from the current page.
    if (node.nodeType === 1 && node.id === 'nav') return;
    nextNodes.push(document.importNode(node, true));
  });

  [...document.body.children].forEach((child) => {
    if (!isPersistentNode(child)) child.remove();
  });

  nextNodes.forEach((node) => document.body.appendChild(node));
  keep.forEach((node) => document.body.appendChild(node));
  ensureSiteNav();

  nextScripts.forEach((oldScript) => {
    const script = document.createElement('script');
    [...(oldScript.attributes || [])].forEach((attr) => script.setAttribute(attr.name, attr.value));
    const src = oldScript.getAttribute?.('src') || '';
    if (!src) script.textContent = oldScript.textContent || '';
    document.body.appendChild(script);
  });

  markSoftPageRoots();
}

let softNavigating = false;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function softNavigate(url, { push = true } = {}) {
  if (softNavigating) return;
  softNavigating = true;
  document.body.classList.add('is-navigating');
  markSoftPageRoots();
  // Drop any orphaned loader from the previous page (e.g. left mid-fetch).
  // Do not show a nav loader here — page scripts use loadJson / skeletons instead.
  // A second show+force-hide pair was leaving count stuck or flashing an empty shell.
  hideKidsLoader(true);

  const pageUrl = new URL(url, location.href).href;
  // View Transitions can hang in some embeds/browsers and leave the loader forever.
  const useViewTransition = false;

  try {
    const response = await fetch(pageUrl, { headers: { Accept: 'text/html' } });
    if (!response.ok) throw new Error('Could not open page');
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');

    const apply = () => {
      document.title = doc.title || document.title;
      syncPageStyles(doc, pageUrl);
      document.body.className = doc.body.className || '';
      swapPageBody(doc);
      if (push) history.pushState({ soft: true }, '', pageUrl);
      bootPage();
      markSoftPageRoots();
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    if (useViewTransition && typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(apply);
      await Promise.race([
        transition.finished.catch(() => { }),
        wait(1200),
      ]);
    } else if (prefersReducedMotion()) {
      apply();
    } else {
      document.documentElement.classList.add('soft-leaving');
      await wait(160);
      apply();
      document.documentElement.classList.remove('soft-leaving');
      document.documentElement.classList.add('soft-entering');
      await wait(280);
      document.documentElement.classList.remove('soft-entering');
    }
  } catch {
    location.href = pageUrl;
  } finally {
    softNavigating = false;
    document.body.classList.remove('is-navigating', 'nav-open');
    document.documentElement.classList.remove('soft-leaving', 'soft-entering');
  }
}

function wireSmoothPageTransitions() {
  if (window.__smoothNavBound) return;
  window.__smoothNavBound = true;

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href]');
    if (!isSmoothNavLink(anchor)) return;
    event.preventDefault();
    softNavigate(anchor.href);
  });

  document.addEventListener('pointerdown', (event) => {
    const anchor = event.target.closest('a[href]');
    if (!isSmoothNavLink(anchor)) return;
    const href = anchor.href;
    if ([...document.head.querySelectorAll('link[rel="prefetch"]')].some((item) => item.href === href)) return;
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    link.as = 'document';
    document.head.appendChild(link);
  }, { passive: true });

  window.addEventListener('popstate', () => {
    softNavigate(location.href, { push: false });
  });

  if (!history.state || !history.state.soft) {
    history.replaceState({ soft: true }, '', location.href);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  bootPage();
  markSoftPageRoots();
  wireSmoothPageTransitions();
});

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

const LOADER_MESSAGES = [
  'Getting colorful lessons ready…',
  'Packing books and stars…',
  'Almost there, little explorer…',
  'Mixing learning magic…',
  'Opening fun activities…',
];

let kidsLoaderCount = 0;
let kidsLoaderTimer = null;
let kidsLoaderMsgTimer = null;

function ensureKidsLoader() {
  let loader = document.querySelector('.kids-loader');
  if (loader) return loader;
  loader = document.createElement('div');
  loader.className = 'kids-loader';
  loader.setAttribute('aria-live', 'polite');
  loader.setAttribute('aria-busy', 'true');
  loader.innerHTML = `
    <div class="kids-loader-card">
      <div class="kids-loader-orbit" aria-hidden="true">
        <span class="kids-loader-bubble">⭐</span>
        <span class="kids-loader-bubble">📚</span>
        <span class="kids-loader-bubble">🎨</span>
        <span class="kids-loader-bubble">🎵</span>
        <div class="kids-loader-core">25</div>
      </div>
      <p class="kids-loader-title">Alpha 25</p>
      <p class="kids-loader-text">Loading…</p>
      <div class="kids-loader-dots" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>
  `;
  document.body.appendChild(loader);
  return loader;
}

function setKidsLoaderMessage(message) {
  const text = ensureKidsLoader().querySelector('.kids-loader-text');
  if (text) text.textContent = message || LOADER_MESSAGES[0];
}

function showKidsLoader(message) {
  const loader = ensureKidsLoader();
  kidsLoaderCount += 1;
  loader.style.display = '';
  setKidsLoaderMessage(message || LOADER_MESSAGES[Math.floor(Math.random() * LOADER_MESSAGES.length)]);
  loader.classList.add('show');
  loader.setAttribute('aria-busy', 'true');

  if (kidsLoaderMsgTimer) window.clearInterval(kidsLoaderMsgTimer);
  kidsLoaderMsgTimer = window.setInterval(() => {
    setKidsLoaderMessage(LOADER_MESSAGES[Math.floor(Math.random() * LOADER_MESSAGES.length)]);
  }, 1600);
}

function hideKidsLoader(force = false) {
  kidsLoaderCount = force ? 0 : Math.max(0, kidsLoaderCount - 1);
  if (kidsLoaderCount > 0) return;
  const loader = document.querySelector('.kids-loader');
  if (!loader) return;
  loader.classList.remove('show');
  loader.setAttribute('aria-busy', 'false');
  if (kidsLoaderMsgTimer) {
    window.clearInterval(kidsLoaderMsgTimer);
    kidsLoaderMsgTimer = null;
  }
  if (kidsLoaderTimer) window.clearTimeout(kidsLoaderTimer);
  // Force fully off after the fade — opacity transitions can stick at 1 in some embeds.
  kidsLoaderTimer = window.setTimeout(() => {
    if (kidsLoaderCount === 0 && loader && !loader.classList.contains('show')) {
      loader.style.display = 'none';
      loader.style.opacity = '';
      loader.style.visibility = '';
    }
  }, 260);
}

const CONTENT_CACHE_MS = 10 * 60 * 1000;

function contentCacheKey(path) {
  return `alpha25-cache:${API_ORIGIN}:${path}`;
}

function readContentCache(path) {
  try {
    const raw = localStorage.getItem(contentCacheKey(path));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.at !== 'number' || Date.now() - parsed.at > CONTENT_CACHE_MS) {
      return null;
    }
    return parsed.data;
  } catch (error) {
    return null;
  }
}

function writeContentCache(path, data) {
  try {
    localStorage.setItem(contentCacheKey(path), JSON.stringify({ at: Date.now(), data }));
  } catch (error) {
    // Storage can be full or blocked. The page still works from the network.
  }
}

async function fetchContent(path) {
  const response = await fetch(`${API_ORIGIN}/api${path}`);
  if (!response.ok) throw new Error('Could not load content');
  const data = await response.json();
  writeContentCache(path, data);
  return data;
}

async function loadJson(path, options = {}) {
  const silent = Boolean(options.silent);
  const cached = readContentCache(path);
  if (cached !== null) {
    fetchContent(path).catch(() => {});
    return cached;
  }
  if (!silent) showKidsLoader();
  try {
    return await fetchContent(path);
  } finally {
    // Hide after the caller's .then/.await can paint. `finally` runs before
    // fulfillment handlers, so a sync hide flashes an empty page on first load.
    if (!silent) {
      requestAnimationFrame(() => hideKidsLoader());
    }
  }
}

function emptyMessage(text) {
  return `<div class="card empty">${esc(text)}</div>`;
}

function audioBlock(url) {
  if (!url) return '';
  return `<audio controls preload="none" src="${esc(url)}"></audio>`;
}

const SPEAK_GAP_KEY = 'alpha25_speak_gap_ms';
const SPEAK_ENGINE_KEY = 'alpha25_speak_engine';
let speakGapTimer = null;
let speakAudio = null;

function speakButton(text, lang, label, paced = false) {
  const payload = esc(JSON.stringify(String(text || '')));
  return `<button class="btn" type="button" onclick="speak(${payload}, '${lang}', { paced: ${paced ? 'true' : 'false'} })">${label}</button>`;
}

function getSpeakGapMs() {
  const n = Number(localStorage.getItem(SPEAK_GAP_KEY));
  if (Number.isFinite(n)) return Math.min(2000, Math.max(0, n));
  return 500;
}

function setSpeakGapMs(ms) {
  const value = Math.min(2000, Math.max(0, Number(ms) || 0));
  localStorage.setItem(SPEAK_GAP_KEY, String(value));
  return value;
}

function getSpeakEngine() {
  const value = localStorage.getItem(SPEAK_ENGINE_KEY);
  return value === 'browser' ? 'browser' : 'indian';
}

function setSpeakEngine(engine) {
  const value = engine === 'browser' ? 'browser' : 'indian';
  localStorage.setItem(SPEAK_ENGINE_KEY, value);
  return value;
}

function normalizeSpeakLang(lang) {
  const raw = String(lang || '').trim();
  const key = raw.toLowerCase();
  const map = {
    gujarati: 'gu-IN',
    gu: 'gu-IN',
    'gu-in': 'gu-IN',
    hindi: 'hi-IN',
    hi: 'hi-IN',
    'hi-in': 'hi-IN',
    english: 'en-IN',
    en: 'en-IN',
    'en-in': 'en-IN',
    'en-us': 'en-IN',
    'en-gb': 'en-IN',
  };
  return map[key] || raw || 'en-IN';
}

function ttsLocale(lang) {
  const want = normalizeSpeakLang(lang).toLowerCase();
  if (want.startsWith('gu')) return 'gu';
  if (want.startsWith('hi')) return 'hi';
  return 'en';
}

function scoreSpeakVoice(voice, lang) {
  const vLang = String(voice.lang || '').toLowerCase();
  const vName = String(voice.name || '').toLowerCase();
  const want = String(lang || '').toLowerCase();
  const wantBase = want.split('-')[0];
  let score = 0;

  if (vLang === want) score += 120;
  else if (vLang.startsWith(`${wantBase}-`)) score += 80;
  else if (vLang === wantBase) score += 55;

  if (wantBase === 'gu') {
    if (/gujarati|gujar|ગુજરાતી/.test(vName) || vLang.startsWith('gu')) score += 80;
    else if (vLang.startsWith('hi') || /hindi|india|indian|neerja|raveena/.test(vName)) score += 55;
    if (/en-us|en-gb|american|british|australian/.test(`${vLang} ${vName}`)) score -= 60;
  } else if (wantBase === 'hi') {
    if (/hindi|हिन्दी|हिंदी/.test(vName) || vLang.startsWith('hi')) score += 70;
    if (/en-us|en-gb|american|british/.test(`${vLang} ${vName}`)) score -= 50;
  } else if (wantBase === 'en') {
    if (vLang === 'en-in') score += 90;
    if (/india|indian|raveena|neerja|en-in/.test(`${vLang} ${vName}`)) score += 70;
    if (/en-us|american|en-gb|british|australian|en-au/.test(`${vLang} ${vName}`)) score -= 70;
    else if (vLang.startsWith('en-')) score += 8;
  }

  if (voice.localService) score += 4;
  return score;
}

function pickSpeakVoice(lang) {
  if (!window.speechSynthesis) return null;
  const want = normalizeSpeakLang(lang);
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  let best = null;
  let bestScore = -999;
  voices.forEach((voice) => {
    const score = scoreSpeakVoice(voice, want);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  });
  return best;
}

function splitSpeakChunks(text) {
  return String(text || '')
    .split(/[,،·|/;]+|\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function shouldPaceSpeak(text, options = {}) {
  if (options.paced === true) return true;
  if (options.paced === false) return false;
  const chunks = splitSpeakChunks(text);
  if (chunks.length < 3) return false;
  const shortCount = chunks.filter((chunk) => chunk.length <= 4).length;
  return shortCount >= Math.ceil(chunks.length * 0.6);
}

function makeUtterance(text, lang) {
  const wantLang = normalizeSpeakLang(lang);
  const u = new SpeechSynthesisUtterance(String(text || ''));
  // Kid-learning voice (Sheekhavun-style): slightly slow + brighter pitch
  u.rate = wantLang.startsWith('gu') || wantLang.startsWith('hi') ? 0.9 : 0.92;
  u.pitch = wantLang.startsWith('gu') || wantLang.startsWith('hi') ? 1.2 : 1.05;
  u.volume = 0.95;
  const voice = pickSpeakVoice(wantLang);
  if (voice) {
    u.voice = voice;
    if (wantLang.startsWith('en')) u.lang = 'en-IN';
    else if (wantLang.startsWith('gu') && String(voice.lang || '').toLowerCase().startsWith('gu')) u.lang = voice.lang;
    else if (wantLang.startsWith('gu')) u.lang = 'hi-IN';
    else u.lang = voice.lang || wantLang;
  } else {
    u.lang = wantLang.startsWith('gu') ? 'hi-IN' : wantLang;
  }
  return u;
}

function indianTtsUrl(text, lang) {
  const q = encodeURIComponent(String(text || '').slice(0, 160));
  const tl = encodeURIComponent(ttsLocale(lang));
  return `${API_ORIGIN}/api/tts?tl=${tl}&q=${q}`;
}

function stopSpeak() {
  if (speakGapTimer) {
    clearTimeout(speakGapTimer);
    speakGapTimer = null;
  }
  if (speakAudio) {
    speakAudio.onended = null;
    speakAudio.onerror = null;
    speakAudio.pause();
    speakAudio.src = '';
    speakAudio = null;
  }
  window.speechSynthesis?.cancel();
}

function speakBrowser(text, lang, options = {}) {
  if (!window.speechSynthesis) {
    alert('Speech not supported in this browser.');
    return;
  }

  const run = () => {
    window.speechSynthesis.cancel();
    const raw = String(text || '').trim();
    if (!raw) return;

    if (!shouldPaceSpeak(raw, options)) {
      window.speechSynthesis.speak(makeUtterance(raw, lang));
      return;
    }

    const chunks = splitSpeakChunks(raw);
    const gap = options.gapMs != null ? Number(options.gapMs) : getSpeakGapMs();
    let index = 0;
    const speakNext = () => {
      if (index >= chunks.length) return;
      const u = makeUtterance(chunks[index], lang);
      index += 1;
      u.onend = () => {
        if (index >= chunks.length) return;
        speakGapTimer = setTimeout(speakNext, Math.max(0, gap));
      };
      u.onerror = () => {
        if (index >= chunks.length) return;
        speakGapTimer = setTimeout(speakNext, Math.max(0, gap));
      };
      window.speechSynthesis.speak(u);
    };
    speakNext();
  };

  const voices = window.speechSynthesis.getVoices();
  if (!voices || !voices.length) {
    const onReady = () => {
      window.speechSynthesis.removeEventListener('voiceschanged', onReady);
      run();
    };
    window.speechSynthesis.addEventListener('voiceschanged', onReady);
    setTimeout(run, 300);
    return;
  }
  run();
}

function speakIndian(text, lang, options = {}) {
  const raw = String(text || '').trim();
  if (!raw) return;

  const paced = shouldPaceSpeak(raw, options);
  const chunks = paced ? splitSpeakChunks(raw) : [raw];
  const gap = options.gapMs != null ? Number(options.gapMs) : getSpeakGapMs();
  let index = 0;

  const playNext = () => {
    if (index >= chunks.length) return;
    const chunk = chunks[index];
    index += 1;
    const audio = new Audio(indianTtsUrl(chunk, lang));
    speakAudio = audio;
    audio.preload = 'auto';
    // Clearer kid pacing (closer to Sheekhavun letter clips)
    const rate = Number(options.rate);
    audio.playbackRate = Number.isFinite(rate) && rate > 0
      ? Math.min(1.2, Math.max(0.7, rate))
      : (paced ? 0.92 : 0.95);
    audio.onended = () => {
      if (index >= chunks.length) return;
      speakGapTimer = setTimeout(playNext, Math.max(0, gap));
    };
    audio.onerror = () => {
      // Fall back to browser voice for remaining text
      stopSpeak();
      const rest = chunks.slice(Math.max(0, index - 1)).join(' ');
      speakBrowser(rest, lang, { ...options, paced });
    };
    audio.play().catch(() => {
      stopSpeak();
      speakBrowser(raw, lang, options);
    });
  };

  playNext();
}

function speak(text, lang = 'gu-IN', options = {}) {
  stopSpeak();
  const engine = options.engine || getSpeakEngine();
  if (engine === 'browser') {
    speakBrowser(text, lang, options);
    return;
  }
  // Default: strong Indian online voice (Gujarati / Hindi / English)
  speakIndian(text, lang, options);
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    window.speechSynthesis.getVoices();
  });
}

function showAnswer(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('show');
}

function ensureChatBot() {
  if (document.querySelector('.kids-chat')) {
    return;
  }
  if (document.querySelector('script[data-chat-bot]')) {
    return;
  }
  const script = document.createElement('script');
  script.src = (location.pathname.includes('/pages/') ? '../' : '') + 'chat-bot.js?v=3';
  script.dataset.chatBot = '1';
  script.onload = () => window.AlphaChatBot?.mount?.();
  document.body.appendChild(script);
}
