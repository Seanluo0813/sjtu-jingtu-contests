(() => {
  'use strict';

  const groups = [
    {
      label: '探索',
      items: [
        { id: 'top', hash: '#top', label: '首页', svg: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>' },
        { id: 'explore', hash: '#explore', label: '赛事目录', svg: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
        { id: 'learningMatch', hash: '#learningMatch', label: '课程匹配', svg: '<path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10.5v5.5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5"/>' },
        { id: 'calendar', hash: '#calendar', label: '报名与赛程', svg: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>' },
        { id: 'analysis', hash: '#analysis', label: '课程与赛事', svg: '<path d="M4 19V9M10 19V5M16 19v-7M22 19v-4"/>' }
      ]
    },
    {
      label: '规划',
      items: [
        { id: 'gradeRoutes', hash: '#gradeRoutes', label: '年级路线', svg: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H13a3 3 0 0 0 3-3V9a3 3 0 0 1 2-2.8"/>' },
        { id: 'savedContests', hash: '#savedContests', label: '我的收藏', svg: '<path d="m12 3.5 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6-4.3-4.2 6-.9L12 3.5Z"/>', count: true }
      ]
    },
    {
      label: '参考',
      items: [
        { id: 'participation', hash: '#participation', label: '竞赛成绩', svg: '<path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>' },
        { id: 'sjtuGuide', hash: '#sjtuGuide', label: '交大参考', svg: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>' },
        { id: 'sources', hash: '#sources', label: '资料来源', svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>' }
      ]
    }
  ];

  const aside = document.createElement('aside');
  aside.className = 'jt-sidebar';
  aside.setAttribute('aria-label', '主导航');
  aside.innerHTML =
    '<a class="jt-side-brand" href="#top"><b class="brandmark">竞</b><span><strong>竞途</strong><small>CONTEST ATLAS · 2026</small></span></a>' +
    '<nav class="jt-side-nav">' +
      groups.map(g =>
        `<div class="jt-nav-group"><p>${g.label}</p>` +
        g.items.map(it =>
          `<a href="${it.hash}" data-jt-nav="${it.id}">` +
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${it.svg}</svg>` +
            `<span>${it.label}</span>` +
            (it.count ? '<b class="jt-nav-count" id="jtNavSaved" hidden></b>' : '') +
          `</a>`
        ).join('') +
        '</div>'
      ).join('') +
    '</nav>' +
    '<div class="jt-side-foot"><p>课程作品 · 非学校官方服务</p></div>';

  const scrim = document.createElement('div');
  scrim.className = 'jt-scrim';

  const menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.className = 'jt-menu-btn';
  menuBtn.setAttribute('aria-label', '打开导航');
  menuBtn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>导航</span>';

  document.body.prepend(aside, scrim, menuBtn);

  const links = [...aside.querySelectorAll('[data-jt-nav]')];
  const savedBadge = aside.querySelector('#jtNavSaved');

  function syncSaved() {
    if (!savedBadge) return;
    let count = 0;
    try {
      const raw = JSON.parse(localStorage.getItem('jingtu.saved.v1') || '[]');
      if (Array.isArray(raw)) count = raw.length;
    } catch {}
    savedBadge.textContent = count ? String(count) : '';
    savedBadge.hidden = !count;
  }

  function syncActive() {
    const page = document.body.dataset.activePage || 'top';
    const mapped = (page === 'courseRank' || page === 'courseMatrix') ? 'analysis' : page;
    for (const a of links) {
      if (a.dataset.jtNav === mapped) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    document.body.classList.remove('jt-nav-open');
    syncSaved();
  }

  menuBtn.addEventListener('click', () => document.body.classList.toggle('jt-nav-open'));
  scrim.addEventListener('click', () => document.body.classList.remove('jt-nav-open'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.body.classList.remove('jt-nav-open');
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-save]')) setTimeout(syncSaved, 30);
  });
  window.addEventListener('storage', syncSaved);
  document.addEventListener('jingtu:pagechange', syncActive);
  window.addEventListener('hashchange', () => setTimeout(syncActive, 20));
  syncActive();
})();
