// 页面：首页、赛事目录、赛事详情。
(() => {
  'use strict';
  const {h, esc, link, safeUrl, CAT_KEY, CAT_EN, CATEGORIES, STAGE, GRADE, ED, recommendedYear} = JT;
  const {icon, catTag, badge, saveBtn, compareBtn, officialEntry, officialNotice, contestCard, timeline, awardEvidence, sectionHead} = JTC;
  const V = window.JTV = window.JTV || {};
  const $ = (root, s) => root.querySelector(s);

  // ======================= 首页 =======================
  V.top = {
    title: () => '竞途 · 本科生竞赛导航',
    render() {
      const H = ED.home, all = JT.all, t = JT.today();
      const events = JT.milestones();
      const upcoming = events.filter(e => e.date >= t);
      const primary = upcoming[0] || events.at(-1);
      const more = upcoming.length > 1 ? upcoming.slice(1, 4) : events.slice(-4, -1).reverse();
      const courseCount = JT.allCourses.length;
      const teamCount = all.filter(c => c.teamFormat.includes('团队')).length;
      let next = '';
      if (primary) {
        const d = new Date(primary.date + 'T00:00:00+08:00');
        const diff = JT.days(t, primary.date), future = diff >= 0;
        const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
        const weeks = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
        next = `<section class="card next-card" aria-label="报名日历与近期赛事">
          <div class="next-main"><p class="eyebrow">${future ? 'NEXT DEADLINE / 临近节点' : 'LATEST MILESTONE / 最近节点'}</p>
            <a class="next-name" href="#contest/${encodeURIComponent(primary.contest.id)}">${esc(primary.contest.name)}</a>
            <p class="next-count">${diff === 0 ? '<b>今天</b>' : future ? `还有 <b>${diff}</b> 天` : `已过去 <b>${-diff}</b> 天`}</p>
            <p class="fine">${h(primary.kind)} · ${esc(primary.contest.teamFormat)} · ${esc(primary.contest.teamSize)}</p></div>
          <a class="date-tile" href="#calendar" aria-label="查看完整报名日历"><span>${months[d.getMonth()]} ${d.getFullYear()}</span><b>${String(d.getDate()).padStart(2,'0')}</b><small>${weeks[d.getDay()]}</small><em>${h(primary.kind.split(' · ')[0].slice(0,8))}</em></a>
          <ul class="next-more">${more.map(e => `<li><a href="#contest/${encodeURIComponent(e.contest.id)}"><b>${h(JT.shortDate(e.date))}</b><span>${esc(e.contest.name)}</span><small>${h(e.kind)}</small></a></li>`).join('')}</ul>
          <a class="textlink" href="#calendar">完整报名日历 ${icon('arrow',15)}</a></section>`;
      }
      const catCounts = JT.count(all, 'category');
      return `<div class="home">
        <section class="hero">
          <div class="hero-text">
            <p class="eyebrow">${h(H.eyebrow)}</p>
            <h1><small>${h(H.titleSmall)}</small>${h(H.title)}<em>${h(H.titleEm)}</em></h1>
            <p class="hero-sub">${h(H.sub)}</p>
            <div class="hero-cta"><a class="btn btn-primary btn-lg" href="#learningMatch">用已学课程匹配赛事 ${icon('arrow',17)}</a><a class="btn btn-lg" href="#explore">浏览赛事目录</a></div>
          </div>
          <p class="hero-motto" aria-hidden="true">${H.motto.map(h).join('<br>')}</p>
          <dl class="hero-stats" aria-label="当前数据概况">
            <div><dt>项赛事</dt><dd>${all.length}</dd></div><div><dt>门课程</dt><dd>${courseCount}</dd></div>
            <div><dt>个方向</dt><dd>${CATEGORIES.length}</dd></div><div><dt>项支持团队</dt><dd>${teamCount}</dd></div>
          </dl>
        </section>
        <div class="home-grid">
          ${next}
          <section class="card dir-card" aria-label="赛事目录速览">
            <div class="card-head"><div><p class="eyebrow">CONTEST DIRECTORY / 目录</p><h2>赛事目录</h2><p class="muted">${h(H.directoryIntro)}</p></div><span class="count-pill"><b>${all.length}</b> 项赛事</span></div>
            <label class="field-search">${icon('search',16)}<input id="homeSearch" type="search" placeholder="搜索赛事名称 / 关键词" aria-label="快速搜索赛事"></label>
            <div class="chips" id="homeChips" role="group" aria-label="按方向快速筛选"><button type="button" class="chip-btn" data-home-cat="" aria-pressed="true">全部</button>${CATEGORIES.map(c=>`<button type="button" class="chip-btn" data-home-cat="${h(c)}" aria-pressed="false"><i class="dot-cat cat-${CAT_KEY[c]}"></i>${h(c)}</button>`).join('')}</div>
            <ol class="dir-list" id="homeList"></ol>
            <a class="textlink" href="#explore">查看全部 ${icon('arrow',15)}</a>
          </section>
        </div>
        <section class="entries">
          <div class="section-title"><div><p class="eyebrow">EXPLORE BY NEED / 功能导航</p><h2>${h(H.compassTitle)}</h2></div><p class="muted">${h(H.compassSide)}</p></div>
          <div class="entry-grid">${H.entries.map((e,i) => `<a class="entry entry-${i+1}" href="${e.href}"><span class="entry-num">${h(e.num)}</span><strong>${h(e.title)}</strong><small>${h(e.sub)}</small><p>${h(e.desc)}</p><span class="entry-go">${icon('arrow',16)}</span></a>`).join('')}</div>
          <p class="muted center">${h(H.compassCaption)}</p>
        </section>
        <section class="cats">
          <div class="section-title"><div><p class="eyebrow">FIVE TRACKS / 五大方向</p><h2>按方向进入</h2></div></div>
          <div class="cat-grid">${CATEGORIES.map(c => `<button type="button" class="cat-tile cat-${CAT_KEY[c]}-tile" data-filter-category="${h(c)}"><span>${h(CAT_EN[c])}</span><strong>${h(c)}</strong><b>${catCounts[c] || 0}<small> 项</small></b></button>`).join('')}</div>
        </section>
      </div>`;
    },
    mount(root) {
      let cat = '';
      const input = $(root,'#homeSearch'), list = $(root,'#homeList');
      const draw = () => {
        const q = input.value.trim().toLowerCase();
        const items = JT.all.filter(c => (!cat || c.category === cat) && (!q || [c.name,c.catalogName,c.summary,...c.courses,...(c.tags||[])].join(' ').toLowerCase().includes(q)));
        list.innerHTML = items.length ? items.slice(0, 7).map(c => `<li><a href="#contest/${encodeURIComponent(c.id)}"><i class="dot-cat cat-${CAT_KEY[c.category]}"></i><span>${esc(c.name)}</span><small>${STAGE[recommendedYear(c)]}</small></a></li>`).join('')
          + (items.length > 7 ? `<li class="dir-more"><button type="button" data-home-all>另有 ${items.length - 7} 项 · 在目录中查看</button></li>` : '')
          : '<li class="empty-inline">没有匹配的赛事</li>';
      };
      input.addEventListener('input', draw);
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-home-cat]');
        if (b) { cat = b.dataset.homeCat; root.querySelectorAll('[data-home-cat]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); }
        if (e.target.closest('[data-home-all]')) { JT.clearFilters(); JT.setFilters({category:cat, search:input.value.trim()}); location.hash = '#explore'; }
      });
      draw();
    }
  };

  // ======================= 赛事目录 =======================
  let exploreView = 'grid';
  V.explore = {
    title: () => '赛事目录 · 竞途',
    render() {
      const f = JT.filters, catCounts = JT.count(JT.all,'category');
      return `${sectionHead('01 / EXPLORE','赛事目录',`<button id="reset" class="btn btn-ghost">${icon('reset',16)} 重置筛选</button>`)}
        <div class="filterbar">
          <label class="field-search grow">${icon('search',18)}<input id="search" type="search" placeholder="搜索赛事、课程或关键词…" aria-label="搜索赛事、课程或关键词" value="${h(f.search)}"></label>
          <select id="grade" aria-label="适合年级"><option value="">所有年级</option>${[1,2,3,4].map(n=>`<option value="${n}" ${String(f.grade)===String(n)?'selected':''}>${GRADE[n]}</option>`).join('')}</select>
          <select id="format" aria-label="参赛形式"><option value="">所有形式</option>${['个人','团队'].map(v=>`<option value="${v}" ${f.format===v?'selected':''}>${v}</option>`).join('')}</select>
          <label class="check"><input type="checkbox" id="savedOnly" ${f.saved?'checked':''}> 仅看收藏</label>
          <div class="seg" role="group" aria-label="展示方式"><button type="button" data-view="grid" aria-pressed="${exploreView==='grid'}">卡片</button><button type="button" data-view="table" aria-pressed="${exploreView==='table'}">列表</button></div>
        </div>
        <div class="chips cat-chips" role="group" aria-label="竞赛方向"><button type="button" class="chip-btn" data-cat="" aria-pressed="${!f.category}">所有方向 <small>${JT.all.length}</small></button>${CATEGORIES.map(c=>`<button type="button" class="chip-btn" data-cat="${h(c)}" aria-pressed="${f.category===c}"><i class="dot-cat cat-${CAT_KEY[c]}"></i>${h(c)} <small>${catCounts[c]||0}</small></button>`).join('')}</div>
        <div id="activeCourse" class="active-course" ${f.course?'':'hidden'}><span>课程筛选</span><button type="button" id="clearCourse" class="chip chip-x" aria-label="清除课程筛选">${h(f.course)} ×</button></div>
        <p id="resultStatus" class="status-line" role="status" aria-live="polite"></p>
        <div id="results"></div>`;
    },
    mount(root) {
      const results = $(root,'#results');
      const draw = () => {
        const list = JT.filtered(), f = JT.filters;
        $(root,'#resultStatus').innerHTML = `匹配 <b>${list.length}</b> 项，共收录 ${JT.all.length} 项${f.course ? ' · 关联课程「'+esc(f.course)+'」' : ''}`;
        $(root,'#activeCourse').hidden = !f.course;
        $(root,'#clearCourse').textContent = f.course + ' ×';
        root.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === f.category)));
        if (!list.length) { results.innerHTML = `<div class="empty"><h3>没有匹配的赛事</h3><p>试试减少筛选条件，或换个课程关键词。</p><button class="btn" data-reset>重置筛选</button></div>`; return; }
        if (exploreView === 'grid') results.innerHTML = `<div class="card-grid">${list.map(c => contestCard(c,{compare:true})).join('')}</div>`;
        else results.innerHTML = `<div class="table-wrap"><table class="list-table"><thead><tr><th>赛事</th><th>方向</th><th>建议起点</th><th>报名</th><th>形式</th><th>课程</th><th>状态</th><th><span class="sr-only">操作</span></th></tr></thead><tbody>${list.map(c => {
          const s = JT.status(c);
          return `<tr><td><a href="#contest/${encodeURIComponent(c.id)}"><strong>${esc(c.name)}</strong></a><small>目录序号 ${c.catalogNumber}</small></td><td>${catTag(c)}</td><td>${STAGE[recommendedYear(c)]}</td><td>${esc(c.registration.windowText)}</td><td>${esc(c.teamFormat)}<small>${esc(c.deliveryMode)}</small></td><td>${c.courses.map(esc).join('、')}</td><td>${badge(s)}</td><td class="nowrap">${saveBtn(c,true)}${compareBtn(c,'icon-btn btn-compare-sm')}</td></tr>`;
        }).join('')}</tbody></table></div>`;
      };
      const search = $(root,'#search');
      search.addEventListener('input', () => { JT.filters.search = search.value.trim(); draw(); });
      for (const id of ['grade','format']) $(root,'#'+id).addEventListener('change', e => { JT.filters[id] = e.target.value; draw(); });
      $(root,'#savedOnly').addEventListener('change', e => { JT.filters.saved = e.target.checked; draw(); });
      $(root,'#clearCourse').addEventListener('click', () => { JT.filters.course = ''; draw(); });
      $(root,'#reset').addEventListener('click', () => { JT.clearFilters(); JTApp.rerender(); });
      root.addEventListener('click', e => {
        const c = e.target.closest('[data-cat]');
        if (c) { JT.filters.category = c.dataset.cat; draw(); }
        const v = e.target.closest('[data-view]');
        if (v) { exploreView = v.dataset.view; root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b === v))); draw(); }
        if (e.target.closest('[data-reset]')) { JT.clearFilters(); JTApp.rerender(); }
      });
      draw();
      return {onSaved: draw};
    }
  };

  // ======================= 赛事详情 =======================
  const questionsByContest = new Map();
  for (const row of window.JINGTU_QUESTIONS || []) {
    if (!questionsByContest.has(row.contestId)) questionsByContest.set(row.contestId, []);
    questionsByContest.get(row.contestId).push(row);
  }

  function factsBlock(c) {
    const r = c.registration;
    return `<dl class="facts">
      <div><dt>报名时间</dt><dd><strong>${esc(r.windowText)}</strong>${(r.additionalWindows || []).map(w=>`<small>${esc(w.label)}：${esc(w.start || '开始日待核实')} — ${esc(w.end || '截止日待核实')}</small>`).join('')}<small>${esc(r.edition || r.year || '届次见报名通知')}</small></dd></div>
      <div><dt>建议备赛起点</dt><dd><strong>${JT.grades([recommendedYear(c)])}</strong><small>${esc(c.gradeReason || '结合课程基础与备赛任务整理')}</small></dd></div>
      <div><dt>组队与赛制</dt><dd><strong>${esc(c.teamSize)}</strong><small>${esc(c.deliveryMode)}</small></dd></div>
      <div><dt>参赛资格</dt><dd><strong>${esc(c.eligibility)}</strong></dd></div>
    </dl>`;
  }

  function questionsBlock(c) {
    const rows = questionsByContest.get(c.id) || [];
    if (!rows.length) return `<p class="muted">尚未核实可公开阅读的本届题面。</p>${c.officialUrl ? `<p>${link(c.officialUrl,'查看赛事官方发布')}</p>` : ''}`;
    const intro = rows.length === 1 ? rows[0].edition : '收录 '+rows.length+' 道赛题 · 核对至 2026 年 12 月 4 日';
    return `<p class="muted">${h(intro)}</p><div class="questions">${rows.map((row,i) => `<article class="q-card">
      <p class="eyebrow-sm">${h(row.edition)}</p><h4>${h(row.title)}</h4>${row.prompt.map(p=>`<p>${h(p)}</p>`).join('')}
      <p class="fine">题目来源 · ${link(row.sourceUrl,row.sourceTitle)}</p>
      <details class="q-answer"><summary><span class="when-closed">查看答案</span><span class="when-open">收起答案</span></summary>
        <p class="q-attr">${h(row.answerType === '参考作答' ? '本站参考作答' : row.answerType)}</p>${row.answer.map(p=>`<p>${h(p)}</p>`).join('')}
        ${row.answerUrl ? `<p class="fine">解答来源 · ${link(row.answerUrl,row.answerTitle)}</p>` : ''}</details></article>`).join('')}</div>`;
  }

  function mediaCard(item, c, n) {
    const src = 'assets/contest-media/' + encodeURIComponent(c.id) + '.webp?v=' + encodeURIComponent(JT.data.meta.socialChecked);
    return `<a class="media" href="${safeUrl(item.url)}" target="_blank" rel="noopener noreferrer"><span class="media-thumb"><img src="${src}" alt="" loading="lazy" decoding="async" style="top:${-100*item.coverIndex}%;height:${100*n}%"></span>
      <span class="media-body"><strong>${h(item.title)}</strong><span><em class="plat plat-${item.platform==='哔哩哔哩'?'bili':item.platform==='知乎'?'zhihu':'other'}">${h(item.platform)}</em>${h(item.author)} · ${item.count.toLocaleString('zh-CN')} ${h(item.metric)}</span></span></a>`;
  }
  function mediaBlock(c) {
    const items = (c.socialHighlights || []).slice(0, 15);
    const kw = c.searchKeywords || [];
    if (!items.length && !kw.length) return '';
    const n = items.length;
    return `${items.length ? `<div class="media-grid">${items.slice(0,3).map(i=>mediaCard(i,c,n)).join('')}</div>
      ${n > 3 ? `<details class="disclosure media-more"><summary>展开其余 ${n-3} 条</summary><div class="media-grid">${items.slice(3).map(i=>mediaCard(i,c,n)).join('')}</div></details>` : ''}` : ''}
      ${kw.length ? `<div class="kw-search"><h4>延伸搜索</h4><ul>${kw.map(k=>`<li><span class="chip">${h(k.term)}</span>${k.exampleUrl ? link(k.exampleUrl, k.exampleTitle || '示例') : ''}</li>`).join('')}</ul></div>` : ''}`;
  }

  function sjtuBlock(c) {
    const x = JT.evidence(c), db = JT.school, [job, work] = ED.advisorCareer[c.category];
    const channels = x.channels?.length ? x.channels.map(ch=>`<p>${link(ch.url,ch.name)}<br><small class="fine">${h(ch.note)}</small></p>`).join('')
      : `<p>${link(db.generalChannel,'交大计算机学院科创赛事平台')} · ${link('https://si.sjtu.edu.cn/home','学生创新中心')}</p>`;
    const R = ED.resources;
    const specialist = c.id === 'cumcm' ? R.campus.modelling : c.id === 'robomaster' ? R.campus.robots : c.category === '算法编程' ? R.campus.practice : R.campus.notices;
    const res = ([label, attr, href]) => `<a class="res-link" href="${safeUrl(href)}" target="_blank" rel="noopener noreferrer"><span>${h(label)}<small>${h(attr)}</small></span>${icon('external',14)}</a>`;
    return `<div class="grid-auto">
      <article class="panel"><h4>${x.channels?.length ? '校内渠道与培训' : '校内咨询入口'}</h4>${channels}</article>
      <article class="panel"><h4>2027 届推免政策</h4><p>${h(ED.advisorPolicyText)}</p><p>${link(db.schoolPolicy,'科技创新特长生审核通知')} · ${link(db.collegePolicy,'计算机学院办法及附件')}</p>${x.policyNote?`<p>${h(x.policyNote)}</p>`:''}</article>
      <article class="panel"><h4>作品积累与就业方向</h4><p>${h(job)}</p><p>可准备${h(work)}。</p></article>
    </div>
    ${awardEvidence(c)}
    <details class="disclosure resources" open><summary>备赛资源与发展参考</summary><div class="grid-auto">
      <section class="panel"><h4>交大校内渠道</h4>${res(specialist)}${res(R.campus.college)}</section>
      <section class="panel"><h4>推免政策</h4><p>${h(R.policyMatches[c.id] || R.policyFallback)}</p><p class="fine">${h(R.policyScope)}</p>${res(R.policy)}${res(R.schedule)}</section>
      <section class="panel"><h4>求职方向参考</h4><p>${h(R.careerExamples[c.category])}</p>${res(R.jobs)}</section>
    </div></details>`;
  }

  function prepBlock(c, all) {
    const courses = [...new Set(c.courses)];
    return `<div class="course-pick"><div class="chips" role="group" aria-label="关联课程"><strong>关联课程</strong>${courses.map(n=>`<button type="button" class="chip-btn" data-course-info="${h(n)}" aria-pressed="false">${h(n)}</button>`).join('')}</div>
        <div class="course-info" id="courseInfo" aria-live="polite" hidden></div></div>
      <div class="selfcheck"><h4>备赛难点自测</h4><p>${esc(JT.prepPrompt(c))}</p></div>
      <div id="prepGuide"></div>`;
  }

  function mountPrep(root, c) {
    const guide = ED.preparationGuides[c.id], host = $(root,'#prepGuide');
    if (!guide || !host) return;
    const key = 'jingtu.preparation.v1.' + c.registration.year + '.' + c.id;
    let volatile = null;
    const read = () => { if (volatile !== null) return volatile; try { const v = Number(localStorage.getItem(key)); return Number.isInteger(v) && v >= 0 && v < 8 ? v : 0; } catch { return 0; } };
    const write = mask => { try { if (mask) localStorage.setItem(key, String(mask)); else localStorage.removeItem(key); volatile = null; return true; } catch { volatile = mask; return false; } };
    host.innerHTML = `<section class="checklist"><div class="checklist-head"><div><h4>备赛练习清单</h4><p>${h(guide.goal)}</p></div><span class="progress-ring" aria-live="polite"></span></div>
      <p class="fine" id="prepNote">勾选已完成的练习，进度会保存在此浏览器。</p>
      <ol>${guide.steps.map(([t,d],i)=>`<li><label><input type="checkbox" data-step="${i}"><span><small>${h(ED.preparationPhases[i])}</small><strong>${h(t)}</strong><span>${h(d)}</span></span></label></li>`).join('')}</ol></section>`;
    const update = mask => {
      let done = 0;
      host.querySelectorAll('[data-step]').forEach(cb => { cb.checked = Boolean(mask & (1 << Number(cb.dataset.step))); if (cb.checked) done++; });
      const ring = $(host,'.progress-ring');
      ring.textContent = done + ' / ' + guide.steps.length;
      ring.setAttribute('aria-label','已完成 ' + done + ' 项，共 ' + guide.steps.length + ' 项');
      ring.style.setProperty('--p', done / guide.steps.length);
      $(host,'.checklist').classList.toggle('complete', done === guide.steps.length);
    };
    host.addEventListener('change', e => {
      const cb = e.target.closest('[data-step]'); if (!cb) return;
      let mask = read(); const bit = 1 << Number(cb.dataset.step);
      mask = cb.checked ? (mask | bit) : (mask & ~bit);
      if (!write(mask)) $(host,'#prepNote').textContent = '本次进度已暂存在当前页面，刷新后会清除。';
      update(mask);
    });
    update(read());
  }

  const SECTIONS = [['sec-schedule','赛程'],['sec-prep','课程与备赛'],['sec-sjtu','交大指南'],['sec-questions','赛题'],['sec-media','相关内容'],['sec-words','词频'],['sec-evidence','资料']];

  V.contest = {
    title: p => (JT.byId(p.id)?.name || '赛事') + ' · 竞途',
    render(p) {
      const c = JT.byId(p.id), s = JT.status(c), back = JTApp.backTarget();
      const words = JT.keywords(c), r = c.registration;
      return `<article class="detail" data-cat="${CAT_KEY[c.category]}">
        <a class="back" href="${back.hash}">${icon('back',16)} ${h(back.label)}</a>
        <header class="detail-hero cat-${CAT_KEY[c.category]}-hero">
          <p class="detail-kicker">${catTag(c)}<span>${STAGE[recommendedYear(c)]}</span><span class="mono">CATALOG / ${String(c.catalogNumber).padStart(2,'0')}</span></p>
          <h1>${esc(c.name)}</h1>
          <div class="badges"><span class="pill pill-red">2026 当届资料</span><span class="pill">${esc(c.teamFormat)}</span><span class="pill">${esc(c.deliveryMode)}</span>${badge(s)}${(c.tags||[]).filter(t=>t!=='2026').map(t=>`<span class="pill pill-ghost">#${h(t)}</span>`).join('')}</div>
          <p class="detail-sum">${esc(c.summary)}</p>
          <div class="detail-actions">${officialEntry(c)}${saveBtn(c)}${compareBtn(c)}</div>
        </header>
        <div class="detail-body">
          <aside class="detail-aside">
            ${factsBlock(c)}
            <nav class="toc" aria-label="详情目录">${SECTIONS.map(([id,l])=>`<a href="#contest/${encodeURIComponent(c.id)}" data-jump="${id}">${l}</a>`).join('')}</nav>
          </aside>
          <div class="detail-main">
            <section id="sec-schedule" class="dsec"><h2>赛程时间轴</h2>${timeline(c)}</section>
            <section id="sec-prep" class="dsec"><h2>关联课程与备赛</h2>${prepBlock(c)}</section>
            <section id="sec-sjtu" class="dsec"><h2>交大参赛指南</h2>${sjtuBlock(c)}</section>
            <section id="sec-questions" class="dsec"><h2>赛题与答案</h2>${questionsBlock(c)}</section>
            <section id="sec-media" class="dsec"><div class="dsec-head"><h2>相关赛事信息</h2><span class="fine" title="同一平台按已核对作品的播放量、阅读量或赞同数选取">各平台高热内容 · ${h(JT.data.meta.socialChecked)}</span></div>${mediaBlock(c) || '<p class="muted">暂无收录内容。</p>'}</section>
            <section id="sec-words" class="dsec"><h2>赛事资料词频</h2><p class="fine">统计本赛事简介、参赛要求和课程用途中出现的词语，数字为出现次数。</p>
              <div class="wordfreq">${words.map(k=>`<span style="--s:${(k.n/words[0].n).toFixed(3)}">${h(k.word)}<sup>${k.n}</sup></span>`).join('')}</div></section>
            <section id="sec-evidence" class="dsec"><h2>赛事资料</h2>${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}
              <div class="evidence">${c.evidence.map(e => e.linkUnavailable ? `<div class="ev ev-off"><span>${esc(e.title)}<small>当届来源 · 链接暂不可用：${esc(e.linkUnavailable)}</small></span></div>`
                : `<a class="ev" href="${safeUrl(e.url)}" target="_blank" rel="noopener"><span>${esc(e.title)}<small>${esc((e.supports || []).join('、'))} · ${esc(e.accessed)}${e.accessNote?' · '+esc(e.accessNote):''}</small></span>${icon('external',15)}</a>`).join('')}</div>
              <dl class="notes">
                ${r.scope ? `<div><dt>适用范围</dt><dd>${esc(r.scope)}</dd></div>` : ''}
                <div><dt>目录收录</dt><dd>${esc(c.catalogName)} · ${esc(c.level)}。${esc(c.levelNote)}</dd></div>
                <div><dt>官网核查</dt><dd>${officialNotice(c) || '—'}</dd></div>
                <div><dt>年级说明</dt><dd>${esc(c.gradeBasis)}</dd></div>
                <div><dt>课程说明</dt><dd>${esc(c.courseBasis)}</dd></div>
              </dl></section>
          </div>
        </div>
      </article>`;
    },
    mount(root, p) {
      const c = JT.byId(p.id);
      mountPrep(root, c);
      const info = $(root,'#courseInfo');
      root.addEventListener('click', e => {
        const j = e.target.closest('[data-jump]');
        if (j) { e.preventDefault(); document.getElementById(j.dataset.jump)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); return; }
        const b = e.target.closest('[data-course-info]');
        if (!b) return;
        const name = b.dataset.courseInfo, open = b.getAttribute('aria-pressed') !== 'true';
        root.querySelectorAll('[data-course-info]').forEach(x => x.setAttribute('aria-pressed', String(open && x === b)));
        info.hidden = !open;
        if (!open) return;
        const others = JT.all.filter(x => x.id !== c.id && x.courses.includes(name));
        const practice = ED.coursePractice[name];
        info.innerHTML = `${practice ? `<p><b>练习示例</b>${h(practice)}</p>` : ''}${others.length ? `<details class="disclosure" open><summary>同样用到「${h(name)}」的赛事（${others.length}）</summary><ul class="link-list">${others.map(o=>`<li><a href="#contest/${encodeURIComponent(o.id)}"><i class="dot-cat cat-${CAT_KEY[o.category]}"></i>${esc(o.name)}</a></li>`).join('')}</ul></details>` : ''}`;
      });
      // 目录高亮当前区块
      const links = [...root.querySelectorAll('[data-jump]')];
      const io = new IntersectionObserver(entries => {
        for (const en of entries) if (en.isIntersecting) links.forEach(a => a.classList.toggle('active', a.dataset.jump === en.target.id));
      }, {rootMargin:'-20% 0px -70% 0px'});
      SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
      return {destroy: () => io.disconnect()};
    }
  };
})();
