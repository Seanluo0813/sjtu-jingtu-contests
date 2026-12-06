(() => {
  'use strict';

  const items = [
    { hash: '#top', label: '首页', sub: '' },
    { hash: '#explore', label: '赛事目录', sub: '25 项赛事拱廊扇面与详情' },
    { hash: '#learningMatch', label: '多课程匹配', sub: '按已修课程智能推荐赛道' },
    { hash: '#calendar', label: '报名与赛程', sub: '按月查看报名与比赛节点' },
    { hash: '#analysis', label: '课程与赛事', sub: '课程云图、柱图与关联网络' },
    { hash: '#gradeRoutes', label: '年级路线', sub: '大一至大四阶梯备赛规划' },
    { hash: '#savedContests', label: '我的收藏', sub: '收藏管理与多赛事并排对比' },
    { hash: '#participation', label: '竞赛成绩', sub: '2026 全国赛事官方成绩发布' },
    { hash: '#sjtuGuide', label: '交大参考', sub: '校内渠道、推免与获奖记录' },
    { hash: '#sources', label: '资料来源', sub: '官方章程核查与数据导出' }
  ];

  const nav = document.createElement('nav');
  nav.className = 'radial-nav';
  nav.setAttribute('aria-label', '浮空台阶功能导航');

  const sensor = document.createElement('div');
  sensor.className = 'radial-nav-sensor';
  sensor.setAttribute('aria-hidden', 'true');

  const hub = document.createElement('button');
  hub.type = 'button';
  hub.className = 'radial-nav-hub';
  hub.setAttribute('aria-label', '打开功能导航');
  hub.setAttribute('aria-expanded', 'false');
  hub.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">' +
      '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>' +
      '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>' +
    '</svg><span>功能导航</span>';

  const panel = document.createElement('div');
  panel.className = 'radial-nav-panel';

  const list = document.createElement('div');
  list.className = 'radial-nav-list';

  // Straight vertical floating steps (no arc curve)
  const nodes = items.map((item, i) => {
    const a = document.createElement('a');
    a.className = 'radial-nav-item';
    a.href = item.hash;
    a.dataset.idx = String(i);
    a.style.setProperty('--step-x', '0px');
    a.style.setProperty('--d', (i * 22) + 'ms');
    a.innerHTML =
      `<span class="rn-num">${String(i + 1).padStart(2, '0')}</span>` +
      `<span class="rn-text"><span class="rn-title">${item.label}</span>${item.sub ? `<span class="rn-sub">${item.sub}</span>` : ''}</span>` +
      `<span class="rn-arrow" aria-hidden="true">↗</span>`;
    list.append(a);
    return a;
  });

  panel.append(list);
  nav.append(sensor, panel, hub);
  document.body.append(nav);

  let open = false, closeTimer = 0;

  function syncActive() {
    const page = document.body.dataset.activePage || 'top';
    if (page === 'top' && open) setOpen(false);
    for (const a of nodes) {
      a.classList.toggle('is-current', a.hash.slice(1) === page);
    }
  }

  function clearMagnet() {
    for (const n of nodes) {
      n.style.setProperty('--mag-x', '0px');
      n.style.setProperty('--mag-s', '1');
    }
  }

  function setOpen(next) {
    clearTimeout(closeTimer);
    if (open === next) return;
    open = next;
    nav.classList.toggle('is-open', open);
    hub.setAttribute('aria-expanded', String(open));
    if (open) syncActive();
    else clearMagnet();
  }

  function scheduleClose(delay = 220) {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => setOpen(false), delay);
  }

  for (const el of [sensor, hub, panel]) {
    el.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      clearTimeout(closeTimer);
      setOpen(true);
    });
    el.addEventListener('pointerleave', e => {
      if (e.pointerType === 'touch') return;
      scheduleClose(220);
    });
  }

  // Gentle magnetic cascade wave along the floating steps on hover
  list.addEventListener('pointerover', e => {
    const item = e.target.closest('.radial-nav-item');
    if (!item) return;
    clearTimeout(closeTimer);
    const idx = Number(item.dataset.idx);
    nodes.forEach((n, i) => {
      const dist = Math.abs(i - idx);
      const wave = Math.exp(-(dist * dist) / 2.2);
      n.style.setProperty('--mag-x', (wave * 16).toFixed(1) + 'px');
      n.style.setProperty('--mag-s', (1 + wave * 0.04).toFixed(3));
    });
  });
  list.addEventListener('pointerleave', () => clearMagnet());

  hub.addEventListener('click', () => setOpen(!open));
  list.addEventListener('click', e => {
    if (e.target.closest('.radial-nav-item')) setOpen(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) setOpen(false);
  });
  document.addEventListener('jingtu:pagechange', syncActive);
  syncActive();
})();