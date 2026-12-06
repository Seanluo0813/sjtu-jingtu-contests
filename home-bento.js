(() => {
  'use strict';
  const root = document.querySelector('.home-bento');
  if (!root || !window.CONTEST_DATA) return;

  const contests = window.CONTEST_DATA.contests || [];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const yearLabel = c => ['', '大一入门', '大二进阶', '大三实践', '大四综合'][c.suggestedStartYear || c.grades?.[0] || 1];

  // 1. Populate Calendar / Next Deadline card from real CONTEST_DATA
  function renderCalendarCard() {
    const now = new Date();
    const todayStr = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(now);
    const monthsCN = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
    const monthsEN = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    const weekdaysEN = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];

    const monthPill = document.getElementById('bentoMonthPill');
    if (monthPill) {
      monthPill.textContent = `${now.getFullYear()} ${monthsCN[now.getMonth()]}`;
    }

    // Collect real dated milestones across all contests
    const events = [];
    for (const c of contests) {
      const r = c.registration || {};
      if (r.end) events.push({ date: r.end, kind: '报名截止', contest: c });
      else if (r.start) events.push({ date: r.start, kind: '报名开启', contest: c });
      for (const d of (c.competitionDates || [])) {
        const dt = d.start || d.end;
        if (dt) events.push({ date: dt, kind: d.label || '比赛日', contest: c });
      }
    }
    events.sort((a, b) => a.date.localeCompare(b.date));
    const upcoming = events.filter(e => e.date >= todayStr);
    const primary = upcoming[0] || events.at(-1);
    const nextTwo = (upcoming.length > 1 ? upcoming.slice(1, 3) : events.slice(-3, -1).reverse());

    if (primary) {
      const dObj = new Date(primary.date + 'T00:00:00+08:00');
      const diffDays = Math.round((Date.parse(primary.date) - Date.parse(todayStr)) / 86400000);
      const isFuture = diffDays >= 0;

      const tagEl = document.getElementById('bentoCalTag');
      const nameEl = document.getElementById('bentoCalName');
      const countEl = document.getElementById('bentoCalCountdown');
      const noteEl = document.getElementById('bentoCalNote');
      const cardTop = document.getElementById('bentoDateTop');
      const cardDay = document.getElementById('bentoDateDay');
      const cardWeek = document.getElementById('bentoDateWeek');
      const cardKind = document.getElementById('bentoDateKind');

      if (tagEl) tagEl.textContent = isFuture ? 'NEXT DEADLINE / 临近节点' : 'LATEST MILESTONE / 最近节点';
      if (nameEl) {
        nameEl.textContent = primary.contest.name;
        nameEl.setAttribute('href', '#contest/' + encodeURIComponent(primary.contest.id));
      }
      if (countEl) {
        countEl.innerHTML = isFuture
          ? `<span>距${esc(primary.kind)}还有</span><b>${diffDays}</b><span>天</span>`
          : `<span>${esc(primary.kind)}日期</span><b>${esc(primary.date.slice(5).replace('-', '.'))}</b>`;
      }
      if (noteEl) {
        const shortD = primary.date.slice(5).replace('-', '.');
        noteEl.textContent = `${shortD} · ${primary.contest.teamFormat} · ${primary.contest.teamSize}`;
      }
      if (cardTop) cardTop.innerHTML = `<span>${monthsEN[dObj.getMonth()]}</span><span>${dObj.getFullYear()}</span>`;
      if (cardDay) cardDay.textContent = String(dObj.getDate()).padStart(2, '0');
      if (cardWeek) cardWeek.textContent = weekdaysEN[dObj.getDay()];
      if (cardKind) cardKind.textContent = primary.kind.slice(0, 6);
    }

    const upHost = document.getElementById('bentoCalUpcoming');
    if (upHost && nextTwo.length) {
      upHost.innerHTML = '<span>接下来</span>' + nextTwo.map(ev =>
        `<a href="#contest/${encodeURIComponent(ev.contest.id)}"><b>${esc(ev.date.slice(5).replace('-', '.'))}</b>` +
        `${esc(ev.contest.name.split('·')[0].trim().slice(0, 12))}<small>${esc(ev.kind.slice(0, 6))}</small></a>`
      ).join('');
    }
  }

  // 2. Populate interactive mini Contest Directory card
  function renderDirectoryCard() {
    const searchInput = document.getElementById('bentoDirSearch');
    const chipsHost = document.getElementById('bentoDirChips');
    const listHost = document.getElementById('bentoDirList');
    const countEl = document.getElementById('bentoDirCount');
    const footCount = document.getElementById('bentoDirFootCount');
    if (!chipsHost || !listHost) return;

    const cats = [...new Set(contests.map(c => c.category))];
    let activeCat = '';
    let query = '';

    const shortCat = c => ({
      算法编程: '算法', 数据智能: '数智', 硬件系统: '硬件', 工程开发: '工程', 网络安全: '网安'
    }[c] || c);

    chipsHost.innerHTML =
      `<button type="button" class="bento-dir-chip is-active" data-bcat="">全部 ${contests.length}</button>` +
      cats.map(cat => `<button type="button" class="bento-dir-chip" data-bcat="${esc(cat)}">${esc(shortCat(cat))}</button>`).join('');

    function draw() {
      const q = query.trim().toLowerCase();
      const items = contests.filter(c => {
        if (activeCat && c.category !== activeCat) return false;
        if (!q) return true;
        return [c.name, c.category, c.summary, ...(c.courses || [])].join(' ').toLowerCase().includes(q);
      });
      if (countEl) countEl.textContent = String(items.length);
      if (footCount) footCount.textContent = String(contests.length);
      listHost.innerHTML = items.length ? items.map((c, i) =>
        `<a class="bento-dir-row${i === 0 ? ' is-first' : ''}" href="#contest/${encodeURIComponent(c.id)}">` +
          `<span class="bento-dir-num">${String(i + 1).padStart(2, '0')}</span>` +
          `<span class="bento-dir-info"><strong>${esc(c.name)}</strong>` +
          `<small>${esc(c.category)} · ${esc(c.teamFormat)} · ${esc(yearLabel(c))}</small></span>` +
          `<span class="bento-dir-arrow" aria-hidden="true">↗</span></a>`
      ).join('') : '<p style="padding:20px 10px;color:#9a7e85;font-size:12px;text-align:center;">没有匹配的赛事</p>';
    }

    chipsHost.addEventListener('click', e => {
      const btn = e.target.closest('[data-bcat]');
      if (!btn) return;
      activeCat = btn.dataset.bcat;
      for (const b of chipsHost.querySelectorAll('.bento-dir-chip')) {
        b.classList.toggle('is-active', b === btn);
      }
      draw();
    });
    searchInput?.addEventListener('input', () => { query = searchInput.value; draw(); });
    draw();
  }

  // 3. Build beautified 6-petal radial SVG compass
  function renderCompass() {
    const svg = document.getElementById('bentoWheelSvg');
    const caption = document.getElementById('bentoCompassCaption');
    if (!svg) return;

    const entries = [
      { num: '01 / MATCH', title: ['用已学课程', '匹配赛事'], sub: '按修读课程推荐', href: '#learningMatch',
        desc: '勾选已修课程与备赛目标，智能匹配最契合的学科竞赛。', c1: '#f9d5d8', c2: '#eeb0b8' },
      { num: '02 / SAVE', title: ['收藏功能', '并配日程'], sub: '收藏对比与日历', href: '#savedContests',
        desc: '管理已收藏赛事、发起多赛事并排对比，同步跟踪报名时间线。', c1: '#d2e6f2', c2: '#a8cde2' },
      { num: '03 / ROUTE', title: ['年级路线', '备赛规划'], sub: '大一至大四进阶', href: '#gradeRoutes',
        desc: '按本科四个年级规划从入门练手到冲刺国赛的阶梯路径。', c1: '#f7e5b7', c2: '#ecd088' },
      { num: '04 / SJTU', title: ['交大参赛', '参考指南'], sub: '校内渠道与获奖', href: '#sjtuGuide',
        desc: '查阅交大校内科创平台、推免政策入口与历年获奖记录。', c1: '#dfd6ee', c2: '#c5b4de' },
      { num: '05 / COURSE', title: ['课程查询', '赛事关联'], sub: '31 门核心课程', href: '#analysis',
        desc: '浏览课程云图、柱图与关联网络，从一门课找到对应赛场。', c1: '#c8eadc', c2: '#9bd2bc' },
      { num: '06 / RESULT', title: ['竞赛成绩', '权威资料'], sub: '榜单与数据导出', href: '#participation',
        desc: '查看 2026 年度全国竞赛成绩发布与官方章程来源清单。', c1: '#f8dac3', c2: '#efbe9a' }
    ];

    const cx = 220, cy = 220, rIn = 78, rOut = 188, gapDeg = 3.5, crOut = 18, crIn = 10;
    const rad = d => d * Math.PI / 180;
    const pt = (r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
    const dOut = Math.asin(crOut / (rOut - crOut)) * 180 / Math.PI;
    const rSideOut = Math.sqrt((rOut - crOut) ** 2 - crOut ** 2);
    const dIn = Math.asin(crIn / (rIn + crIn)) * 180 / Math.PI;
    const rSideIn = Math.sqrt((rIn + crIn) ** 2 - crIn ** 2);

    const defs = entries.map((e, i) => {
      const mid = -90 + i * 60;
      const [x1, y1] = pt(rIn, mid), [x2, y2] = pt(rOut, mid);
      return `<linearGradient id="petalGrad${i}" gradientUnits="userSpaceOnUse" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}">` +
        `<stop offset="0%" stop-color="${e.c1}"/><stop offset="100%" stop-color="${e.c2}"/></linearGradient>`;
    }).join('');

    // Delicate orbital rings, spokes, and degree ticks
    let ticks = '';
    for (let deg = 0; deg < 360; deg += 15) {
      const major = deg % 60 === 30;
      const [x1, y1] = pt(rOut + 9, deg);
      const [x2, y2] = pt(rOut + (major ? 18 : 13), deg);
      ticks += `<line class="compass-tick" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" opacity="${major ? '.7' : '.38'}"/>`;
    }
    let spokes = '';
    for (let i = 0; i < 6; i++) {
      const deg = -120 + i * 60;
      const [x1, y1] = pt(rIn - 2, deg), [x2, y2] = pt(rOut + 14, deg);
      spokes += `<line class="compass-spoke" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }

    const petals = entries.map((e, i) => {
      const a0 = -120 + i * 60 + gapDeg;
      const a1 = -60 + i * 60 - gapDeg;
      const mid = (a0 + a1) / 2;
      const [sx0, sy0] = pt(rSideOut, a0), [ox0, oy0] = pt(rOut, a0 + dOut);
      const [ox1, oy1] = pt(rOut, a1 - dOut), [sx1, sy1] = pt(rSideOut, a1);
      const [si1, syi1] = pt(rSideIn, a1), [ix1, iy1] = pt(rIn, a1 - dIn);
      const [ix0, iy0] = pt(rIn, a0 + dIn), [si0, syi0] = pt(rSideIn, a0);
      const d = `M ${sx0.toFixed(1)} ${sy0.toFixed(1)} ` +
        `A ${crOut} ${crOut} 0 0 1 ${ox0.toFixed(1)} ${oy0.toFixed(1)} ` +
        `A ${rOut} ${rOut} 0 0 1 ${ox1.toFixed(1)} ${oy1.toFixed(1)} ` +
        `A ${crOut} ${crOut} 0 0 1 ${sx1.toFixed(1)} ${sy1.toFixed(1)} ` +
        `L ${si1.toFixed(1)} ${syi1.toFixed(1)} ` +
        `A ${crIn} ${crIn} 0 0 1 ${ix1.toFixed(1)} ${iy1.toFixed(1)} ` +
        `A ${rIn} ${rIn} 0 0 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} ` +
        `A ${crIn} ${crIn} 0 0 1 ${si0.toFixed(1)} ${syi0.toFixed(1)} Z`;

      const [tx, ty] = pt((rIn + rOut) / 2 + 2, mid);
      const titleY0 = e.title.length > 1 ? ty - 2 : ty + 4;
      const titleSvg = e.title.map((line, li) =>
        `<tspan x="${tx.toFixed(1)}" y="${(titleY0 + li * 16.5).toFixed(1)}">${esc(line)}</tspan>`
      ).join('');

      return `<a class="compass-petal" href="${e.href}" data-desc="${esc(e.desc)}" aria-label="${esc(e.title.join(''))}">` +
        `<path class="compass-petal-shape" d="${d}" fill="url(#petalGrad${i})"/>` +
        `<text class="compass-petal-num" x="${tx.toFixed(1)}" y="${(ty - 19).toFixed(1)}">${esc(e.num)}</text>` +
        `<text class="compass-petal-title">${titleSvg}</text>` +
        `<text class="compass-petal-sub" x="${tx.toFixed(1)}" y="${(ty + 30).toFixed(1)}">${esc(e.sub)}</text>` +
      `</a>`;
    }).join('');

    svg.innerHTML = `<defs>${defs}</defs>` +
      `<circle class="compass-orbit-outer" cx="${cx}" cy="${cy}" r="${rOut + 14}"/>` +
      `<circle class="compass-orbit-inner" cx="${cx}" cy="${cy}" r="${rOut + 6}"/>` +
      ticks + spokes + petals;

    const defaultCaption = '从一门课出发，找到属于你的赛场。';
    svg.addEventListener('pointerover', e => {
      const p = e.target.closest('.compass-petal');
      if (p && caption) caption.innerHTML = `<i aria-hidden="true"></i>${esc(p.dataset.desc)}`;
    });
    svg.addEventListener('pointerleave', () => {
      if (caption) caption.innerHTML = `<i aria-hidden="true"></i>${defaultCaption}`;
    });
    svg.addEventListener('focusin', e => {
      const p = e.target.closest('.compass-petal');
      if (p && caption) caption.innerHTML = `<i aria-hidden="true"></i>${esc(p.dataset.desc)}`;
    });
    svg.addEventListener('focusout', () => {
      if (caption) caption.innerHTML = `<i aria-hidden="true"></i>${defaultCaption}`;
    });
  }

  renderCalendarCard();
  renderDirectoryCard();
  renderCompass();
})();