(() => {
  'use strict';
  const sections = ['top','explore','learningMatch','calendar','analysis','courseMatrix',
    'gradeRoutes','savedContests','participation','sources'];
  const positions = new Map();
  const returnLabels = {contestList:'返回赛事列表', learningMatch:'返回匹配结果', calendar:'返回赛程',
    analysis:'返回课程分析', courseMatrix:'返回关联矩阵', gradeRoutes:'返回备赛路线', savedContests:'返回我的收藏'};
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
  function catalogTop(section, offset, fallback) {
    const viewport = section.closest('.catalog-cycle-viewport');
    return viewport && Number.isFinite(offset) ? viewport.getBoundingClientRect().top + viewport.clientTop + offset : fallback;
  }
  function returnToResult(origin) {
    const section = document.getElementById(origin.section);
    if (!section) return;
    if (section.id === 'contestList') window.JingtuContestList?.reveal(origin.id,origin.listOffset);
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
    const currentTop = section.id === 'contestList' ? catalogTop(section,window.JingtuContestList?.offset(origin.id),box.top) : box.top;
    window.scrollBy({top:currentTop-top,behavior:'instant'});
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
  function activate({restore=false, initial=false, repeat=false} = {}) {
    if (!repeat && !initial && location.hash === activeHash && history.state?.atlasEntry === entry) return;
    const missing = !read(location.hash);
    if (missing) history.replaceState(history.state,'','#explore');
    const route = read(location.hash);
    if (entry) positions.set(entry,window.scrollY);
    entry = history.state?.atlasEntry || String(performance.timeOrigin + performance.now());
    if (!history.state?.atlasEntry) history.replaceState({...history.state,atlasEntry:entry},'');
    activeHash = location.hash;
    document.querySelector('.nav-directory').open = false;
    onNavigate(route, missing, initial, restore);
    const previousOrigin = detailOrigin;
    detailOrigin = route.page === 'contest' && history.state?.atlasReturn;
    if (route.page === 'contest' && !detailOrigin) window.JingtuContestList?.reveal(route.id);
    const back = document.querySelector('[data-return-contest]');
    if (back) back.textContent = returnLabels[detailOrigin?.section] || returnLabels.contestList;
    if (restore && previousOrigin?.entry === entry && window.matchMedia('(max-width:700px)').matches) returnToResult(previousOrigin);
    else if (restore && positions.has(entry)) window.scrollTo({top:positions.get(entry),behavior:'instant'});
    else if (activeHash || !initial) scrollToRoute(route);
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
      if (section.id === 'contestList') {
        const offset = window.JingtuContestList?.offset(id);
        step.atlasReturn.listOffset = offset;
        step.atlasReturn.top = catalogTop(section,offset,step.atlasReturn.top);
      }
      if (section.id === 'learningMatch') step.atlasReturn.category = section.querySelector('#matchCategory').value;
    }
    if (!same || (section && window.matchMedia('(max-width:700px)').matches)) history.pushState(step,'',hash);
    activate({repeat:same});
  }
  function backFromContest(link) {
    if (location.hash.startsWith('#contest/') && detailOrigin) {
      history.back();
    } else {
      go('#explore');
      const id = link.dataset.returnContest;
      const list = document.getElementById('contestList');
      const card = contestControls(list,id)[0];
      if (!card) return;
      window.JingtuContestList?.reveal(id);
      card.focus({preventScroll:true});
      const box = card.getBoundingClientRect();
      const top = catalogTop(list,window.JingtuContestList?.offset(id),box.top);
      const center = (document.querySelector('header').getBoundingClientRect().bottom + window.innerHeight)/2;
      window.scrollBy({top:top + box.height/2 - center,behavior:'instant'});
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
      document.fonts.ready.then(() => {
        for (const type of events) window.removeEventListener(type,interrupt);
        if (!interacted && location.hash === startHash) scrollToRoute(read(startHash));
      });
    }
  }
  window.JingtuRouter = {go,start,replaceAnchor(hash) {
    history.replaceState(history.state,'',hash);
    activeHash = hash;
  }};
})();
