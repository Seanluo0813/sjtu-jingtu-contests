(() => {
  'use strict';
  const titles = {
    top:'首页', explore:'赛事目录', learningMatch:'多课程匹配', calendar:'报名与赛程',
    analysis:'课程与赛事', gradeRoutes:'年级路线', savedContests:'我的收藏与对比',
    participation:'全国竞赛成绩发布', sjtuGuide:'交大参赛参考'
  };
  const owner = {contest:'explore', detail:'explore', courseRank:'analysis', courseMatrix:'analysis'};
  const positions = new Map();
  const returnLabels = {contestList:'返回赛事列表', learningMatch:'返回匹配结果', calendar:'返回赛程',
    analysis:'返回课程与赛事', courseMatrix:'返回关联图', gradeRoutes:'返回备赛路线', savedContests:'返回我的收藏', sjtuGuide:'返回交大参赛参考'};
  const sourceSections = Object.keys(returnLabels).map(id=>'#'+id).join(',');
  let detailOrigin;
  let activeHash, entry, findContest, onNavigate, activePage;
  function read(hash) {
    if (!hash || hash === '#') return {page:'top'};
    if (hash.startsWith('#contest/')) {
      try {
        const id = decodeURIComponent(hash.slice(9));
        return findContest(id) ? {page:'contest', id} : null;
      } catch { return null; }
    }
    const key = hash.slice(1);
    if (key === 'sources') return {page:'savedContests'};
    if (key === 'personalMatch') return {page:'learningMatch'};
    if (key === 'nationalResults') return {page:'sjtuGuide'};
    if (key === 'planning' || key === 'courseMatrix') return {page:'analysis'};
    return Object.hasOwn(titles,key) || ['courseRank','courseMatrix','detail'].includes(key) ? {page:key} : null;
  }
  function showPage(page) {
    document.body.dataset.activePage = page;
    for (const panel of document.querySelectorAll('main [data-feature-page]')) {
      const hide = !panel.dataset.featurePage.split(/\s+/).includes(page);
      if (panel.hidden !== hide) panel.hidden = hide;
    }
  }
  function markPage(route, page) {
    const header = document.querySelector('header');
    for (const link of header.querySelectorAll('a[href^="#"]')) {
      if (link.hash.slice(1) === page) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    const menu = header.querySelector('.nav-directory summary');
    if (menu) menu.classList.toggle('route-parent', page !== 'top' && !header.querySelector('nav > a[aria-current="page"]'));
    const contest = route.id && findContest(route.id);
    document.title = page === 'top' ? '竞途 · 上海交通大学计算机学院竞赛导航' : (contest?.name || titles[page]) + ' · 竞途';
  }
  function contestControls(section, id) {
    const value = CSS.escape(id);
    return section.querySelectorAll(`a[href="#contest/${value}"],button[data-select="${value}"]`);
  }
  function syncReturnLink() {
    const link = document.querySelector('[data-return-contest]');
    if (!link) return;
    const featureOrigin = detailOrigin && detailOrigin.section !== 'contestList';
    link.textContent = returnLabels[detailOrigin?.section] || returnLabels.contestList;
    link.setAttribute('href',featureOrigin ? detailOrigin.hash || '#'+detailOrigin.section : '#explore');
    link.toggleAttribute('data-return-feature', Boolean(featureOrigin));
  }
  function focusCatalogCard(id, previousScroll) {
    const list = document.getElementById('contestList');
    const card = contestControls(list,id)[0];
    if (card) card.focus({preventScroll:true});
    else {
      list.tabIndex = -1;
      list.focus({preventScroll:true});
    }
    const panel = list.closest('.listpanel') || list;
    if (Number.isFinite(previousScroll) && getComputedStyle(panel).position === 'sticky') {
      window.scrollTo({top:previousScroll,behavior:'instant'});
      return;
    }
    const headerBottom = document.querySelector('header').getBoundingClientRect().bottom;
    window.scrollBy({top:panel.getBoundingClientRect().top-headerBottom-12,behavior:'instant'});
  }
  function returnToResult(origin) {
    const section = document.getElementById(origin.section);
    if (!section) return;
    const category = section.querySelector('#matchCategory');
    if (category && typeof origin.category === 'string' && category.value !== origin.category) {
      category.value = origin.category;
      category.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const controls = contestControls(section, origin.id);
    const control = controls[origin.index] || controls[0];
    if (!control) {
      focusRoute(read(location.hash));
      window.scrollTo({top:origin.scrollY,behavior:'instant'});
      return;
    }
    const group = control.closest('details');
    if (group) group.open = true;
    control.focus({preventScroll:true});
    const box = control.getBoundingClientRect();
    const headerBottom = document.querySelector('header').getBoundingClientRect().bottom;
    const top = Math.max(headerBottom + 4, Math.min(origin.top, window.innerHeight - box.height));
    window.scrollBy({top:box.top-top,behavior:'instant'});
  }
  function focusRoute(route) {
    const page = owner[route.page] || route.page;
    const section = page === 'top' ? document.querySelector('.home-bento, .hero') : document.getElementById(page);
    let target = section;
    if (route.page === 'contest' || route.page === 'detail') target = document.getElementById('detail');
    else if (page === 'analysis') target = section.querySelector('#courseViewSwitch [aria-pressed="true"]') || section;
    else target = section.querySelector('h1,h2') || section;
    if (!target.hasAttribute('tabindex') && !target.matches('button')) target.tabIndex = -1;
    target.focus({preventScroll:true});
    return target;
  }
  function scrollToRoute(route, behavior = 'instant') {
    const target = focusRoute(route);
    if (route.page === 'contest' || route.page === 'detail') target.scrollIntoView({block:'start',behavior});
    else window.scrollTo({top:0,behavior:'instant'});
  }
  function activate({restore=false, initial=false, repeat=false, source} = {}) {
    if (!repeat && !initial && location.hash === activeHash && history.state?.atlasEntry === entry) return;
    const nativeFragment = restore && !history.state?.atlasEntry;
    let route = read(location.hash);
    const missing = !route;
    if (missing) {
      history.replaceState(history.state,'','#explore');
      route = {page:'explore'};
    }
    if (entry) positions.set(entry,window.scrollY);
    entry = history.state?.atlasEntry || String(performance.timeOrigin + performance.now());
    if (!history.state?.atlasEntry) history.replaceState({...history.state,atlasEntry:entry},'');
    const previousOrigin = detailOrigin;
    const returningToCatalog = restore && previousOrigin?.entry === entry && previousOrigin.section === 'contestList';
    if (returningToCatalog) {
      const url = location.hash.startsWith('#contest/') ? '#explore' : location.href;
      history.replaceState({...history.state,atlasContest:previousOrigin.id},'',url);
      route = read(location.hash);
    }
    const page = owner[route.page] || route.page;
    const changedPage = page !== activePage;
    activePage = page;
    activeHash = location.hash;
    for (const d of document.querySelectorAll('.nav-directory, .bento-nav-directory')) d.open = false;
    const openDetails = source?.hasAttribute('data-catalog-detail');
    const catalogPick = route.page === 'contest' && !openDetails && source?.closest('#contestList');
    const keyboardPick = catalogPick && source === document.activeElement && source.matches(':focus-visible');
    showPage(page);
    const update = () => onNavigate(route, missing, initial, restore);
    if (catalogPick && source.closest('.catalog-cycle-viewport')) {
      window.JingtuContestList.select(source,update);
    } else update();
    // A render may mount additional panels, for example the two planning tools.
    showPage(page);
    markPage(route,page);
    if (changedPage) document.dispatchEvent(new CustomEvent('jingtu:pagechange',{bubbles:true,detail:{page}}));
    if (keyboardPick) {
      catalogPick.querySelector('.catalog-pinned [data-select]')?.focus({preventScroll:true});
    }
    detailOrigin = route.page === 'contest' && history.state?.atlasReturn;
    syncReturnLink();
    if (!catalogPick && !source?.closest('#courseViewSwitch')) {
      if (returningToCatalog) focusCatalogCard(previousOrigin.id,previousOrigin.scrollY);
      else if (restore && previousOrigin?.entry === entry) returnToResult(previousOrigin);
      else if (restore && positions.has(entry)) {
        focusRoute(route);
        window.scrollTo({top:positions.get(entry),behavior:'instant'});
      } else if (activeHash || !initial) {
        const smooth = openDetails && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (nativeFragment) {
          // A manually entered fragment can trigger browser scrolling after popstate.
          const targetEntry = entry;
          requestAnimationFrame(() => { if (entry === targetEntry) scrollToRoute(route); });
        } else scrollToRoute(route,smooth ? 'smooth' : 'instant');
      }
    }
  }
  function go(hash, source) {
    const same = location.hash === hash;
    const section = hash.startsWith('#contest/') && source?.closest(sourceSections);
    const openDetails = source?.hasAttribute('data-catalog-detail');
    if (same && !openDetails && section?.id === 'contestList' && source.closest('.catalog-pinned')) return;
    const step = {atlasEntry:String(performance.timeOrigin + performance.now())};
    if (section) {
      const id = decodeURIComponent(hash.slice(9));
      step.atlasReturn = {entry,hash:activeHash,section:section.id,id,index:[...contestControls(section,id)].indexOf(source),
        top:source.getBoundingClientRect().top,scrollY:window.scrollY};
      if (section.id === 'learningMatch') step.atlasReturn.category = section.querySelector('#matchCategory').value;
    }
    if (!same || openDetails || (section && window.matchMedia('(max-width:700px)').matches)) history.pushState(step,'',hash);
    activate({repeat:same,source});
  }
  function backFromContest(link) {
    if (location.hash.startsWith('#contest/') && detailOrigin) {
      history.back();
    } else {
      go('#explore');
      focusCatalogCard(link.dataset.returnContest);
    }
  }
  function start(lookup, navigate) {
    findContest = lookup;
    onNavigate = navigate;
    history.scrollRestoration = 'manual';
    window.addEventListener('popstate', () => activate({restore:true}));
    window.addEventListener('hashchange', () => activate({restore:true}));
    document.addEventListener('click',event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.button !== 0 || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (link.target && link.target !== '_self') return;
      event.preventDefault();
      if (link.hasAttribute('data-return-contest')) backFromContest(link);
      else go(link.hash,link);
    });
    activate({initial:true});
    // The browser resolves native fragment anchors again when initial layout settles.
    if (activeHash && document.fonts) {
      const startHash = activeHash;
      let interacted = false;
      const events = ['pointerdown','wheel','keydown','touchstart'];
      const interrupt = () => { interacted = true; };
      for (const type of events) window.addEventListener(type,interrupt,{passive:true});
      const loaded = document.readyState === 'complete' ? Promise.resolve()
        : new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
      Promise.all([document.fonts.ready,loaded]).then(() => requestAnimationFrame(() => {
        for (const type of events) window.removeEventListener(type,interrupt);
        if (!interacted && location.hash === startHash) scrollToRoute(read(startHash));
      }));
    }
  }
  window.JingtuRouter = {go,start,syncReturnLink,replaceAnchor(hash) {
    history.replaceState(history.state,'',hash);
    activeHash = hash;
    const route = read(hash);
    if (route) {
      detailOrigin = route.page === 'contest' && history.state?.atlasReturn;
      markPage(route,owner[route.page] || route.page);
      syncReturnLink();
    }
  }};
})();

