(() => {
  'use strict';
  const names = {
    top: '首页', explore: '赛事目录', contest: '赛事详情', calendar: '报名与赛程',
    analysis: '课程云图', courseRank: '课程柱图', learningMatch: '多课程匹配',
    courseMatrix: '课程关联矩阵', gradeRoutes: '年级路线', savedContests: '我的收藏',
    participation: '参赛与获奖案例', sources: '资料与导出'
  };
  let active, onView, contestById;
  const positions = new Map();
  let entry = '';
  const newEntry = () => String(performance.timeOrigin + performance.now());
  function read(hash) {
    if (!hash || hash === '#') return {page:'top'};
    if (hash.startsWith('#contest/')) {
      let id;
      try { id = decodeURIComponent(hash.slice(9)); } catch { return null; }
      return contestById(id) ? {page:'contest', id} : null;
    }
    const key = hash.slice(1);
    if (key === 'planning') return {page:'courseMatrix'};
    return Object.hasOwn(names,key) && key !== 'contest' ? {page:key} : null;
  }
  function activate(restore = false, initial = false) {
    if (active && location.hash === active.hash && history.state?.atlasEntry === entry) return;
    const missing = !read(location.hash);
    if (missing) history.replaceState(history.state, '', '#explore');
    const route = read(location.hash);
    if (active) positions.set(entry, window.scrollY);
    const current = history.state || {};
    entry = current.atlasEntry || newEntry();
    if (!current.atlasEntry) history.replaceState({...current, atlasEntry:entry}, '');
    active = {...route, hash:location.hash};
    const page = route.page;
    const group = page === 'courseRank' ? 'analysis' : page;
    document.body.dataset.page = page;
    for (const el of document.querySelectorAll('[data-route]')) {
      el.hidden = !el.dataset.route.split(' ').includes(group);
    }
    const planning = document.getElementById('planning');
    planning.hidden = !['courseMatrix', 'gradeRoutes', 'savedContests'].includes(page);
    for (const panel of planning.children) panel.hidden = panel.id !== page;
    const name = page === 'contest' ? contestById(route.id).name : names[page];
    document.title = page === 'top' ? '竞途 · 本科生竞赛导航' : name + ' · 竞途';
    document.getElementById('routeCurrent').textContent = page === 'contest' ? names.contest : name;
    document.getElementById('routeCatalog').hidden = page !== 'contest';
    document.getElementById('routeCourseLinks').hidden = !['analysis','courseRank','courseMatrix','learningMatch'].includes(page);
    for (const link of document.querySelectorAll('header a[href^="#"], #routeCourseLinks a')) {
      // The directory identifies the exact tool. The main nav also shows its parent section.
      const key = link.hash.slice(1);
      const exact = key === page || (link.closest('#routeCourseLinks') && key === 'analysis' && page === 'courseRank');
      if (exact) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
      link.classList.toggle('route-parent', link.matches('header nav > a') && (
        (key === 'explore' && page === 'contest') ||
        (key === 'analysis' && ['courseRank','courseMatrix','learningMatch'].includes(page))));
    }
    const back = document.getElementById('routeBack');
    const origin = read(current.atlasFrom || '#explore');
    back.hidden = page !== 'contest' || !origin;
    if (!back.hidden) {
      back.href = current.atlasFrom || '#explore';
      back.textContent = '← 返回' + (origin.page === 'contest' ? '上项赛事' : names[origin.page]);
    }
    document.querySelector('.nav-directory').open = false;
    onView(active, missing);
    const target = document.getElementById('mainView');
    const y = restore ? positions.get(entry) || 0 : 0;
    if (!initial) target.focus({preventScroll:true});
    window.scrollTo({top:y, behavior:'instant'});
  }
  function go(hash) {
    if (location.hash === hash && active) return;
    history.pushState({atlasEntry:newEntry(), atlasFrom:location.hash || '#top'}, '', hash);
    activate();
  }
  function start(findContest, callback) {
    contestById = findContest;
    onView = callback;
    history.scrollRestoration = 'manual';
    window.addEventListener('popstate', () => activate(true));
    window.addEventListener('hashchange', () => activate(true));
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.button !== 0 || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (link.target && link.target !== '_self') return;
      event.preventDefault();
      if (link.id === 'routeBack' && history.state?.atlasFrom) history.back();
      else go(link.hash);
    });
    activate(false, true);
  }
  window.JingtuRouter = {go, start, get page() { return active?.page; }};
})();
