(() => {
  'use strict';
  const sections = ['top','explore','learningMatch','calendar','analysis',
    'gradeRoutes','savedContests','participation','sources'];
  const positions = new Map();
  const returnLabels = {contestList:'返回赛事列表', learningMatch:'返回匹配结果', calendar:'返回赛程',
    analysis:'返回课程与赛事', courseMatrix:'返回关联矩阵', gradeRoutes:'返回备赛路线', savedContests:'返回我的收藏'};
  const sourceSections = Object.keys(returnLabels).map(id=>'#'+id).join(',');
  let detailOrigin;
  let activeHash, entry, findContest, onNavigate, currentSection, scrollFrame = 0;
  function read(hash) {
    if (!hash || hash === '#') return {page:'top'};
    if (hash.startsWith('#contest/')) {
      try {
        const id = decodeURIComponent(hash.slice(9));
        return findContest(id) ? {page:'contest', id} : null;
      } catch { return null; }
    }
    const key = hash.slice(1);
    if (key === 'planning') return {page:'courseMatrix'};
    return sections.includes(key) || ['courseRank','courseMatrix','detail'].includes(key) ? {page:key} : null;
  }
  function markSection() {
    scrollFrame = 0;
    const header = document.querySelector('header');
    const top = header.getBoundingClientRect().bottom + 35;
    let key = 'top';
    for (const name of sections.slice(1)) {
      const element = document.getElementById(name);
      if (element && element.getBoundingClientRect().top <= top) key = name;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) key = 'sources';
    if (key === currentSection) return;
    currentSection = key;
    for (const link of header.querySelectorAll('a[href^="#"]')) {
      const target = link.hash.slice(1);
      if (target === key) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
      link.classList.toggle('route-parent', link.matches('header nav > a') && target === 'analysis' && key === 'learningMatch');
    }
  }
  function scheduleMark() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(markSection);
  }
  function contestControls(section, id) {
    const value = CSS.escape(id);
    return section.querySelectorAll(`a[href="#contest/${value}"],button[data-select="${value}"]`);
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
  function scrollToRoute(route, behavior = 'instant') {
    if (route.page === 'top') window.scrollTo({top:0,behavior:'instant'});
    else {
      const id = route.page === 'contest' ? 'detail' : ['courseRank','courseMatrix'].includes(route.page) ? 'analysis' : route.page;
      const section = document.getElementById(id);
      if (section) {
        const focusTarget = id === 'analysis'
          ? section.querySelector('#courseViewSwitch [aria-pressed="true"]') : section;
        if (focusTarget === section && !section.hasAttribute('tabindex')) section.tabIndex = -1;
        focusTarget?.focus({preventScroll:true});
        section.scrollIntoView({block:'start',behavior});
      }
    }
    scheduleMark();
  }
  function activate({restore=false, initial=false, repeat=false, source} = {}) {
    if (!repeat && !initial && location.hash === activeHash && history.state?.atlasEntry === entry) return;
    const nativeFragment = restore && !history.state?.atlasEntry;
    const missing = !read(location.hash);
    if (missing) history.replaceState(history.state,'','#explore');
    if (entry) positions.set(entry,window.scrollY);
    entry = history.state?.atlasEntry || String(performance.timeOrigin + performance.now());
    if (!history.state?.atlasEntry) history.replaceState({...history.state,atlasEntry:entry},'');
    const previousOrigin = detailOrigin;
    const returningToCatalog = restore && previousOrigin?.entry === entry && previousOrigin.section === 'contestList';
    if (returningToCatalog) {
      const url = location.hash.startsWith('#contest/') ? '#explore' : location.href;
      history.replaceState({...history.state,atlasContest:previousOrigin.id},'',url);
    }
    const route = read(location.hash);
    activeHash = location.hash;
    document.querySelector('.nav-directory').open = false;
    const openDetails = source?.hasAttribute('data-catalog-detail');
    const catalogPick = route.page === 'contest' && !openDetails && source?.closest('#contestList');
    const keyboardPick = catalogPick && source === document.activeElement && source.matches(':focus-visible');
    const update = () => onNavigate(route, missing, initial, restore);
    if (catalogPick && source.closest('.catalog-cycle-viewport')) {
      window.JingtuContestList.select(source,update);
    } else update();
    if (keyboardPick) {
      catalogPick.querySelector('.catalog-pinned [data-select]')?.focus({preventScroll:true});
    }
    detailOrigin = route.page === 'contest' && history.state?.atlasReturn;
    const back = document.querySelector('[data-return-contest]');
    if (back) back.textContent = returnLabels[detailOrigin?.section] || returnLabels.contestList;
    if (!catalogPick && !source?.closest('#courseViewSwitch')) {
      if (returningToCatalog) focusCatalogCard(previousOrigin.id,previousOrigin.scrollY);
      else if (restore && previousOrigin?.entry === entry && window.matchMedia('(max-width:700px)').matches) returnToResult(previousOrigin);
      else if (restore && positions.has(entry)) window.scrollTo({top:positions.get(entry),behavior:'instant'});
      else if (activeHash || !initial) {
        const smooth = openDetails && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (nativeFragment && ['analysis','courseRank','courseMatrix'].includes(route.page)) {
          // Let the browser finish scrolling to the raw fragment before focusing the view switch.
          const targetEntry = entry;
          requestAnimationFrame(() => { if (entry === targetEntry) scrollToRoute(route); });
        } else scrollToRoute(route,smooth ? 'smooth' : 'instant');
      }
    }
    scheduleMark();
  }
  function go(hash, source) {
    const same = location.hash === hash;
    const section = hash.startsWith('#contest/') && source?.closest(sourceSections);
    const openDetails = source?.hasAttribute('data-catalog-detail');
    if (same && !openDetails && section?.id === 'contestList' && source.closest('.catalog-pinned')) return;
    const step = {atlasEntry:String(performance.timeOrigin + performance.now())};
    if (section) {
      const id = decodeURIComponent(hash.slice(9));
      step.atlasReturn = {entry,section:section.id,id,index:[...contestControls(section,id)].indexOf(source),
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
    window.addEventListener('scroll',scheduleMark,{passive:true});
    window.addEventListener('resize',scheduleMark);
    document.addEventListener('click',event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.button !== 0 || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (link.target && link.target !== '_self') return;
      event.preventDefault();
      if (link.hasAttribute('data-return-contest')) backFromContest(link);
      else go(link.hash,link);
    });
    activate({initial:true});
    // A webfont may change the height of sections above a deep link on first load.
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
  window.JingtuRouter = {go,start,replaceAnchor(hash) {
    history.replaceState(history.state,'',hash);
    activeHash = hash;
  }};
})();
