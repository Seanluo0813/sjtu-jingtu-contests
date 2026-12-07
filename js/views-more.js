// 页面：课程匹配、报名与赛程、课程与赛事、年级路线、收藏、竞赛成绩、交大参考、资料来源。
(() => {
  'use strict';
  const {h, esc, link, safeUrl, CAT_KEY, CATEGORIES, STAGE, ED, recommendedYear} = JT;
  const {icon, catTag, compareBtn, sectionHead, miniTrack, awardsRose} = JTC;
  const V = window.JTV;
  const $ = (root, s) => root.querySelector(s);
  const contestLink = c => `<a href="#contest/${encodeURIComponent(c.id)}">${esc(c.name)}</a>`;
  const options = (list, sel='') => list.map(v => `<option value="${h(v)}" ${v===sel?'selected':''}>${h(v)}</option>`).join('');

  // ======================= 多课程匹配 =======================
  V.learningMatch = {
    title: () => '多课程匹配 · 竞途',
    render() {
      return `${sectionHead('MATCH / 课程匹配','我的课程匹配')}
        <div class="match">
          <section class="card match-in" aria-labelledby="mIn"><h2 id="mIn">已学课程</h2>
            <label class="field-search">${icon('search',16)}<input id="mQuery" type="search" placeholder="查找课程" autocomplete="off" aria-label="查找已学课程"></label>
            <div class="chips match-options" id="mOptions" role="group" aria-label="课程选项"></div>
            <div class="match-selected"><div class="row-between"><h3>已选中 <span id="mCount"></span></h3><button type="button" class="btn btn-ghost btn-sm" id="mClear">清空选择</button></div><div class="chips" id="mChips"></div></div>
          </section>
          <section class="match-out" aria-labelledby="mOut">
            <div class="row-between"><h2 id="mOut">赛事匹配结果</h2><select id="mCat" aria-label="匹配结果的竞赛方向"><option value="">全部方向</option>${options(CATEGORIES)}</select></div>
            <div class="prefs card" id="mPrefs"></div>
            <p class="status-line" id="mStatus" role="status"></p>
            <div id="mResults" class="match-results"></div>
          </section>
        </div>`;
    },
    mount(root) {
      const counts = new Map();
      for (const c of JT.all) for (const n of new Set(c.courses)) counts.set(n, (counts.get(n) || 0) + 1);
      const courses = [...counts.keys()].sort((a,b) => counts.get(b)-counts.get(a) || a.localeCompare(b,'zh-CN'));
      const selected = new Set((JT.store.get('jingtu.match.courses.v1', []) || []).filter(n => counts.has(n)));
      const pref = JT.store.get('jingtu.match.preferences.v1', {}) || {};
      const goals = new Set(ED.goalLabels.filter(g => Array.isArray(pref.goals) && pref.goals.includes(g)));
      let experience = ED.experienceLabels.includes(pref.experience) ? pref.experience : '';
      const q = $(root,'#mQuery'), opts = $(root,'#mOptions'), chips = $(root,'#mChips'), results = $(root,'#mResults'), cat = $(root,'#mCat'), prefs = $(root,'#mPrefs');

      const scoredGoals = () => [...goals].filter(g => g !== '保研加分');
      const prefActive = () => Boolean(experience || scoredGoals().length);
      function score(c, hits, total, usesCourses) {
        const targets = scoredGoals(), projects = ['数据智能','硬件系统','工程开发'].includes(c.category);
        const fits = {'就业作品集':projects,'算法提升':c.category==='算法编程','硬件实践':c.category==='硬件系统','团队协作':c.teamFormat.includes('团队')};
        const goalFit = targets.length ? targets.filter(g=>fits[g]).length/targets.length : 0;
        const expFit = experience==='新手' ? JT.matchesBeginner(c) : experience==='有课程项目' ? projects : experience==='有参赛经验';
        const weight = (usesCourses?60:0)+(targets.length?25:0)+(experience?15:0);
        return weight ? Math.round(100*((usesCourses && total?hits/total*60:0)+goalFit*25+Number(expFit)*15)/weight) : 0;
      }
      const group = (legend, values, attr) => `<fieldset><legend>${legend}</legend><div class="chips">${values.map(v=>`<button type="button" class="chip-btn" data-${attr}="${h(v)}" aria-pressed="false">${h(v)}</button>`).join('')}</div></fieldset>`;
      prefs.innerHTML = group('参赛目标', ED.goalLabels, 'goal') + group('参赛经验', ED.experienceLabels, 'exp')
        + `<p class="fine" data-policy hidden>推免条件以毕业届次和所在学院为准。 ${link(JT.school.schoolPolicy,'2027 届校级通知')} · ${link(JT.school.collegePolicy,'计算机学院办法')}</p>`
        + `<p class="fine" data-method hidden>${h(ED.scoreMethod)}</p>`;
      function drawPrefs() {
        prefs.querySelectorAll('[data-goal]').forEach(b => b.setAttribute('aria-pressed', String(goals.has(b.dataset.goal))));
        prefs.querySelectorAll('[data-exp]').forEach(b => b.setAttribute('aria-pressed', String(experience === b.dataset.exp)));
        $(prefs,'[data-policy]').hidden = !goals.has('保研加分');
        $(prefs,'[data-method]').hidden = !prefActive();
      }
      function drawOptions() {
        const s = q.value.trim().toLocaleLowerCase();
        const matched = courses.filter(n => n.toLocaleLowerCase().includes(s)), names = matched.filter(n => !selected.has(n));
        opts.innerHTML = names.length ? names.map(n=>`<button type="button" class="chip-btn" data-add="${h(n)}">${h(n)} <small>${counts.get(n)}</small></button>`).join('')
          : `<p class="muted">${matched.length ? (s ? '匹配的课程均已选中。' : '全部课程均已选中。') : '没有找到这门课，试试缩短关键词。'}</p>`;
        $(root,'#mCount').textContent = selected.size + ' 门';
        $(root,'#mClear').disabled = !selected.size;
        chips.innerHTML = [...selected].map(n => `<button type="button" class="chip chip-x on" data-remove="${h(n)}" aria-label="移除已选课程${h(n)}">${h(n)} ×</button>`).join('') || '<p class="muted">从上方点选课程，或使用常见课程组合。</p>';
      }
      function drawResults() {
        let html = '';
        if (!selected.size) {
          const presets = ED.coursePresets.filter(g => g.every(n => counts.has(n)));
          html += `<div class="presets"><h4>常见课程组合</h4>${presets.map((g,i)=>`<button type="button" class="btn btn-sm" data-preset="${i}">${g.map(h).join(' + ')}</button>`).join('')}</div>`;
        }
        const usePref = prefActive(), starter = !selected.size && !usePref;
        const ranking = JT.all.filter(c => !cat.value || c.category === cat.value).map(c => {
          const related = [...new Set(c.courses)], hits = related.filter(n => selected.has(n));
          return {c, total:related.length, hits, missing:related.filter(n=>!selected.has(n)), rec: usePref ? score(c,hits.length,related.length,selected.size>0) : null};
        }).filter(r => starter ? JT.matchesBeginner(r.c) : r.hits.length || r.rec > 0).sort((a,b) =>
          (b.rec ?? 0)-(a.rec ?? 0) || b.hits.length/b.total-a.hits.length/a.total || b.hits.length-a.hits.length || a.c.name.localeCompare(b.c.name,'zh-CN'));
        const shown = selected.size ? ranking : ranking.slice(0,6);
        const st = $(root,'#mStatus');
        if (!shown.length) st.textContent = '这个方向没有匹配赛事，试试换个方向或再选一门课。';
        else if (starter) { st.textContent = '可从常见课程组合或下方的新手赛事开始。'; html += '<h4 class="sub-h">新手起步赛事</h4>'; }
        else if (usePref) st.textContent = `按已选条件推荐 ${shown.length} 项赛事，按推荐分排序。`;
        else st.textContent = `匹配 ${shown.length} 项，按已学课程占该赛事关联课程的比例排序。`;
        html += shown.map(r => `<article class="mres cat-${CAT_KEY[r.c.category]}-edge">
          <div class="mres-top"><div>${catTag(r.c)}<h3>${contestLink(r.c)}</h3></div>${r.rec !== null ? `<span class="score" title="推荐分"><b>${r.rec}</b><small>/ 100</small></span>` : ''}</div>
          ${selected.size ? `<div class="mres-cover"><span class="meter"><i style="width:${100*r.hits.length/r.total}%"></i></span><span class="fine" aria-label="关联的 ${r.total} 门课程中已选 ${r.hits.length} 门">${r.hits.length} / ${r.total} 门</span></div>
            <p>${r.hits.length ? `<b>已覆盖</b>${r.hits.map(h).join('、')}` : '符合参赛偏好，已选课程尚未覆盖这项赛事。'}</p>` : ''}
          <p>${r.missing.length ? `<b>${starter?'起步课程':'可补充'}</b>${r.missing.map(h).join('、')}` : '<b>下一步</b>打开详情，从第一项练习开始。'}</p>
          <div class="mres-foot">${compareBtn(r.c,'btn btn-ghost btn-sm')}</div></article>`).join('');
        results.innerHTML = html;
      }
      const persist = () => { JT.store.set('jingtu.match.courses.v1', [...selected]); };
      const all = () => { drawOptions(); drawPrefs(); drawResults(); };
      q.addEventListener('input', drawOptions);
      cat.addEventListener('change', drawResults);
      $(root,'#mClear').addEventListener('click', () => { selected.clear(); persist(); all(); q.focus(); });
      root.addEventListener('click', e => {
        const t = e.target.closest('[data-add],[data-remove],[data-preset],[data-goal],[data-exp]');
        if (!t) return;
        const d = t.dataset, keyboard = e.detail === 0;
        if (d.add || d.remove) {
          const box = d.add ? opts : chips, index = [...box.querySelectorAll('button')].indexOf(t);
          if (d.add) selected.add(d.add); else selected.delete(d.remove);
          persist(); all();
          const rest = box.querySelectorAll('button');
          const next = rest[Math.min(index, rest.length - 1)] || (d.add ? chips.lastElementChild : q);
          if (keyboard && next?.focus) next.focus();
          return;
        }
        else if (d.preset) ED.coursePresets[Number(d.preset)].forEach(n => selected.add(n));
        else {
          if (d.goal) { if (goals.has(d.goal)) goals.delete(d.goal); else goals.add(d.goal); }
          else if (d.exp) experience = experience === d.exp ? '' : d.exp;
          JT.store.set('jingtu.match.preferences.v1', {goals:[...goals], experience});
        }
        persist(); all();
      });
      all();
      return {onCompare: drawResults};
    }
  };

  // ======================= 报名与赛程 =======================
  const cal = {mode:'registration', year:null, month:null};
  function calendarEntries(c) {
    if (cal.mode === 'competition') return (c.competitionDates || []).map(d => ({...d, contest:c}));
    const r = c.registration;
    return [r, ...(r.additionalWindows || [])].filter(w => w.start || w.end)
      .map(w => ({contest:c, start:w.start, end:w.end, label:[r.edition, w.label].filter(Boolean).join(' · ')}));
  }
  V.calendar = {
    title: () => '报名与赛程 · 竞途',
    render() {
      return `${sectionHead('02 / CALENDAR','报名与比赛日历',`<div class="row-gap"><div class="seg" role="group" aria-label="日历内容"><button type="button" data-mode="registration">报名时间</button><button type="button" data-mode="competition">比赛时间</button></div><select id="calYear" aria-label="报名参考届次"></select></div>`)}
        <p id="calFilterNote" class="note" hidden></p>
        <section class="card"><div class="row-between"><h2 class="h-sm">月份分布</h2><div class="row-gap"><span class="fine">颜色越深，当月赛事越多</span><button type="button" class="btn btn-ghost btn-sm" id="calAll">全年</button></div></div><div class="months" id="calMonths" aria-label="按月查看赛事日期"></div></section>
        <section class="card"><div class="row-between"><h2 class="h-sm">全年赛程甘特图</h2><div class="legend"><span><i class="k-registration"></i>报名</span><span><i class="k-submission"></i>提交</span><span><i class="k-competition"></i>比赛 / 决赛 / 答辩</span><span><i class="k-milestone"></i>其他节点</span></div></div><div id="gantt" class="gantt"></div></section>
        <section class="card"><div id="calList"></div></section>`;
    },
    mount(root) {
      const draw = () => {
        const competition = cal.mode === 'competition', list = JT.filtered();
        const years = [...new Set(JT.all.flatMap(calendarEntries).flatMap(r => [r.start, r.end].filter(Boolean).map(d => Number(d.slice(0,4)))))].sort((a,b)=>b-a);
        if (!years.length) years.push(JT.data.meta.referenceYear);
        if (!years.includes(cal.year)) cal.year = years[0];
        $(root,'#calYear').innerHTML = years.map(y => `<option value="${y}" ${y===cal.year?'selected':''}>${y} 年日期记录</option>`).join('');
        root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === cal.mode)));
        const note = $(root,'#calFilterNote');
        note.hidden = !JT.filtersActive();
        note.innerHTML = `日历跟随赛事目录的当前筛选（${list.length} / ${JT.all.length} 项）。<button type="button" class="textlink" data-reset-filters>清除筛选</button>`;
        const entries = list.flatMap(calendarEntries);
        const matches = (r, m) => { const p = m ? `${cal.year}-${String(m).padStart(2,'0')}` : String(cal.year); const s = r.start || r.end, e = r.end || r.start; return s.slice(0,p.length) <= p && e.slice(0,p.length) >= p; };
        const cc = rows => new Set(rows.map(r => r.contest.id)).size;
        const mc = Array.from({length:12}, (_,i) => cc(entries.filter(r => matches(r,i+1)))), peak = Math.max(1,...mc);
        $(root,'#calMonths').innerHTML = mc.map((n,i) => `<button type="button" class="month${cal.month===i+1?' on':''}${n?' has':''}${n/peak>=.55?' dark':''}" style="--a:${(n/peak).toFixed(3)}" data-month="${i+1}" aria-pressed="${cal.month===i+1}"><span>${String(i+1).padStart(2,'0')} 月</span><b>${n}</b><small>${n?(competition?'项比赛':'项报名'):''}</small></button>`).join('');
        $(root,'#calAll').textContent = cal.month ? '查看全年' : '全年';
        // 甘特图：所有已收录赛程节点
        const y0 = Date.parse(cal.year+'-01-01'), y1 = Date.parse((cal.year+1)+'-01-01');
        const pos = d => Math.max(0, Math.min(100, (Date.parse(d) - y0) / (y1 - y0) * 100));
        const rows = list.map(c => ({c, st: JT.schedule(c).filter(s => !s.notApplicable && (s.start||s.end) && (s.start||s.end).slice(0,4) <= String(cal.year) && (s.end||s.start).slice(0,4) >= String(cal.year))}))
          .filter(r => r.st.length).sort((a,b) => (a.st[0].start||a.st[0].end).localeCompare(b.st[0].start||b.st[0].end));
        const t = JT.today(), showToday = t.startsWith(String(cal.year));
        const kindClass = k => ['registration','submission'].includes(k) ? k : ['competition','final','defense'].includes(k) ? 'competition' : 'milestone';
        $(root,'#gantt').innerHTML = rows.length ? `<div class="g-head"><span></span><div class="g-months">${Array.from({length:12},(_,i)=>`<span class="${cal.month===i+1?'on':''}">${i+1}月</span>`).join('')}</div></div>
          ${rows.map(({c,st}) => `<div class="g-row"><a href="#contest/${encodeURIComponent(c.id)}" class="g-name"><i class="dot-cat cat-${CAT_KEY[c.category]}"></i>${esc(c.name)}</a><div class="g-track">${cal.month?`<b class="g-mon" style="left:${(cal.month-1)/12*100}%"></b>`:''}${st.map(s => {
            const a = pos(s.start||s.end), b = pos(s.end||s.start);
            return `<i class="g-bar k-${kindClass(s.kind)}${a===b?' pt':''}" style="left:${a}%;width:${Math.max(0,b-a)}%" title="${h(s.label+' · '+JT.range(s))}"></i>`;
          }).join('')}${showToday?`<em class="g-today" style="left:${pos(t)}%"></em>`:''}</div></div>`).join('')}
          ${showToday ? `<p class="fine g-foot"><em class="g-today-key"></em>今天 ${t}</p>` : ''}` : '<p class="muted">当前筛选下这一年没有赛程记录。</p>';
        // 列表
        const shown = entries.filter(r => matches(r, cal.month)).sort((a,b) => (a.start||a.end).localeCompare(b.start||b.end));
        $(root,'#calList').innerHTML = `<div class="row-between cal-cap"><h2 class="h-sm">${cal.year} 年${cal.month?' '+cal.month+' 月':''} · ${cc(shown)} 项赛事</h2><span class="fine">当前筛选中，${cc(entries)} 项有${competition?'比赛日期':'报名日期'}记录</span></div>`
          + (shown.length ? `<ol class="cal-list">${shown.map(({contest:c,start,end,label,sourceUrl}) => {
            const dl = competition ? '比赛日期' : start && end ? '报名窗口' : end ? '报名截止' : '报名开始';
            const dd = start && end && start!==end ? `${start} 至 ${end}` : start || end;
            return `<li><div class="cal-date"><small>${dl}</small><b>${h(dd)}</b></div><div class="cal-name"><strong>${esc(c.name)}</strong><small>${esc(label)}</small></div><div class="cal-act">${sourceUrl?link(sourceUrl,'赛程来源'):''}<a href="#contest/${encodeURIComponent(c.id)}">赛事详情 →</a></div></li>`;
          }).join('')}</ol>` : '<p class="muted">这段时间没有日期记录，可切换月份或查看全年。</p>');
      };
      $(root,'#calYear').addEventListener('change', e => { cal.year = Number(e.target.value); cal.month = null; draw(); });
      $(root,'#calAll').addEventListener('click', () => { cal.month = null; draw(); });
      root.addEventListener('click', e => {
        const m = e.target.closest('[data-month]'), md = e.target.closest('[data-mode]');
        if (m) { const v = Number(m.dataset.month); cal.month = cal.month === v ? null : v; draw(); }
        if (md && cal.mode !== md.dataset.mode) { cal.mode = md.dataset.mode; cal.month = null; draw(); }
        if (e.target.closest('[data-reset-filters]')) { JT.clearFilters(); draw(); }
      });
      draw();
    }
  };

  // ======================= 课程与赛事 =======================
  let companion = '';
  V.analysis = {
    title: p => ({cloud:'课程与赛事', bars:'课程柱图', matrix:'课程关联图'}[p.view] || '课程与赛事') + ' · 竞途',
    render(p) {
      const view = p.view || 'cloud';
      const tabs = [['cloud','#analysis','课程云图'],['bars','#courseRank','课程柱图'],['matrix','#courseMatrix','关联图']];
      return `${sectionHead('03 / OBSERVE','课程与赛事分布',`<span class="muted" id="anNote">${view==='matrix' ? `${JT.allCourses.length} 门课程 · 全部 ${JT.all.length} 项赛事` : '统计随赛事目录筛选更新'}</span>`)}
        <div class="row-between"><h2 class="h-sm">从课程走向赛场</h2><nav class="seg" aria-label="课程与赛事视图">${tabs.map(([v,href,l])=>`<a href="${href}" aria-current="${v===view?'page':'false'}">${l}</a>`).join('')}</nav></div>
        <div id="anBody" class="an-body"></div>`;
    },
    mount(root, p) {
      const view = p.view || 'cloud', body = $(root,'#anBody');
      if (view === 'matrix') return mountRelations(body);
      const draw = () => {
        const list = JT.filtered(), entries = Object.entries(JT.count(list,'courses')).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],'zh-CN'));
        const course = JT.filters.course;
        if (view === 'bars') {
          const peak = entries[0]?.[1] || 1;
          body.innerHTML = entries.length ? `<div class="bars">${entries.map(([n,k],i)=>`<button type="button" class="bar-row" data-bar-course="${h(n)}" style="--i:${i}" aria-label="${h(n)}：${k}项关联赛事，点击筛选"><span>${h(n)}</span><span class="bar-track" aria-hidden="true"><i style="width:${k/peak*100}%"></i></span><b>${k} 项</b></button>`).join('')}</div>` : '<p class="muted">暂无课程关联</p>';
          return;
        }
        // 云图：中心大、四周小
        const others = entries.filter(([n]) => n !== course), peak = Math.max(1,...others.map(([,k])=>k));
        const ordered = []; entries.forEach((e,i) => i % 2 ? ordered.push(e) : ordered.unshift(e));
        const paired = companion ? list.filter(c => c.courses.includes(companion)) : [];
        if (!paired.length) companion = '';
        body.innerHTML = `${course ? `<section class="drill card"><div class="row-between"><div><p class="eyebrow-sm">关联课程云图</p><h3>${h(course)}</h3></div><div class="row-gap"><a class="btn btn-sm" href="#explore">查看 ${list.length} 项匹配赛事</a><button type="button" class="btn btn-ghost btn-sm" data-cloud-back>返回总云图</button></div></div>
            <p class="fine">点另一门课，查看哪些课程与它用于同一项赛事。</p>
            ${companion ? `<div class="pair"><h4>${h(course)} × ${h(companion)} · ${paired.length} 项赛事</h4><ul class="link-list">${paired.map(c=>`<li>${contestLink(c)}</li>`).join('')}</ul></div>` : ''}</section>` : ''}
          <div class="cloud${course?' focused':''}" role="group" aria-label="课程云图，点选课程查看关联">${ordered.length ? ordered.map(([n,k]) => n === course
            ? `<span class="word focus" aria-label="当前课程：${h(n)}，${k}项赛事">${h(n)}<sup>${k}</sup></span>`
            : `<button type="button" class="word" data-word="${h(n)}" style="--w:${(k/peak).toFixed(3)}" title="${h(n)} · ${k}项关联赛事" aria-label="${h(n)}：${k}项关联赛事，展开这门课的云图">${h(n)}<sup>${k}</sup></button>`).join('')
            : `<p class="muted">${course ? '当前筛选下没有共同出现的其他课程' : '暂无课程关联'}</p>`}</div>`;
      };
      body.addEventListener('click', e => {
        const w = e.target.closest('[data-word]'), b = e.target.closest('[data-bar-course]');
        if (w) { const prev = JT.filters.course; companion = prev; JT.filters.course = w.dataset.word; draw(); }
        else if (e.target.closest('[data-cloud-back]')) { JT.filters.course = ''; companion = ''; draw(); }
        else if (b) { companion = ''; JT.filters.course = b.dataset.barCourse; location.hash = '#explore'; }
      });
      draw();
    }
  };

  function mountRelations(panel) {
    const contests = JT.all, names = JT.allCourses, practice = ED.coursePractice;
    const byCourse = new Map(names.map(n => [n, contests.filter(c => c.courses.includes(n))]));
    const courses = [...names].sort((a,b) => byCourse.get(b).length-byCourse.get(a).length || a.localeCompare(b,'zh-CN'));
    let mode = 'course';
    const focus = {course:courses[0], contest:contests[0]?.id};
    panel.innerHTML = `<div class="rel-bar"><div class="seg" role="group" aria-label="关联图查询方向"><button type="button" data-rel-mode="course">从课程看赛事</button><button type="button" data-rel-mode="contest">从赛事看课程</button></div>
        <label class="row-gap">查看对象 <select id="relFocus"></select></label></div>
      <div class="rel card"><svg class="rel-edges" aria-hidden="true" focusable="false"></svg>
        <div class="rel-origin" tabindex="-1"><span class="rel-kind"></span><h3 class="rel-name"></h3><p class="rel-count" role="status"></p><a class="textlink rel-detail">查看赛事详情 →</a><span class="port"></span></div>
        <ul class="rel-list"></ul></div>
      <p class="note rel-note" hidden><strong>课程练习</strong> <span></span></p>`;
    const $p = s => panel.querySelector(s), svg = $p('.rel-edges'), origin = $p('.rel-origin'), list = $p('.rel-list'), select = $p('#relFocus');
    function edges() {
      const box = svg.getBoundingClientRect(); if (!box.width) return;
      const ctr = el => { const b = el.getBoundingClientRect(); return {x:b.left+b.width/2-box.left, y:b.top+b.height/2-box.top}; };
      const s = ctr($p('.rel-origin .port'));
      const stacked = getComputedStyle($p('.rel')).gridTemplateColumns.trim().split(/\s+/).length === 1;
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = [...list.querySelectorAll('button')].map(b => {
        const e = ctr(b.querySelector('.port')), mid = (s.x+e.x)/2;
        const d = stacked ? `M ${s.x} ${s.y} V ${e.y-8} Q ${s.x} ${e.y} ${s.x+8} ${e.y} H ${e.x}` : `M ${s.x} ${s.y} C ${mid} ${s.y} ${mid} ${e.y} ${e.x} ${e.y}`;
        return `<path d="${d}" data-edge="${h(b.dataset.relTarget)}"/>`;
      }).join('');
    }
    function draw() {
      const fromCourse = mode === 'course', key = focus[mode], c = JT.byId(key);
      const name = fromCourse ? key : c.name;
      const peers = fromCourse ? byCourse.get(key).map(x => ({v:x.id, n:x.name, m:x.category, k:CAT_KEY[x.category]})) : [...new Set(c.courses)].map(n => ({v:n, n, m:`${byCourse.get(n)?.length || 0} 项赛事`}));
      panel.querySelectorAll('[data-rel-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.relMode === mode)));
      if (select.dataset.mode !== mode) { select.innerHTML = fromCourse ? courses.map(n=>`<option value="${h(n)}">${h(n)}（${byCourse.get(n).length}）</option>`).join('') : contests.map(x=>`<option value="${h(x.id)}">${esc(x.name)}</option>`).join(''); select.dataset.mode = mode; }
      select.value = key;
      $p('.rel-kind').textContent = fromCourse ? '课程' : c.category + ' · 赛事';
      $p('.rel-name').textContent = name;
      $p('.rel-count').textContent = fromCourse ? `关联 ${peers.length} 项赛事` : `关联 ${peers.length} 门课程`;
      const det = $p('.rel-detail'); det.hidden = fromCourse; if (!fromCourse) det.href = '#contest/' + encodeURIComponent(key);
      list.setAttribute('aria-label', name + (fromCourse ? '关联的赛事' : '关联的课程'));
      list.innerHTML = peers.map(p => `<li><button type="button" data-rel-target="${h(p.v)}" aria-label="${h(p.n)}${fromCourse?'，查看关联课程':'，查看关联赛事'}"><span class="port"></span>${p.k?`<i class="dot-cat cat-${p.k}"></i>`:''}<span>${h(p.n)}</span><small>${h(p.m)}</small></button></li>`).join('');
      const note = $p('.rel-note'); note.hidden = !fromCourse || !practice[key]; note.lastElementChild.textContent = fromCourse ? practice[key] || '' : '';
      requestAnimationFrame(edges);
    }
    panel.addEventListener('click', e => {
      const m = e.target.closest('[data-rel-mode]');
      if (m && m.dataset.relMode !== mode) { mode = m.dataset.relMode; draw(); }
      const n = e.target.closest('[data-rel-target]');
      if (n) { mode = mode === 'course' ? 'contest' : 'course'; focus[mode] = n.dataset.relTarget; draw(); origin.focus({preventScroll:true}); if (origin.getBoundingClientRect().top < 0) origin.scrollIntoView({block:'center'}); }
    });
    const hl = t => { $p('.rel').classList.toggle('hovering', Boolean(t)); svg.querySelectorAll('path').forEach(p => p.classList.toggle('on', Boolean(t) && p.dataset.edge === t)); };
    list.addEventListener('pointerover', e => { const n = e.target.closest('[data-rel-target]'); if (n) hl(n.dataset.relTarget); });
    list.addEventListener('pointerleave', () => hl(''));
    list.addEventListener('focusin', e => { const n = e.target.closest('[data-rel-target]'); if (n) hl(n.dataset.relTarget); });
    list.addEventListener('focusout', () => hl(''));
    select.addEventListener('change', () => { focus[mode] = select.value; draw(); });
    const ro = new ResizeObserver(() => edges()); ro.observe($p('.rel'));
    draw();
    return {destroy: () => ro.disconnect()};
  }

  // ======================= 年级路线 =======================
  const route = {grade:1, category:'', course:''};
  V.gradeRoutes = {
    title: () => '年级路线 · 竞途',
    render() {
      return `${sectionHead('ROUTE / 年级路线','按年级规划备赛路线')}<p class="lead">选择年级、方向和已学课程，查看匹配的赛事与备赛建议。</p>
        <div class="grade-steps" role="group" aria-label="选择年级">${ED.gradePlans.map((g,i)=>`<button type="button" data-grade="${i+1}"><span>0${i+1}</span><strong>${g.name}</strong><small>${h(g.goal)}</small></button>`).join('')}</div>
        <div id="routeGoal" class="route-goal card"></div>
        <div class="filterbar"><label class="field">感兴趣的方向<select id="rCat"><option value="">全部方向</option>${options(CATEGORIES, route.category)}</select></label><label class="field">已学课程<select id="rCourse"><option value="">全部课程</option>${options(JT.allCourses, route.course)}</select></label></div>
        <p id="rPractice" class="note" hidden></p><p id="rCount" class="status-line" role="status"></p><div id="rResults"></div>`;
    },
    mount(root) {
      const draw = () => {
        const g = ED.gradePlans[route.grade-1], cat = route.category, course = route.course;
        const stageMatches = c => c.courses.filter(n => g.focus.includes(n)).length;
        const matches = JT.all.filter(c => c.grades.includes(route.grade) && (!cat || c.category===cat) && (!course || c.courses.includes(course)));
        matches.sort((a,b) => Number(recommendedYear(b)===route.grade)-Number(recommendedYear(a)===route.grade) || stageMatches(b)-stageMatches(a) || a.catalogNumber-b.catalogNumber);
        root.querySelectorAll('[data-grade]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.grade) === route.grade)));
        $(root,'#routeGoal').innerHTML = `<div><p class="eyebrow-sm">${g.name} · 阶段目标</p><h3>${h(g.goal)}</h3></div><ol class="route-steps">${g.steps.map(s=>`<li>${h(s)}</li>`).join('')}</ol><p class="fine">本阶段关注课程：${g.focus.map(h).join('、')}</p>`;
        $(root,'#rCount').textContent = matches.length ? `匹配 ${matches.length} 项 · 优先推荐适合本年级起步的赛事，同组按本阶段相关课程数排序` : '没有匹配赛事，试试选择「全部方向」或「全部课程」。';
        const pr = ED.coursePractice[course], pe = $(root,'#rPractice');
        pe.hidden = !pr; pe.textContent = pr ? `${course}练习示例：${pr}` : '';
        const cards = matches.map(c => {
          const rel = course ? [course] : c.courses.filter(k => g.focus.includes(k));
          const reason = course ? `关联课程：${esc(course)}。赛事简介：${esc(c.summary)}` : rel.length ? `与本阶段课程相关：${rel.map(esc).join('、')}` : `适合${g.name}，可从${esc(c.courses[0])}入手`;
          return `<article class="rcard cat-${CAT_KEY[c.category]}-edge"><p class="fine">${esc(c.category)} · ${esc(c.teamFormat)}${recommendedYear(c)===route.grade?' · <b class="hl">本年级起步</b>':''}</p><h4>${contestLink(c)}</h4><p>${reason}</p><div class="rcard-win"><b>${c.registration.year} 届报名记录</b><span>${esc(c.registration.windowText)}</span></div></article>`;
        });
        $(root,'#rResults').innerHTML = cards.length ? `<div class="card-grid">${cards.slice(0,3).join('')}</div>${cards.length>3?`<details class="disclosure"><summary>查看其余 ${cards.length-3} 项</summary><div class="card-grid">${cards.slice(3).join('')}</div></details>`:''}` : '';
      };
      root.addEventListener('click', e => { const b = e.target.closest('[data-grade]'); if (b) { route.grade = Number(b.dataset.grade); draw(); } });
      $(root,'#rCat').addEventListener('change', e => { route.category = e.target.value; draw(); });
      $(root,'#rCourse').addEventListener('change', e => { route.course = e.target.value; draw(); });
      draw();
    }
  };

  // ======================= 我的收藏 =======================
  V.savedContests = {
    title: () => '我的收藏与对比 · 竞途',
    render() {
      return `${sectionHead('SAVED / 收藏','我的收藏',`<button type="button" class="btn" data-open-compare ${JT.compare.length?'':'disabled'}>${icon('compare',16)} 查看对比 <span class="count-dot">${JT.compare.length}</span></button>`)}
        <div class="filterbar" id="sTools"><label class="field-search grow">${icon('search',16)}<input type="search" id="sQuery" placeholder="在收藏中搜索：赛事名称或课程" autocomplete="off" aria-label="在收藏中搜索"></label><label class="field">按方向筛选<select id="sCat"><option value="">全部方向</option>${options(CATEGORIES)}</select></label></div>
        <p id="sCount" class="status-line" role="status"></p><div id="sResults"></div>`;
    },
    mount(root) {
      const draw = () => {
        const q = $(root,'#sQuery').value.trim().toLowerCase(), cat = $(root,'#sCat').value;
        const col = JT.all.filter(c => JT.saved.has(c.id));
        const m = col.filter(c => (!cat || c.category===cat) && (!q || [c.name,...c.courses].join(' ').toLowerCase().includes(q)));
        $(root,'#sTools').hidden = !col.length;
        $(root,'#sCount').textContent = col.length ? `显示 ${m.length} / ${col.length} 项收藏` : '在赛事详情点击「收藏」，即可在这里按方向整理和比较赛事。';
        const btn = $(root,'[data-open-compare]'); btn.disabled = !JT.compare.length; btn.querySelector('.count-dot').textContent = JT.compare.length;
        $(root,'#sResults').innerHTML = CATEGORIES.map(cg => {
          const items = m.filter(c => c.category === cg);
          if (!items.length) return '';
          return `<section class="saved-group"><h3><i class="dot-cat cat-${CAT_KEY[cg]}"></i>${h(cg)} <small>${items.length}</small></h3>${items.map(c => `<div class="saved-row"><div class="saved-main">${contestLink(c)}<small>${c.courses.map(esc).join('、')}</small></div>${miniTrack(c)}<div class="row-gap">${compareBtn(c,'btn btn-ghost btn-sm')}<button type="button" class="icon-btn" data-save="${h(c.id)}" aria-label="取消收藏">${icon('close',15)}</button></div></div>`).join('')}</section>`;
        }).join('') || (col.length ? `<p class="empty-inline">没有匹配的收藏。<button type="button" class="btn btn-sm" id="sClear">清除筛选</button></p>` : `<div class="empty"><span class="empty-icon">${icon('star',28)}</span><h3>还没有收藏</h3><p>浏览赛事，点击 ☆ 收藏，之后在这里整理、查看日程和发起对比。</p><a class="btn btn-primary" href="#explore">去赛事探索</a></div>`);
      };
      $(root,'#sQuery').addEventListener('input', draw);
      $(root,'#sCat').addEventListener('change', draw);
      root.addEventListener('click', e => { if (e.target.closest('#sClear')) { $(root,'#sQuery').value=''; $(root,'#sCat').value=''; draw(); $(root,'#sQuery').focus(); } });
      draw();
      return {onSaved: draw, onCompare: draw};
    }
  };

  // ======================= 竞赛成绩 =======================
  V.participation = {
    title: () => '全国竞赛成绩发布 · 竞途',
    render() {
      const P = ED.participation;
      return `${sectionHead('RESULTS / 成绩','全国竞赛成绩发布',`<span class="muted">${h(P.period)}</span>`)}
        <div class="news">${P.articles.map(a => { const c = JT.byId(a.contestId); return `<article class="card news-item"><h2>${h(a.title)}</h2><p class="news-lead"><strong>${h(a.lead[0])}</strong>${h(a.lead[1])}</p><p>${h(a.body)}</p>
          <div class="news-links">${a.links.map(([l,u])=>`<a class="res-link" href="${safeUrl(u)}" target="_blank" rel="noopener"><span>${h(l)}</span>${icon('external',14)}</a>`).join('')}${c?`<a class="res-link" href="#contest/${encodeURIComponent(c.id)}"><span>查看 2026 届赛事<small>${esc(c.name)}</small></span>${icon('arrow',14)}</a>`:''}</div></article>`; }).join('')}</div>`;
    }
  };

  // ======================= 交大参赛参考 =======================
  let awardYear = null;
  V.sjtuGuide = {
    title: () => '交大参赛参考 · 竞途',
    render() {
      const s = JT.school, recs = s.awards || [], years = [...new Set(recs.map(r=>r.year))].sort((a,b)=>b-a);
      if (!years.includes(awardYear)) awardYear = years[0];
      return `${sectionHead('SJTU / 交大','交大参赛参考')}
        <nav class="link-cards" aria-label="校内参赛与推免政策">${ED.schoolLinks.map(([k,l]) => `<a class="res-link big" href="${safeUrl(s[k])}" target="_blank" rel="noopener"><span>${h(l)}</span>${icon('external',16)}</a>`).join('')}</nav>
        <section class="card"><div class="row-between"><div><h2 class="h-sm">交大历年全国竞赛成绩</h2><p class="fine">收录 ${recs.length} 条公开记录，按年份查看赛事、赛道及团队。</p></div>
          <div class="seg" role="group" aria-label="统计年份">${years.map(y=>`<button type="button" data-year="${y}" aria-pressed="${y===awardYear}">${y}</button>`).join('')}</div></div>
          <div id="rose">${awardsRose(recs, awardYear)}</div></section>
        <p class="fine">资料核对日期：${h(s.checkedAt)}</p>`;
    },
    mount(root) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-year]'); if (!b) return;
        awardYear = Number(b.dataset.year);
        root.querySelectorAll('[data-year]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        $(root,'#rose').innerHTML = awardsRose(JT.school.awards, awardYear);
      });
    }
  };

  // ======================= 资料来源 =======================
  V.sources = {
    title: () => '资料来源与导出 · 竞途',
    render() {
      const m = JT.data.meta, all = JT.all;
      return `<section class="src-hero"><img class="src-mark" src="assets/sjtu-emblem.png" width="2805" height="2806" alt="" aria-hidden="true">
          <p class="eyebrow">04 / EVIDENCE</p><h1>每一个选择，<br>都有据可查。</h1><p class="lead">查阅 2026 届赛事的报名通知、竞赛章程<br>和各赛区的赛程安排。</p>
          <button id="export" class="btn btn-primary btn-lg">${icon('download',17)} 导出当前筛选 CSV <small id="exportN"></small></button></section>
        <div class="src-grid">
          <section class="card"><h2 class="h-sm">资料来源与收录范围</h2>
            <a class="res-link" href="${safeUrl(m.catalogUrl)}" target="_blank" rel="noopener"><span>竞赛目录基准 · ${m.catalogCount || 84} 个母项<small>${h(m.catalogTitle)} · ${h(m.publisher)}</small></span>${icon('external',14)}</a>
            <p>收录 ${all.length} 项 2026 届计算机相关赛事和赛项，对应 ${new Set(all.map(c=>c.catalogNumber)).size} 个目录母项。同一赛事的独立赛项分别列出。</p>
            <p>报名时间和赛制来自当届赛事章程与通知。跨年赛季按实际报名年份查询。</p>
            <p>赛事编号沿用 2023 年目录，归属参照 2024—2025 年资料核对。竞赛方向、关联课程和年级路线由本站整理。A 类认定请查阅本校竞赛目录。</p>
            <div class="src-date">2026 资料核对日期 <strong>${h(m.accessed)}</strong></div>
            <div class="link-stack">
              <a class="res-link" href="sources.md" target="_blank" rel="noopener"><span>查看完整资料清单<small>sources.md · 逐项 2026 来源</small></span>${icon('external',14)}</a>
              <a class="res-link" href="data.json" download><span>下载结构化赛事数据<small>data.json</small></span>${icon('download',14)}</a>
              <a class="res-link" href="official-link-audit.html" target="_blank" rel="noopener"><span>官网核查结果<small>${h(m.officialLinksCheckedAt)} 浏览器实际核查</small></span>${icon('external',14)}</a>
              <a class="res-link" href="catalog-audit.md" target="_blank" rel="noopener"><span>目录筛选记录<small>${m.catalogCount} 项候选的筛选过程</small></span>${icon('external',14)}</a>
              <a class="res-link" href="ranking-source.md" target="_blank" rel="noopener"><span>目录依据<small>ranking-source.md</small></span>${icon('external',14)}</a>
              <a class="res-link" href="assets/ASSET_SOURCES.md" target="_blank" rel="noopener"><span>素材说明<small>图片、校徽与字体来源</small></span>${icon('external',14)}</a>
            </div></section>
          <section class="card"><h2 class="h-sm">收录规则</h2>
            <dl class="policy">
              <div><dt>届次</dt><dd>${h(m.timingPolicy)}</dd></div>
              <div><dt>选题</dt><dd>${h(m.selectionPolicy)}</dd></div>
              <div><dt>官网</dt><dd>${h(m.officialUrlPolicy)}</dd></div>
              <div><dt>编辑</dt><dd>${h(m.editorialPolicy)}</dd></div>
              <div><dt>目录</dt><dd>${h(m.catalogNote)}</dd></div>
              <div><dt>核查</dt><dd>${h(m.researchStatus)}</dd></div>
            </dl>
            <h3 class="h-xs">报名窗口核实情况</h3>
            <div class="windows">${[['complete',m.knownWindowCount],['partial',m.partialWindowCount],['unknown',m.unknownWindowCount]].map(([k,n])=>`<div class="win win-${k}" style="flex:${n}"><b>${n}</b><span>${h(m.statusDefinitions[k])}</span></div>`).join('')}</div>
            <p class="fine">${h(ED.disclaimer)}</p></section>
        </div>`;
    },
    mount(root) {
      const n = () => { $(root,'#exportN').textContent = `（${JT.filtered().length} 项）`; };
      n();
      $(root,'#export').addEventListener('click', () => JT.exportCsv(JT.filtered()));
    }
  };
})();
