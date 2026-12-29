(() => {
  const README_URL = './README.md';
  const THEME_STORAGE_KEY = 'sat-theme';
  const AVATAR_TONES = ['cobalt', 'slate', 'teal', 'indigo', 'sky'];
  const SKIP_SECTIONS = new Set(['table of contents']);

  const state = {
    categories: [],
    totalTools: 0,
    query: '',
    activeCategory: 'all',
    viewMode: 'grid',
  };

  const els = {
    heroSubtitle: document.getElementById('hero-subtitle'),
    statTools: document.getElementById('stat-tools'),
    statCategories: document.getElementById('stat-categories'),
    searchInput: document.getElementById('search-input'),
    categoryNav: document.getElementById('category-nav'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    resultsSummary: document.getElementById('results-summary'),
    directory: document.getElementById('directory'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    viewTableBtn: document.getElementById('view-table-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
  };

  function getSavedTheme() {
    try {
      const value = localStorage.getItem(THEME_STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function detectSystemTheme() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'light';
      }
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // Fallback to dark when host preference cannot be obtained
    }
    return 'dark';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    if (els.themeToggleBtn) {
      const next = theme === 'dark' ? 'light' : 'dark';
      const label = `Switch to ${next} theme`;
      els.themeToggleBtn.setAttribute('aria-label', label);
      els.themeToggleBtn.setAttribute('title', label);
    }
  }

  function initTheme() {
    const initial = getSavedTheme() || detectSystemTheme();
    applyTheme(initial);

    if (els.themeToggleBtn) {
      els.themeToggleBtn.addEventListener('click', () => {
        const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // Ignore storage restrictions
        }
        applyTheme(next);
      });
    }

    if (window.matchMedia) {
      const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const lightQuery = window.matchMedia('(prefers-color-scheme: light)');
      const handleSystemChange = () => {
        if (!getSavedTheme()) {
          applyTheme(detectSystemTheme());
        }
      };
      if (darkQuery.addEventListener) {
        darkQuery.addEventListener('change', handleSystemChange);
        lightQuery.addEventListener('change', handleSystemChange);
      }
    }
  }

  function slugify(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  function escapeHtml(value) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getHostLabel(urlString) {
    try {
      const url = new URL(urlString);
      const host = url.hostname.replace(/^www\./, '');
      if (host === 'github.com') {
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts.length >= 2) return `github.com/${parts[0]}/${parts[1]}`;
      }
      return host;
    } catch {
      return urlString;
    }
  }

  function isGitHubRepo(urlString) {
    try {
      return new URL(urlString).hostname.replace(/^www\./, '') === 'github.com';
    } catch {
      return false;
    }
  }

  function getInitials(name) {
    const cleaned = name.replace(/[()]/g, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function pickTone(seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 997;
    }
    return AVATAR_TONES[hash % AVATAR_TONES.length];
  }

  /**
   * Parses README.md into structured category objects without hardcoding tools.
   * Supports standard `## Category`, optional `*(Subtitle)*`, and 3-column Markdown tables.
   */
  function parseReadme(markdown) {
    const lines = markdown.split(/\r?\n/);
    const categories = [];
    let current = null;
    let introLines = [];
    let seenFirstSection = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (line.startsWith('## ')) {
        seenFirstSection = true;
        const title = line.slice(3).trim();
        if (SKIP_SECTIONS.has(title.toLowerCase())) {
          current = null;
          continue;
        }
        current = {
          id: slugify(title),
          title,
          subtitle: '',
          tools: [],
        };
        categories.push(current);
        continue;
      }

      if (!seenFirstSection) {
        if (
          line &&
          !line.startsWith('#') &&
          !line.startsWith('[![') &&
          !line.startsWith('>') &&
          !line.startsWith('---')
        ) {
          introLines.push(line);
        }
        continue;
      }

      if (!current) continue;

      if (!current.subtitle && current.tools.length === 0 && /^\*\((.+)\)\*$/.test(line)) {
        current.subtitle = line.slice(2, -2).trim();
        continue;
      }

      if (!line.startsWith('|')) continue;

      const cells = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim());

      if (cells.length < 3) continue;

      const [name, description, rawUrl] = cells;

      // Skip table header and separator rows
      if (
        !name ||
        /^name$/i.test(name) ||
        /^[-:\s]+$/.test(name) ||
        /^[-:\s]+$/.test(description)
      ) {
        continue;
      }

      const mdLinkMatch = rawUrl.match(/\((https?:\/\/[^\s)]+)\)/);
      const url = mdLinkMatch ? mdLinkMatch[1] : rawUrl;
      if (!/^https?:\/\//i.test(url)) continue;

      current.tools.push({
        name,
        description,
        url,
        host: getHostLabel(url),
        isRepo: isGitHubRepo(url),
        initials: getInitials(name),
        tone: pickTone(name),
        categoryId: current.id,
        categoryTitle: current.title,
      });
    }

    const nonEmptyCategories = categories.filter((cat) => cat.tools.length > 0);
    const totalTools = nonEmptyCategories.reduce((sum, cat) => sum + cat.tools.length, 0);

    return {
      intro: introLines[0] || '',
      categories: nonEmptyCategories,
      totalTools,
    };
  }

  function getFilteredCategories() {
    const q = state.query.trim().toLowerCase();

    return state.categories
      .filter((cat) => state.activeCategory === 'all' || cat.id === state.activeCategory)
      .map((cat) => {
        if (!q) return cat;
        const tools = cat.tools.filter((tool) => {
          return (
            tool.name.toLowerCase().includes(q) ||
            tool.description.toLowerCase().includes(q) ||
            tool.host.toLowerCase().includes(q) ||
            tool.categoryTitle.toLowerCase().includes(q)
          );
        });
        return { ...cat, tools };
      })
      .filter((cat) => cat.tools.length > 0);
  }

  function syncUrlState() {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set('q', state.query.trim());
    if (state.activeCategory !== 'all') params.set('category', state.activeCategory);
    if (state.viewMode !== 'grid') params.set('view', state.viewMode);
    const queryStr = params.toString();
    const nextUrl = queryStr ? `${window.location.pathname}?${queryStr}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }

  function renderSidebar() {
    const allActive = state.activeCategory === 'all';
    const parts = [
      `<button class="cat-btn${allActive ? ' is-active' : ''}" type="button" data-category="all" aria-current="${allActive ? 'true' : 'false'}">
        <span class="cat-label">All tools</span>
        <span class="cat-count">${state.totalTools}</span>
      </button>`,
    ];

    for (const cat of state.categories) {
      const isActive = state.activeCategory === cat.id;
      parts.push(
        `<button class="cat-btn${isActive ? ' is-active' : ''}" type="button" data-category="${escapeHtml(cat.id)}" aria-current="${isActive ? 'true' : 'false'}">
          <span class="cat-label">${escapeHtml(cat.title)}</span>
          <span class="cat-count">${cat.tools.length}</span>
        </button>`
      );
    }

    els.categoryNav.innerHTML = parts.join('');
    els.resetFiltersBtn.hidden = !(state.query.trim() || state.activeCategory !== 'all');
  }

  function renderCard(tool) {
    return `
      <a class="tool-card" href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer">
        <div class="tool-head">
          <span class="tool-avatar" data-tone="${tool.tone}" aria-hidden="true">${escapeHtml(tool.initials)}</span>
          <h3 class="tool-name">${escapeHtml(tool.name)}</h3>
          <svg class="tool-ext" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M7 17L17 7"></path>
            <path d="M8 7h9v9"></path>
          </svg>
        </div>
        <p class="tool-desc">${escapeHtml(tool.description)}</p>
        <div class="tool-footer">
          <span class="tool-host">${escapeHtml(tool.host)}</span>
          ${tool.isRepo ? '<span class="tool-source-badge">GitHub</span>' : ''}
        </div>
      </a>
    `;
  }

  function renderTable(tools) {
    const rows = tools
      .map(
        (tool) => `
        <tr>
          <td>
            <a class="table-name-link" href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tool.name)}</a>
          </td>
          <td>${escapeHtml(tool.description)}</td>
          <td>
            <a class="table-url-link" href="${escapeHtml(tool.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tool.host)}</a>
          </td>
        </tr>
      `
      )
      .join('');

    return `
      <div class="table-wrap">
        <table class="tool-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Description</th>
              <th scope="col">URL</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  function renderDirectory() {
    const filtered = getFilteredCategories();
    const visibleCount = filtered.reduce((sum, cat) => sum + cat.tools.length, 0);

    if (state.query.trim() || state.activeCategory !== 'all') {
      els.resultsSummary.innerHTML = `Showing <strong>${visibleCount}</strong> of ${state.totalTools} tools across <strong>${filtered.length}</strong> ${filtered.length === 1 ? 'category' : 'categories'}`;
    } else {
      els.resultsSummary.innerHTML = `Showing all <strong>${state.totalTools}</strong> tools across <strong>${state.categories.length}</strong> categories`;
    }

    if (filtered.length === 0) {
      els.directory.innerHTML = `
        <div class="state-box">
          <h3>No matching tools</h3>
          <p>Try a different keyword or clear the active category filter.</p>
          <button id="empty-reset-btn" class="primary-btn" type="button">Reset filters</button>
        </div>
      `;
      const btn = document.getElementById('empty-reset-btn');
      if (btn) btn.addEventListener('click', resetFilters);
      return;
    }

    const sectionsHtml = filtered
      .map((cat) => {
        const bodyHtml =
          state.viewMode === 'table'
            ? renderTable(cat.tools)
            : `<div class="tool-grid">${cat.tools.map(renderCard).join('')}</div>`;

        return `
          <section class="category-section" id="${escapeHtml(cat.id)}" aria-labelledby="heading-${escapeHtml(cat.id)}">
            <div class="section-header">
              <h2 class="section-title" id="heading-${escapeHtml(cat.id)}">${escapeHtml(cat.title)}</h2>
              <span class="section-count">${cat.tools.length} ${cat.tools.length === 1 ? 'item' : 'items'}</span>
            </div>
            ${cat.subtitle ? `<p class="section-subtitle">${escapeHtml(cat.subtitle)}</p>` : ''}
            ${bodyHtml}
          </section>
        `;
      })
      .join('');

    els.directory.innerHTML = sectionsHtml;
  }

  function updateViewButtons() {
    const isGrid = state.viewMode === 'grid';
    els.viewGridBtn.classList.toggle('is-active', isGrid);
    els.viewGridBtn.setAttribute('aria-pressed', String(isGrid));
    els.viewTableBtn.classList.toggle('is-active', !isGrid);
    els.viewTableBtn.setAttribute('aria-pressed', String(!isGrid));
  }

  function render() {
    renderSidebar();
    updateViewButtons();
    renderDirectory();
    syncUrlState();
  }

  function resetFilters() {
    state.query = '';
    state.activeCategory = 'all';
    els.searchInput.value = '';
    render();
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', (event) => {
      state.query = event.target.value;
      render();
    });

    els.categoryNav.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-category]');
      if (!btn) return;
      state.activeCategory = btn.dataset.category;
      render();
    });

    els.resetFiltersBtn.addEventListener('click', resetFilters);

    els.viewGridBtn.addEventListener('click', () => {
      state.viewMode = 'grid';
      render();
    });

    els.viewTableBtn.addEventListener('click', () => {
      state.viewMode = 'table';
      render();
    });

    document.addEventListener('keydown', (event) => {
      const tag = document.activeElement?.tagName;
      if (event.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault();
        els.searchInput.focus();
      } else if (event.key === 'Escape' && document.activeElement === els.searchInput) {
        if (els.searchInput.value) {
          state.query = '';
          els.searchInput.value = '';
          render();
        } else {
          els.searchInput.blur();
        }
      }
    });
  }

  function applyInitialUrlState() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    const category = params.get('category');
    const view = params.get('view');

    if (q) {
      state.query = q;
      els.searchInput.value = q;
    }
    if (category && state.categories.some((c) => c.id === category)) {
      state.activeCategory = category;
    }
    if (view === 'table' || view === 'grid') {
      state.viewMode = view;
    }
  }

  async function init() {
    initTheme();
    bindEvents();

    try {
      const response = await fetch(README_URL, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading README.md`);
      }
      const markdown = await response.text();
      const parsed = parseReadme(markdown);

      state.categories = parsed.categories;
      state.totalTools = parsed.totalTools;

      if (parsed.intro) {
        els.heroSubtitle.textContent = parsed.intro;
      }
      els.statTools.textContent = String(parsed.totalTools);
      els.statCategories.textContent = String(parsed.categories.length);

      applyInitialUrlState();
      render();
    } catch (error) {
      els.resultsSummary.textContent = 'Could not load README.md';
      els.directory.innerHTML = `
        <div class="state-box">
          <h3>Unable to load README.md</h3>
          <p>Serve this folder over HTTP (for example <code>python3 -m http.server</code> or GitHub Pages) so the browser can fetch <code>README.md</code> directly.</p>
          <p><small>${escapeHtml(String(error.message || error))}</small></p>
        </div>
      `;
    }
  }

  init();
})();
