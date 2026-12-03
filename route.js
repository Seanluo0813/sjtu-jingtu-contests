(() => {
  'use strict';
  const sections = ['top','explore','learningMatch','calendar','analysis','courseMatrix',
    'gradeRoutes','savedContests','participation','sources'];
  const positions = new Map();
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
    if (restore && positions.has(entry)) window.scrollTo({top:positions.get(entry),behavior:'instant'});
    else if (activeHash || !initial) scrollToRoute(route);
    scheduleMark();
  }
  function go(hash) {
    const same = location.hash === hash;
    if (!same) history.pushState({atlasEntry:String(performance.timeOrigin + performance.now())},'',hash);
    activate({repeat:same});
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
      go(link.hash);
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
