(() => {
  'use strict';
  const sections = ['top','explore','learningMatch','calendar','analysis','courseMatrix',
    'gradeRoutes','savedContests','participation','sources'];
  const positions = new Map();
  const returnLabels = {contestList:'返回赛事列表', learningMatch:'返回匹配结果', calendar:'返回赛程',
    analysis:'返回课程分析', courseMatrix:'返回关联矩阵', gradeRoutes:'返回备赛路线', savedContests:'返回我的收藏'};
  const sourceSections = Object.keys(returnLabels).map(id=>'#'+id).join(',');
  let detailOrigin;
  let pendingCatalogNavigation;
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
    return sections.includes(key) || ['courseRank','detail'].includes(key) ? {page:key} : null;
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
      link.classList.toggle('route-parent', link.matches('header nav > a') && target === 'analysis' && ['courseMatrix','learningMatch'].includes(key));
    }
  }
  function scheduleMark() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(markSection);
  }
  function contestControls(section, id) {
    const value = CSS.escape(id);
    return section.querySelectorAll(`a[href="#contest/${value}"],button[data-select="${value}"]`);
  }
  function focusCatalogCard(id) {
    const list = document.getElementById('contestList');
    const card = contestControls(list,id)[0];
    if (card) card.focus({preventScroll:true});
    else {
      list.tabIndex = -1;
      list.focus({preventScroll:true});
    }
    const panel = list.closest('.listpanel') || list;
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
    let controls = contestControls(section, origin.id);
    if (!controls.length && section.id === 'learningMatch') {
      section.querySelector('.match-expand[aria-expanded="false"]')?.click();
      controls = contestControls(section, origin.id);
    }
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
  function scrollToRoute(route) {
    if (route.page === 'top') window.scrollTo({top:0,behavior:'instant'});
    else {
      const id = route.page === 'contest' ? 'detail' : route.page === 'courseRank' ? 'analysis' : route.page;
      const section = document.getElementById(id);
      if (section) {
        if (!section.hasAttribute('tabindex')) section.tabIndex = -1;
        section.focus({preventScroll:true});
        section.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    scheduleMark();
  }
  function finishCatalogNavigation(ticket, finished) {
    if (pendingCatalogNavigation !== ticket) return;
    pendingCatalogNavigation = null;
    if (!finished || history.state?.atlasEntry !== ticket.entry || location.hash !== ticket.hash) return;
    const detail = document.getElementById('detail');
    const title = detail.querySelector('h2')?.getBoundingClientRect();
    const mobile = window.matchMedia('(max-width:700px)').matches;
    const headerBottom = document.querySelector('header').getBoundingClientRect().bottom;
    detail.focus({preventScroll:true});
    if (mobile || !title || title.top < headerBottom || title.bottom > window.innerHeight) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      detail.scrollIntoView({block:'start',behavior:smooth ? 'smooth' : 'instant'});
    }
    scheduleMark();
  }
  function activate({restore=false, initial=false, repeat=false, source} = {}) {
    if (!repeat && !initial && location.hash === activeHash && history.state?.atlasEntry === entry) return;
    pendingCatalogNavigation = null;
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
    const selectingRow = route.page === 'contest' && source?.matches('[data-select],[data-catalog-mirror-id]') &&
      source.closest('#contestList .catalog-cycle-viewport') && window.JingtuContestList?.select;
    const ticket = selectingRow ? {entry,hash:activeHash} : null;
    const update = () => onNavigate(route, missing, initial, restore);
    if (ticket) {
      pendingCatalogNavigation = ticket;
      window.JingtuContestList.select(source,update).then(finished=>finishCatalogNavigation(ticket,finished));
    } else update();
    detailOrigin = route.page === 'contest' && history.state?.atlasReturn;
    const back = document.querySelector('[data-return-contest]');
    if (back) back.textContent = returnLabels[detailOrigin?.section] || returnLabels.contestList;
    if (!ticket) {
      if (returningToCatalog) focusCatalogCard(previousOrigin.id);
      else if (restore && previousOrigin?.entry === entry && window.matchMedia('(max-width:700px)').matches) returnToResult(previousOrigin);
      else if (restore && positions.has(entry)) window.scrollTo({top:positions.get(entry),behavior:'instant'});
      else if (activeHash || !initial) scrollToRoute(route);
    }
    scheduleMark();
  }
  function go(hash, source) {
    const same = location.hash === hash;
    const section = hash.startsWith('#contest/') && source?.closest(sourceSections);
    const step = {atlasEntry:String(performance.timeOrigin + performance.now())};
    if (section) {
      const id = decodeURIComponent(hash.slice(9));
      step.atlasReturn = {entry,section:section.id,id,index:[...contestControls(section,id)].indexOf(source),
        top:source.getBoundingClientRect().top,scrollY:window.scrollY};
      if (section.id === 'learningMatch') step.atlasReturn.category = section.querySelector('#matchCategory').value;
    }
    if (!same || (section && window.matchMedia('(max-width:700px)').matches)) history.pushState(step,'',hash);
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
    const interruptCatalogNavigation = () => { pendingCatalogNavigation = null; };
    window.addEventListener('pointerdown',interruptCatalogNavigation,{capture:true,passive:true});
    window.addEventListener('touchstart',interruptCatalogNavigation,{capture:true,passive:true});
    window.addEventListener('wheel',event => { if (event.deltaY) interruptCatalogNavigation(); },{capture:true,passive:true});
    window.addEventListener('keydown',event => {
      if (!['Shift','Control','Alt','Meta'].includes(event.key)) interruptCatalogNavigation();
    },true);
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
      document.fonts.ready.then(() => {
        for (const type of events) window.removeEventListener(type,interrupt);
        if (!interacted && location.hash === startHash) scrollToRoute(read(startHash));
      });
    }
  }
  window.JingtuRouter = {go,start,replaceAnchor(hash) {
    pendingCatalogNavigation = null;
    history.replaceState(history.state,'',hash);
    activeHash = hash;
  }};
})();
