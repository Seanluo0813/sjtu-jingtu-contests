// 竞途应用外壳：路由、导航、命令面板、对比托盘与提示。
(() => {
  'use strict';
  const {h, esc, ED, CAT_KEY} = JT;
  const {icon} = JTC;
  const V = window.JTV;
  const $ = s => document.querySelector(s);
  const main = $('#main');
  const PAGES = ED.pages;
  const pageLabel = id => PAGES.find(p => p.id === id)?.label || '';
  const BACK = {top:'返回首页', explore:'返回赛事目录', learningMatch:'返回匹配结果', calendar:'返回赛程', analysis:'返回课程与赛事',
    gradeRoutes:'返回备赛路线', savedContests:'返回我的收藏', participation:'返回竞赛成绩', sjtuGuide:'返回交大参赛参考', sources:'返回资料来源'};

  // ---------- 侧栏导航 ----------
  const groups = [...new Set(PAGES.map(p => p.group))];
  $('#nav').innerHTML = groups.map(g => `<div class="nav-group"><p>${h(g)}</p>${PAGES.filter(p => p.group === g).map(p =>
    `<a href="${p.id === 'top' ? '#' : '#' + p.id}" data-nav="${p.id}">${icon(p.id === 'top' ? 'home' : p.id, 18)}<span>${h(p.label)}</span>${p.id === 'savedContests' ? '<b class="nav-count" id="navSaved"></b>' : ''}</a>`).join('')}</div>`).join('');
  const syncSavedCount = () => { const n = JT.saved.size; const el = $('#navSaved'); el.textContent = n || ''; el.hidden = !n; };
  syncSavedCount();

  // ---------- 路由 ----------
  function parse(hash) {
    if (!hash || hash === '#' || hash === '#top') return {page:'top'};
    if (hash.startsWith('#contest/')) {
      try { const id = decodeURIComponent(hash.slice(9)); return JT.byId(id) ? {page:'contest', id} : null; } catch { return null; }
    }
    const k = hash.slice(1);
    const alias = {personalMatch:{page:'learningMatch'}, nationalResults:{page:'sjtuGuide'}, planning:{page:'analysis', view:'matrix'},
      courseRank:{page:'analysis', view:'bars'}, courseMatrix:{page:'analysis', view:'matrix'}, detail:{page:'explore'}};
    if (alias[k]) return alias[k];
    if (k === 'analysis') return {page:'analysis', view:'cloud'};
    return PAGES.some(p => p.id === k) ? {page:k} : null;
  }
  let current = null, ctl = {}, lastList = null, popped = false;
  const memo = new Map();
  addEventListener('popstate', () => { popped = true; });

  function render({keepScroll = false} = {}) {
    let route = parse(location.hash);
    if (!route) { history.replaceState(null, '', '#explore'); route = {page:'explore'}; toast('已打开赛事目录。'); }
    const prev = current;
    if (prev && !keepScroll) memo.set(prev.hash, scrollY);
    if (prev && prev.route.page !== 'contest') lastList = prev;
    ctl.destroy?.();
    const view = V[route.page];
    main.innerHTML = view.render(route) + footer();
    main.dataset.page = route.page;
    ctl = view.mount?.(main, route) || {};
    document.title = view.title(route);
    document.querySelectorAll('[data-nav]').forEach(a => {
      const on = a.dataset.nav === route.page || (route.page === 'contest' && a.dataset.nav === 'explore');
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    current = {route, hash: location.hash || '#'};
    document.body.classList.remove('nav-open');
    if (keepScroll) return;
    const restore = (popped || prev?.route.page === 'contest') && memo.has(current.hash) && route.page !== 'contest';
    popped = false;
    window.scrollTo({top: restore ? memo.get(current.hash) : 0, behavior: 'instant'});
    if (!restore) main.focus({preventScroll: true});
  }
  addEventListener('hashchange', () => render());

  function footer() {
    return `<footer class="site-foot"><div><b class="brandmark sm">竞</b><span>竞途 · 本科生竞赛导航</span></div>
      <p>${h(ED.disclaimer)}</p>
      <p>资料核对 ${h(JT.data.meta.accessed)} · <a href="#sources">资料来源</a> · <a href="https://github.com/Seanluo0813/sjtu-jingtu-contests" target="_blank" rel="noopener">GitHub 仓库</a></p></footer>`;
  }

  // ---------- 状态同步 ----------
  function syncButtons() {
    document.querySelectorAll('[data-save]').forEach(b => {
      const on = JT.saved.has(b.dataset.save);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      if (b.classList.contains('btn-save')) { b.title = on ? '取消收藏' : '收藏'; const s = b.querySelector('span'); if (s) s.textContent = on ? '已收藏' : '收藏'; }
    });
    document.querySelectorAll('.btn-compare[data-compare]').forEach(b => {
      const on = JT.compare.includes(b.dataset.compare);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      const s = b.querySelector('span'); if (s) s.textContent = on ? '已加入对比' : '加入对比';
      const svg = b.querySelector('svg'); if (svg) svg.outerHTML = icon(on ? 'check' : 'plus', 16);
    });
  }
  function syncTray() {
    const tray = $('#tray'), ids = JT.compare;
    tray.hidden = !ids.length;
    $('#trayCount').textContent = `${ids.length} / 3 项`;
    $('#trayNames').innerHTML = ids.map(id => `<button type="button" data-compare="${h(id)}" title="移除${esc(JT.byId(id).name)}">${esc(JT.byId(id).name)} <span aria-hidden="true">×</span></button>`).join('');
    document.body.classList.toggle('has-tray', ids.length > 0);
    const dlg = $('#compareDialog');
    if (dlg.open) { if (!ids.length) dlg.close(); else $('#compareBody').innerHTML = JTC.compareView(); }
  }
  JT.on('saved', () => { syncButtons(); syncSavedCount(); ctl.onSaved?.(); });
  JT.on('compare', () => { syncButtons(); syncTray(); ctl.onCompare?.(); });
  JT.on('toast', msg => toast(msg));

  let toastTimer;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }

  function openCompare() { const d = $('#compareDialog'); $('#compareBody').innerHTML = JTC.compareView(); d.showModal(); }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-save],[data-compare],[data-filter-category],[data-open-compare],[data-close-dialog],[data-palette],[data-menu],[data-theme-toggle]');
    if (!t) return;
    const d = t.dataset;
    if (d.save) { e.preventDefault(); JT.toggleSave(d.save); }
    else if (d.compare) { e.preventDefault(); JT.toggleCompare(d.compare); }
    else if (d.filterCategory !== undefined) { JT.clearFilters(); JT.filters.category = d.filterCategory; if (location.hash === '#explore') render({keepScroll:true}); else location.hash = '#explore'; }
    else if (t.hasAttribute('data-open-compare')) openCompare();
    else if (t.hasAttribute('data-close-dialog')) $('#compareDialog').close();
    else if (t.hasAttribute('data-palette')) openPalette();
    else if (t.hasAttribute('data-menu')) document.body.classList.toggle('nav-open');
    else if (t.hasAttribute('data-theme-toggle')) cycleTheme();
  });
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  $('#clearCompare').addEventListener('click', () => JT.clearCompare());
  $('#compareDialog').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  // ---------- 主题 ----------
  const themes = ['auto','light','dark'], themeNames = {auto:'跟随系统', light:'浅色', dark:'深色'};
  let theme = JT.store.get('jingtu.theme', 'auto');
  function applyTheme() {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = theme;
    document.querySelectorAll('[data-theme-toggle] span').forEach(s => s.textContent = '外观：' + themeNames[theme]);
  }
  function cycleTheme() { theme = themes[(themes.indexOf(theme) + 1) % 3]; JT.store.set('jingtu.theme', theme); applyTheme(); }
  applyTheme();

  // ---------- 命令面板 ----------
  const pal = $('#palette'), palInput = $('#palInput'), palList = $('#palList');
  let palItems = [], palIndex = 0;
  function openPalette() { palInput.value = ''; drawPalette(); pal.showModal(); palInput.focus(); }
  function drawPalette() {
    const q = palInput.value.trim().toLowerCase();
    const has = s => !q || s.toLowerCase().includes(q);
    const pages = PAGES.filter(p => has(p.label + p.sub + p.id)).map(p => ({type:'页面', label:p.label, sub:p.sub, go:() => { location.hash = p.id === 'top' ? '#' : '#' + p.id; }, ico:p.id === 'top' ? 'home' : p.id}));
    const contests = JT.all.filter(c => has([c.name, c.catalogName, c.category, ...c.courses, ...(c.tags || []), ...(c.searchKeywords || []).map(k => k.term)].join(' ')))
      .map(c => ({type:'赛事', label:c.name, sub:c.category + ' · ' + c.teamFormat, cat:CAT_KEY[c.category], go:() => { location.hash = '#contest/' + encodeURIComponent(c.id); }}));
    const courses = q ? JT.allCourses.filter(has).map(n => ({type:'课程', label:n, sub:`筛选关联 ${JT.all.filter(c => c.courses.includes(n)).length} 项赛事`, go:() => { JT.clearFilters(); JT.filters.course = n; if (location.hash === '#explore') render({keepScroll:true}); else location.hash = '#explore'; }, ico:'analysis'})) : [];
    palItems = [...contests.slice(0, q ? 25 : 6), ...courses.slice(0, 8), ...pages];
    palIndex = 0;
    let lastType = '';
    palList.innerHTML = palItems.length ? palItems.map((it, i) => {
      const head = it.type !== lastType ? `<li class="pal-group" role="presentation">${it.type}</li>` : '';
      lastType = it.type;
      return `${head}<li role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === 0}">${it.cat ? `<i class="dot-cat cat-${it.cat}"></i>` : icon(it.ico || 'arrow', 16)}<span>${esc(it.label)}</span><small>${h(it.sub || '')}</small></li>`;
    }).join('') : '<li class="pal-empty">没有找到结果，换个关键词试试。</li>';
    palInput.setAttribute('aria-activedescendant', palItems.length ? 'pal-0' : '');
  }
  function movePal(d) {
    if (!palItems.length) return;
    palIndex = (palIndex + d + palItems.length) % palItems.length;
    palList.querySelectorAll('[role=option]').forEach(li => li.setAttribute('aria-selected', String(Number(li.dataset.i) === palIndex)));
    const el = $('#pal-' + palIndex); el?.scrollIntoView({block:'nearest'});
    palInput.setAttribute('aria-activedescendant', 'pal-' + palIndex);
  }
  function choose(i) { const it = palItems[i]; if (!it) return; pal.close(); it.go(); }
  palInput.addEventListener('input', drawPalette);
  palInput.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); movePal(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); movePal(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(palIndex); }
  });
  palList.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(Number(li.dataset.i)); });
  pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPalette(); }
    else if (e.key === '/' && !e.target.closest('input,textarea,select,[contenteditable]') && !document.querySelector('dialog[open]')) { e.preventDefault(); openPalette(); }
    else if (e.key === 'Escape' && document.body.classList.contains('nav-open')) document.body.classList.remove('nav-open');
  });
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll('.kbd-k').forEach(k => k.textContent = mac ? '⌘K' : 'Ctrl K');

  window.JTApp = {
    rerender: () => render({keepScroll: true}),
    backTarget: () => lastList ? {hash: lastList.hash, label: BACK[lastList.route.page] || '返回'} : {hash: '#explore', label: BACK.explore}
  };
  render();
  syncTray();
})();
