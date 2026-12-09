(() => {
  'use strict';
  const data = window.CONTEST_DATA;
  // Admission follows reviewed identity and CS suitability, independently of website availability or edition year.
  const all = data.contests.filter(c => c.catalogVerification?.status === 'reviewed' && c.studentFit?.computing);
  const $ = s => document.querySelector(s);
  const header = $('header');
  const syncHeaderHeight = () => document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  syncHeaderHeight();
  new ResizeObserver(syncHeaderHeight).observe(header);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const grades = v => v.map(n => ['','大一','大二','大三','大四'][n]).join(' / ');
  const ext = '<img src="assets/icons/external.svg" width="14" height="14" alt="">';
  const categories = ['算法编程','数据智能','硬件系统','工程开发','网络安全','综合科创'];
  const byId = id => all.find(c => c.id === id);
  const safeUrl = value => /^https?:\/\//.test(value || '') ? esc(value) : '#explore';
  function officialEntry(c, className = '') {
    if (!c.officialUrl || c.officialLink?.status === 'unavailable') return `<button type="button" class="${esc(className)} official-unavailable" disabled aria-disabled="true">赛事官网暂不可访问</button>`;
    return `<a class="${esc(className)}" href="${safeUrl(c.officialUrl)}" target="_blank" rel="noopener">${esc(c.officialLink?.label || '前往赛事官网')} ${ext}</a>`;
  }
  function sourceCanOpen(c,url) {
    if (!url) return false;
    if ((window.COMPETITION_RESULTS||[]).some(r=>r.contestId===c.id && r.source===url && r.sourceAccess===200)) return true;
    try { return c.officialLink?.status!=='unavailable' || new URL(url).hostname!==new URL(c.officialUrlCandidate).hostname; } catch { return false; }
  }
  function officialNotice(c) {
    const info = c.officialLink;
    if (!info) return '';
    return `<p class="official-note">${esc(info.note)} <span>核查：${esc(info.checkedAt)}</span>${info.reference && !c.officialUrl && sourceCanOpen(c,info.reference.url) ? ` <a href="${safeUrl(info.reference.url)}" target="_blank" rel="noopener">${esc(info.reference.label)}</a>` : ''}</p>`;
  }
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem('jingtu.saved.v1') || '[]').filter(id => byId(id))); } catch {}
  const state = {course:'', search:'', category:'', grade:'', format:'', saved:false, selected:all[0]?.id, compare:[], month:null, year:null};
  let filtered = all;
  let toastTimer;
  let mappingPage=0, mappingKey='';
  const mappingPageSize=8;
  const toast = message => { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2400); };
  const count = (list, field) => list.reduce((result,c) => { for (const value of [].concat(c[field] || [])) result[value] = (result[value] || 0) + 1; return result; }, {});
  function matchParentFilters(c) {
    const text = [c.name,c.catalogName,c.category,c.activityType,c.summary,...c.courses,...(c.tags || []),...(c.searchKeywords || []).map(keyword=>keyword.term)].join(' ').toLowerCase();
    return (!state.search || text.includes(state.search.toLowerCase())) && (!state.category || c.category === state.category) && (!state.grade || c.grades.includes(Number(state.grade))) && (!state.format || c.teamFormat.includes(state.format)) && (!state.saved || saved.has(c.id));
  }
  function match(c) {
    return (!state.course || c.courses.includes(state.course)) && matchParentFilters(c);
  }
  function syncControls() { for (const key of ['search','category','grade','format']) $('#' + key).value = state[key]; $('#savedOnly').checked = state.saved; }
  function clearFilters() { Object.assign(state,{course:'',search:'',category:'',grade:'',format:'',saved:false}); syncControls(); }
  const router = window.JingtuRouter;
  function navigate(id, source) {
    if (byId(id)) router.go('#contest/' + encodeURIComponent(id), source);
  }
  function recommendedYear(c) {
    return c.suggestedStartYear || c.grades[0];
  }
  let wheelCollapsed = false, wheelExpandedId = '', lastRenderedListKey = '';
  function syncViewingStates() {
    const selected = filtered.find(c => c.id === state.selected) || byId(state.selected);
    const pinned = $('#contestList .catalog-pinned');
    if (selected) {
      const selGrade = ["","大一入门","大二进阶","大三实践","大四综合"][recommendedYear(selected)];
      const prevId = pinned.querySelector('.wf-viewing')?.dataset.viewingId;
      pinned.hidden = false;
      pinned.innerHTML = `<div class="wf-viewing${prevId && prevId !== selected.id ? ' is-switching' : ''}" data-viewing-id="${esc(selected.id)}" title="点击在滚轮中居中定位">` +
        `<div class="wf-viewing-top"><span class="wf-viewing-badge"><i aria-hidden="true"></i>正在查看</span>` +
        `<span class="wf-viewing-cat">${esc(selected.category)} · ${selGrade}</span>` +
        `<button type="button" class="wf-viewing-jump" data-catalog-detail="${esc(selected.id)}" aria-controls="detail">详情 ›</button></div>` +
        `<strong class="wf-viewing-title">${esc(selected.name)}</strong></div>`;
    } else {
      pinned.innerHTML = '';
      pinned.hidden = true;
    }
    // Update viewing/saved badges and CTA labels in-place across the wheel & mirrors (no DOM rebuild!)
    for (const card of document.querySelectorAll('#contestList .catalog-cycle-viewport .contest-item')) {
      const id = card.dataset.select || card.dataset.catalogMirrorId;
      if (!id) continue;
      const isViewing = id === state.selected;
      card.classList.toggle('active', isViewing);
      if (isViewing) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
      const cat = card.querySelector('.category-label');
      if (cat) {
        let vTag = cat.querySelector('.wf-viewing-tag');
        if (isViewing && !vTag) {
          vTag = document.createElement('span');
          vTag.className = 'wf-viewing-tag';
          vTag.textContent = '查看中';
          cat.append(vTag);
        } else if (!isViewing && vTag) {
          vTag.remove();
        }
        let sTag = cat.querySelector('.wf-saved-pill');
        const isSaved = saved.has(id);
        if (isSaved && !sTag) {
          sTag = document.createElement('span');
          sTag.className = 'wf-saved-pill';
          sTag.textContent = '已收藏';
          cat.append(sTag);
        } else if (!isSaved && sTag) {
          sTag.remove();
        }
      }
      const cta = card.querySelector('.wf-cta');
      if (cta) {
        cta.innerHTML = (isViewing ? '正在右侧查看 · 定位详情' : '查看此赛事详情') + ' <span aria-hidden="true">→</span>';
      }
    }
  }
  const contestArtworkUrl = contest => 'assets/contest-art/' + encodeURIComponent(contest.id) + '.webp?v=20261208unique';
  function schoolResourceInfo(contest) {
    const item=window.JingtuSchoolResources?.contests?.[contest.id] || {};
    const entries=(item.entries || []).filter(entry=>{
      try { const url=new URL(entry.url); return url.protocol==='https:' && (url.hostname==='sjtu.edu.cn' || url.hostname.endsWith('.sjtu.edu.cn')); }
      catch { return false; }
    });
    return {entries,note:item.note || (entries.length ? '' : '暂未核实到上海交通大学针对本赛项发布的专门通知或报道。')};
  }
  function schoolEvidenceMarkup(contest) {
    const {entries,note}=schoolResourceInfo(contest);
    return `<section class="detail-section evidence-section"><h3>赛事资料 · 上海交通大学</h3>
      ${note?`<p class="detail-note">${esc(note)}</p>`:''}<div class="evidence-list">
      ${entries.length?entries.map(entry=>`<a href="${safeUrl(entry.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(entry.title)}<small>${esc(entry.publisher)} · ${esc(entry.period)} · ${esc(entry.kind)}${entry.accessNote?' · '+esc(entry.accessNote):''}</small></span>${ext}</a>`).join(''):'<div class="evidence-unavailable"><span>交大资料待补充</span></div>'}
      </div></section>`;
  }
  function contestCard(c, index) {
    const viewing = c.id === state.selected;
    const expanded = c.id === wheelExpandedId && !wheelCollapsed;
    const num = String(index + 1).padStart(2, '0');
    const gradeLabel = ["","大一入门","大二进阶","大三实践","大四综合"][recommendedYear(c)];
    const wm = window.JingtuAdvisor.wheelMeta(c);
    const mediaUrl = contestArtworkUrl(c);
    const editionShort = String(c.registration?.edition || '届次待核实').split('·')[0].trim().slice(0, 12);
    const ctaLabel = viewing ? '正在右侧查看 · 定位详情' : '查看此赛事详情';
    return `<div class="contest-item${viewing ? ' active' : ''}${expanded ? ' is-expanded' : ''}"${viewing ? ' aria-current="true"' : ''} data-select="${esc(c.id)}" data-index="${num}" style="--wf-media:url('${mediaUrl}')">` +
      `<span class="wf-riding-badge is-${esc(wm.badgeKind)}"><i aria-hidden="true"></i>${esc(wm.badge)}</span>` +
      `<div class="wf-card-bg" aria-hidden="true"></div>` +
      `<div class="wf-row-head">` +
        `<span class="wf-num" aria-hidden="true">${num}</span>` +
        `<div class="wf-mini-body">` +
          `<div class="wf-tags"><span class="category-label">${esc(c.category)} · ${gradeLabel}${viewing ? '<span class="wf-viewing-tag">查看中</span>' : ''}${saved.has(c.id) ? '<span class="wf-saved-pill">已收藏</span>' : ''}</span><span class="wf-level-pill">${esc(c.level || '榜单内')}</span></div>` +
          `<div class="wf-title-row"><strong class="item-title">${esc(c.name)}</strong><span class="wf-edition">${esc(editionShort)}</span></div>` +
        `</div>` +
      `</div>` +
      `<div class="wf-drawer"><div class="wf-drawer-inner">` +
        `<div class="wf-metrics"><div><span>参赛规模</span><b>${esc(wm.compactTeam)}</b></div><div><span>${esc(wm.deadlineLabel)}</span><b>${esc(wm.deadlineValue)}</b></div><div><span>关联课程</span><b>${wm.courseCount} 门</b></div></div>` +
        `<div class="wf-path"><div class="wf-path-head"><span>备赛路径</span><small>${esc(wm.progressText)}</small></div>${wm.stagesHtml}</div>` +
        `<button type="button" class="wf-cta" data-catalog-detail="${esc(c.id)}" aria-controls="detail">${ctaLabel} <span aria-hidden="true">→</span></button>` +
      `</div></div>` +
    `</div>`;
  }
  window.JingtuCatalogCard = contestCard;
  function renderList() {
    $('#activeCourse').hidden = !state.course;
    $('#clearCourse').textContent = state.course + ' ×';
    $('#resultStatus').innerHTML = `匹配 <b id="listCount">${filtered.length}</b> 项，共收录 ${all.length} 项${state.course ? ' · 关联课程「'+esc(state.course)+'」' : ''}`;
    const rootCount = $('#listRootCount b');
    if (rootCount) rootCount.textContent = String(filtered.length);
    if (!wheelExpandedId || !filtered.some(c => c.id === wheelExpandedId)) {
      wheelExpandedId = filtered.some(c => c.id === state.selected) ? state.selected : (filtered[0]?.id || '');
    }
    const listKey = filtered.map(c => c.id).join('|');
    const rows = $('#contestList .catalog-rows');
    if (listKey === lastRenderedListKey && rows.children.length) {
      // Keep the cyclic wheel DOM intact so switching contests never flickers or resets scroll!
      syncViewingStates();
      return;
    }
    lastRenderedListKey = listKey;
    rows.innerHTML = filtered.length
      ? filtered.map((c, i) => contestCard(c, i)).join('')
      : '<div class="empty-state"><h3>没有匹配的赛事</h3><p>试试减少筛选条件，或换个课程关键词。</p><button class="textbutton" data-reset>重置筛选</button></div>';
    rows.parentElement.hidden = false;
    syncViewingStates();
    window.JingtuContestList.refresh();
  }
  window.JingtuContestList.setAutoFocus?.((id, collapsed = false) => {
    wheelExpandedId = id || '';
    wheelCollapsed = collapsed;
  });
  let detailId;
  function renderDetail() {
    const c = byId(state.selected);
    if (c && detailId === c.id) {
      const save = $('#detail [data-save]'), compare = $('#detail [data-compare]');
      const isSaved = saved.has(c.id), inCompare = state.compare.includes(c.id);
      save.setAttribute('aria-pressed',String(isSaved));
      save.classList.toggle('is-saved',isSaved);
      save.textContent = isSaved ? '★ 已收藏' : '☆ 收藏';
      compare.setAttribute('aria-pressed',String(inCompare));
      compare.textContent = inCompare ? '已加入对比 ✓' : '＋ 加入对比';
      return;
    }
    detailId = c?.id;
    if (!c) { $('#detail').innerHTML = '<div class="empty-state"><span class="empty-icon">⌕</span><h3>暂无赛事详情</h3><p>调整筛选条件后，从赛事列表打开详情。</p></div>'; return; }
    const r = c.registration;
    $('#detail').innerHTML = `<div class="contest-detail-art" aria-hidden="true" style="--contest-art:url('${contestArtworkUrl(c)}')"></div><a class="mobile-catalog-back" href="#explore" data-return-contest="${esc(c.id)}">返回赛事列表</a><div class="detail-heading" data-mark="${esc(c.id.toUpperCase().slice(0,14))}"><div><p class="detail-category">${esc(c.category)} · ${["","大一入门","大二进阶","大三实践","大四综合"][recommendedYear(c)]} <span>CATALOG / ${c.catalogNumber ? String(c.catalogNumber).padStart(2,'0') : '补充项目'}</span></p><h2>${esc(c.name)}</h2></div><button class="savebutton ${saved.has(c.id)?'is-saved':''}" data-save="${esc(c.id)}" aria-pressed="${saved.has(c.id)}">${saved.has(c.id)?'★ 已收藏':'☆ 收藏'}</button></div>
      <div class="badges"><span class="badge">${esc(c.professionalFocus)}</span><span class="badge red">${esc(c.activityType || '竞赛')} · ${esc(c.registration.year || '届次待核实')}</span><span class="badge">${esc(c.teamFormat)}</span><span class="badge">${esc(c.deliveryMode)}</span></div><p class="detail-summary">${esc(c.summary)}</p>
      <p class="detail-note student-fit"><strong>计算机学生参与方向：</strong>${esc(c.studentFit?.note || '算法、软件与信息技术相关任务')}</p><div class="detail-actions">${officialEntry(c, 'primary')}<button class="secondary" data-compare="${esc(c.id)}" aria-pressed="${state.compare.includes(c.id)}">${state.compare.includes(c.id)?'已加入对比 ✓':'＋ 加入对比'}</button></div>${officialNotice(c)}
      <div class="info-grid"><div class="info-card"><span>报名时间</span><strong>${esc(r.windowText)}</strong>${(r.additionalWindows || []).map(w=>`<small class="window-extra">${esc(w.label)}：${esc(w.start || '开始日待核实')} — ${esc(w.end || '截止日待核实')}</small>`).join('')}<small>${esc(r.edition || r.year || '届次见报名通知')}</small></div><div class="info-card"><span>建议备赛起点</span><strong>${grades([recommendedYear(c)])}</strong><small>${esc(c.gradeReason || '结合课程基础与备赛任务整理')}</small></div><div class="info-card"><span>组队与赛制</span><strong>${esc(c.teamSize)}</strong><small>${esc(c.deliveryMode)}</small></div><div class="info-card"><span>参赛资格</span><strong>${esc(c.eligibility)}</strong><small>${esc(c.undergraduateScope)}</small></div></div>
      <section class="detail-section sjtu-participation"><h3>交大计算机学院 · 报名提示</h3><p class="detail-note">${esc(c.sjtuParticipation.status)}</p><p>${esc(c.sjtuParticipation.note)}</p><a href="${safeUrl(c.sjtuParticipation.campusUrl)}" target="_blank" rel="noopener">${esc(c.sjtuParticipation.campusLabel)} ${ext}</a><p class="detail-note">${esc(c.sjtuParticipation.recognitionNote)}</p></section>
      <section id="contestQuestions" class="detail-section contest-questions"></section>
      <section class="detail-section contest-coverage"><div class="detail-section-head"><h3>相关赛事信息</h3><span title="按赛事经验、备赛、流程与复盘相关性整理；来源平台仅作信息标注">备赛经验与参赛流程 · ${esc(data.meta.socialChecked)}</span></div><div id="contestMedia"></div></section>
      <section class="detail-section"><div id="contestCourses"></div><div class="prep-check"><h4>备赛难点自测</h4><p>${esc(prepPrompt(c))}</p></div></section>
      ${window.JingtuAdvisor.detail(c)}
      ${schoolEvidenceMarkup(c)}`;
    if (c.ratings) {
      const criteria={
        '难度系数':'编辑评议：技术与知识门槛35%、解题或系统实现复杂度30%、备赛时间与资源投入20%、竞争及晋级强度15%。1星入门、2星基础、3星进阶、4星较高、5星挑战，支持半星。',
        '含金量':'编辑综合评价：推免认可40%、就业价值30%、赛事影响力20%、成果积累10%；加权后取最近半星。推免参考学院对应届次政策，就业考察岗位技能和作品展示价值，影响力考察主办方、参赛范围及行业认可。',
        '推荐指数':'含金量60%＋计算机专业相关性25%＋备赛可行性15%，取最近半星；备赛可行性按6减难度星级计算。面向有相关课程基础的交大计算机学院本科生。'
      };
      const row=(label,value,reason)=>`<div style="display:flex;align-items:center;gap:10px;min-height:28px" title="${esc(reason)}"><span style="font-size:14px">${label}</span><span role="img" aria-label="${value}/5星" style="position:relative;display:inline-block;color:#d9d0c7;font-size:20px;line-height:1;letter-spacing:2px;white-space:nowrap">★★★★★<span aria-hidden="true" style="position:absolute;inset:0 auto 0 0;width:${value*20}%;overflow:hidden;color:#ad7430">★★★★★</span></span></div>`;
      $('#detail .detail-summary').insertAdjacentHTML('afterend',`<div class="contest-inline-ratings" style="margin:10px 0 14px">${row('难度系数',c.ratings.difficulty,c.ratings.difficultyReason)}${row('含金量',c.ratings.value,c.ratings.valueReason)}</div>`);
      const host=$('#detail .contest-inline-ratings');
      host.insertAdjacentHTML('beforeend',row('推荐指数',c.ratings.recommendation,c.ratings.recommendationReason));
      for (const line of host.children) {
        const label=line.firstElementChild.textContent;
        const help=document.createElement('button');help.type='button';help.className='rating-help';help.textContent='?';help.setAttribute('aria-label',label+'评分标准');
        const tip=document.createElement('span');tip.className='rating-tooltip';tip.textContent=criteria[label]+' 本赛事：'+line.title;
        help.append(tip);line.firstElementChild.append(' ',help);line.removeAttribute('title');
      }
    }
    window.JingtuQuestions.mount($('#contestQuestions'),c);
    window.JingtuContestInfo.renderMedia($('#contestMedia'),c);
    window.JingtuContestInfo.mountCourses($('#contestCourses'),c,all,coursePractice);
    window.JingtuPreparation.mount($('#detail'), c);
    window.JingtuResources?.mount(document.querySelector('#detail'), c);
    router.syncReturnLink();
  }
  let calendarMode = 'registration';
  let calendarPage = 1, calendarFilterKey = '';
  const calendarPageSize = 6;
  function calendarEntries(contest) {
    if (calendarMode === 'competition') {
      return (contest.competitionDates || []).map(date => ({...date, contest}));
    }
    const registration = contest.registration;
    return [registration, ...(registration.additionalWindows || [])]
      .filter(window => window.start || window.end)
      .map(window => ({
        contest, start:window.start, end:window.end,
        label:[registration.edition, window.label].filter(Boolean).join(' · ')
      }));
  }
  function renderCalendar() {
    const competition = calendarMode === 'competition';
    const years = [...new Set(all.flatMap(calendarEntries).flatMap(record =>
      [record.start, record.end].filter(Boolean).map(date => Number(date.slice(0,4)))
    ))].sort((a,b) => b-a);
    if (!years.length) years.push(data.meta.referenceYear);
    if (!years.includes(state.year)) state.year = years[0];
    $('#calendarYear').innerHTML = years.map(year => `<option value="${year}" ${year===state.year?'selected':''}>${year} 年日期记录</option>`).join('');
    $('#registrationDates').setAttribute('aria-pressed', String(!competition));
    $('#competitionDates').setAttribute('aria-pressed', String(competition));
    const entries = filtered.flatMap(calendarEntries);
    function matchesPeriod(record, month) {
      const period = month ? `${state.year}-${String(month).padStart(2,'0')}` : String(state.year);
      const start = record.start || record.end, end = record.end || record.start;
      return start.slice(0,period.length)<=period && end.slice(0,period.length)>=period;
    }
    function contestCount(rows) { return new Set(rows.map(row => row.contest.id)).size; }
    const monthCounts = Array.from({length:12}, (_,i) =>
      contestCount(entries.filter(row => matchesPeriod(row,i+1))));
    const busiestMonth = Math.max(1,...monthCounts);
    $('#monthGrid').innerHTML = monthCounts.map((count,i) => {
      const month = i+1, selected = state.month===month;
      const ratio = count / busiestMonth;
      return `<button class="month-cell ${selected?'active':''} ${count?'has-records':''} ${ratio>=0.55?'is-dark':''}" style="--month-a:${ratio.toFixed(3)}" data-month="${month}" aria-pressed="${selected}"><span>${String(month).padStart(2,'0')} 月</span><strong>${count}</strong><small>${count?(competition?'项比赛':'项报名'):''}</small></button>`;
    }).join('');
    // 新版全年赛程甘特图
    const ganttHost = $('#calendarGantt');
    if (ganttHost) {
      const timelineTitle = competition ? '全年比赛时间轴' : '全年报名时间轴';
      ganttHost.closest('.calendarbox').querySelector('h3').textContent = timelineTitle;
      ganttHost.setAttribute('aria-label',timelineTitle);
      ganttHost.closest('.calendarbox').querySelectorAll('.gantt-legend span').forEach(item=>{
        item.hidden = competition ? Boolean(item.querySelector('.k-registration')) : !item.querySelector('.k-registration');
      });
      const catKey = {'算法编程':'algo','数据智能':'ai','硬件系统':'hw','工程开发':'eng','网络安全':'sec'};
      const yStr = String(state.year);
      const y0 = Date.parse(yStr + '-01-01'), y1 = Date.parse((state.year + 1) + '-01-01');
      const pos = d => Math.max(0, Math.min(100, (Date.parse(d) - y0) / (y1 - y0) * 100));
      const todayStr = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(new Date());
      const showToday = todayStr.startsWith(yStr);
      const stageKind = (label, isReg) => {
        if (isReg) return 'registration';
        if (/提交|上传|作品|截稿/.test(label)) return 'submission';
        if (/赛|决赛|答辩|初赛|复赛|省赛|国赛|评测/.test(label)) return 'competition';
        return 'milestone';
      };
      const collectStages = c => {
        const list = [];
        const r = c.registration || {};
        if (!competition) for (const w of [r, ...(r.additionalWindows || [])]) {
          if (w.start || w.end) list.push({ start: w.start, end: w.end, label: w.label || '报名窗口', kind: 'registration' });
        }
        if (competition) for (const d of (c.competitionDates || [])) {
          if (d.start || d.end) list.push({ start: d.start, end: d.end, label: d.label || '比赛日期', kind: stageKind(d.label || '', false) });
        }
        return list.filter(s => {
          const a = s.start || s.end, b = s.end || s.start;
          return a.slice(0, 4) <= yStr && b.slice(0, 4) >= yStr;
        });
      };
      const gRows = filtered.map(c => ({ c, st: collectStages(c) }))
        .filter(r => r.st.length)
        .sort((a, b) => (a.st[0].start || a.st[0].end).localeCompare(b.st[0].start || b.st[0].end));
      ganttHost.innerHTML = gRows.length
        ? `<div class="g-head"><span></span><div class="g-months">${Array.from({length:12},(_,i)=>`<span class="${state.month===i+1?'on':''}">${i+1}月</span>`).join('')}</div></div>` +
          gRows.map(({c, st}) =>
            `<div class="g-row"><a href="#contest/${encodeURIComponent(c.id)}" class="g-name" data-calendar-contest="${esc(c.id)}"><i class="dot-cat cat-${catKey[c.category]||'algo'}"></i>${esc(c.name)}</a>` +
            `<div class="g-track">${state.month ? `<b class="g-mon" style="left:${(state.month-1)/12*100}%"></b>` : ''}` +
            st.map(s => {
              const a = pos(s.start || s.end), b = pos(s.end || s.start);
              const rangeTxt = s.start && s.end
                ? (s.start === s.end ? `日期：${s.start}` : `${s.start} 至 ${s.end}`)
                : s.kind === 'registration'
                  ? (s.start ? `开始：${s.start}（截止时间未公布）` : `截止：${s.end}（开始时间未公布）`)
                  : `日期：${s.start || s.end}`;
              return `<i class="g-bar k-${s.kind}${a === b ? ' pt' : ''}" style="left:${a}%;width:${Math.max(0, b - a)}%" tabindex="0" role="img" aria-label="${esc(c.name+' · '+s.label+' · '+rangeTxt)}" data-gantt-name="${esc(c.name)}" data-gantt-label="${esc(s.label)}" data-gantt-date="${esc(rangeTxt)}"></i>`;
            }).join('') +
            `</div></div>`
          ).join('') +
          (showToday ? `<p class="g-foot">今天 ${todayStr}</p>` : '')
        : '<div class="empty-state compact"><p>当前筛选下这一年没有赛程记录。</p></div>';
    }
    const rows = entries.filter(row => matchesPeriod(row,state.month)).sort((a,b) =>
      (a.start || a.end).localeCompare(b.start || b.end));
    const caption = `${state.year} 年${state.month?' '+state.month+' 月':''} · ${contestCount(rows)} 项赛事`;
    $('#clearMonth').textContent = state.month?'查看全年':'全年';
    $('#calendarList').innerHTML = `<div class="calendar-caption"><h3>${caption}</h3><span>当前筛选中，${contestCount(entries)} 项有${competition?'比赛日期':'报名日期'}记录</span></div>` +
      (rows.length ? `<ol class="cal-v2-list">${rows.map(({contest,start,end,label,sourceUrl}) => {
        const dateLabel = competition ? '比赛日期' : start && end ? '报名窗口' : end ? '报名截止' : '报名开始';
        const displayDate = start && end && start!==end ? `${start} 至 ${end}` : start || end;
        return `<li><div class="cal-v2-date"><small>${dateLabel}</small><b>${esc(displayDate)}</b></div><div class="cal-v2-name"><strong>${esc(contest.name)}</strong><small>${esc(label)}</small></div><div class="cal-v2-act">${sourceUrl?`<a href="${safeUrl(sourceUrl)}" target="_blank" rel="noopener">赛程来源 ↗</a>`:''}<a href="#contest/${encodeURIComponent(contest.id)}" data-calendar-contest="${esc(contest.id)}">赛事详情 →</a></div></li>`;
      }).join('')}</ol>` : '<div class="empty-state compact"><p>这段时间没有日期记录，可切换月份或查看全年。</p></div>');
    window.JingtuSelects?.refresh();
  }
  $('#calendarList').addEventListener('click', event => {
    const button = event.target.closest('button[data-calendar-page]');
    if (!button || button.disabled) return;
    const direction = Number(button.dataset.calendarPage) > calendarPage ? 1 : -1;
    calendarPage = Number(button.dataset.calendarPage);
    renderCalendar();
    const focus = $('#calendarList').querySelector(`[data-calendar-page="${calendarPage + direction}"]:enabled`) ||
                  $('#calendarList').querySelector('[data-calendar-page]:enabled');
    focus?.focus({preventScroll:true});
  });
  for (const [id, mode] of [['registrationDates','registration'], ['competitionDates','competition']]) {
    $('#'+id).addEventListener('click', () => {
      if (calendarMode === mode) return;
      calendarMode = mode;
      state.month = null;
      renderCalendar();
    });
  }
  // Store positions as fractions of the visible frame so the same parent layer
  // can sit behind a smaller child cloud after navigation or a narrow-screen resize.
  const cloudBackdrop = window.JingtuCloudBackdrop = {
    capture(surface, elements, getLabel = item => item.textContent.trim()) {
      const frame = surface.getBoundingClientRect();
      if (!frame.width || !frame.height) return [];
      return [...elements].map(item => {
        const box = item.getBoundingClientRect();
        const style = getComputedStyle(item);
        const zoom = item.offsetWidth ? box.width / item.offsetWidth : 1;
        return {
          label: getLabel(item),
          x: (box.left - frame.left + box.width / 2) / frame.width,
          y: (box.top - frame.top + box.height / 2) / frame.height,
          font: 100 * parseFloat(style.fontSize) * zoom / frame.width,
          weight: style.fontWeight
        };
      });
    },
    fromLabels(labels) {
      const unique = [...new Set(labels)];
      return unique.map((label,index) => {
        const angle = index * 2.4 - .9;
        const distance = .16 + .24 * Math.sqrt((index + 1) / unique.length);
        return {label, x:.5 + distance * Math.cos(angle), y:.5 + distance * Math.sin(angle), font:3.8, weight:550};
      });
    },
    clear(surface) {
      surface.querySelector(':scope > .cloud-depth-backdrop')?.remove();
      surface.classList.remove('cloud-depth-surface');
    },
    mount(surface, snapshot, foreground) {
      this.clear(surface);
      const key = label => label.normalize('NFKC').trim().toLocaleLowerCase();
      const seen = new Set(foreground.map(key));
      const background = snapshot.filter(({label}) => {
        const name = key(label);
        if (seen.has(name)) return false;
        seen.add(name);
        return true;
      });
      if (!background.length) return;
      const layer = document.createElement('div');
      layer.className = 'cloud-depth-backdrop';
      layer.setAttribute('aria-hidden', 'true');
      layer.inert = true;
      for (const item of background) {
        const dx = item.x - .5, dy = item.y - .5;
        const radius = Math.hypot(dx, dy);
        const spread = 1.13 + .045 / Math.max(.1, radius);
        const depth = Math.min(1, 2 * radius * spread);
        const word = document.createElement('span');
        word.textContent = item.label;
        word.dataset.anchorX = .5 + dx * spread;
        word.dataset.anchorY = .5 + dy * spread;
        word.style.fontSize = `clamp(9px, ${item.font}cqw, var(--depth-font-limit, 54px))`;
        word.style.fontWeight = item.weight;
        word.style.filter = `blur(${(.7 + 2.4 * depth * depth).toFixed(2)}px)`;
        layer.append(word);
      }
      surface.classList.add('cloud-depth-surface');
      surface.prepend(layer);
    },
    arrange(surface, layer, foreground) {
      if (!layer || !surface.clientWidth) return [];
      const frame = layer.getBoundingClientRect();
      if (!frame.width || !frame.height) return [];
      const {width, height} = frame;
      const occupied = Array.from(foreground, button => {
        const box = button.getBoundingClientRect();
        // Include the count, the hover expansion, and space for the blurred lettering.
        const padX = box.width * .025 + 4, padY = box.height * .025 + 4;
        return {left:box.left - frame.left - padX, top:box.top - frame.top - padY,
          right:box.right - frame.left + padX, bottom:box.bottom - frame.top + padY};
      });
      const spans = [...layer.querySelectorAll('span')];
      for (const word of spans) word.hidden = false;
      const sizes = spans.map(word => ({word, width:word.offsetWidth, height:word.offsetHeight}));
      sizes.sort((a,b) => b.height - a.height || b.width - a.width);
      const placed = [];
      const step = Math.max(4, Math.min(16, Math.round(Math.min(width,height) / 45)));
      for (const item of sizes) {
        const {word} = item;
        const halfW = item.width / 2 + 4, halfH = item.height / 2 + 3;
        const targetX = Number(word.dataset.anchorX) * width;
        const targetY = Number(word.dataset.anchorY) * height;
        let best = null, bestCost = Infinity;
        function consider(x, y, visible) {
          const distance = Math.hypot(2*x/width - 1, 2*y/height - 1);
          if (visible && distance > .91) return;
          const edgePenalty = Math.max(0, distance - .65) * Math.min(width,height) * .4;
          const cost = (x-targetX)**2 + (y-targetY)**2 + edgePenalty**2;
          if (cost >= bestCost) return;
          const left = x-halfW, top = y-halfH, right = x+halfW, bottom = y+halfH;
          if (occupied.some(box => left < box.right && right > box.left && top < box.bottom && bottom > box.top)) return;
          best = {x,y,left,top,right,bottom};
          bestCost = cost;
        }
        // Pick the nearest free space to the word's old position; prefer the visible ellipse.
        if (targetX >= halfW && targetX <= width-halfW && targetY >= halfH && targetY <= height-halfH) {
          consider(targetX,targetY,true);
        }
        if (bestCost !== 0) {
          for (let y = halfH; y <= height-halfH; y += step) {
            for (let x = halfW; x <= width-halfW; x += step) consider(x,y,true);
          }
        }
        // The movable cloud has space beyond the mask. Those words can re-enter on zoom-out.
        if (!best && layer.firstElementChild?.classList.contains('cloud-depth-plane')) {
          for (let y = -height/2; y <= height*1.5; y += step*2) {
            for (let x = -width/2; x <= width*1.5; x += step*2) consider(x,y,false);
          }
        }
        word.hidden = !best;
        if (!best) continue;
        occupied.push(best);
        const x = best.x / width, y = best.y / height;
        word.style.left = x * 100 + '%';
        word.style.top = y * 100 + '%';
        word.style.filter = `blur(${(.7 + 2.4 * Math.min(1, Math.hypot(2*x-1,2*y-1))**2).toFixed(2)}px)`;
        placed.push({word,x,y});
      }
      layer.dataset.arranged = '';
      return placed;
    }
  };
  let rootCloudKey = '', rootCloudSnapshot = [];
  let movingBackdrop = null;
  function courseWordMarkup(entries, focus = '') {
    const peak = Math.max(1,...entries.filter(([name])=>name!==focus).map(([,n])=>n));
    return entries.map(([name,n]) => {
      if (name === focus) {
        return `<span class="course-word course-focus" data-course="${esc(name)}" tabindex="-1" style="--weight:1.12" aria-label="当前课程：${esc(name)}，${n}项赛事">${esc(name)}<sup>${n}</sup></span>`;
      }
      return `<button type="button" class="course-word" data-course="${esc(name)}" style="--weight:${n/peak}" title="${esc(name)} · ${n}项关联赛事" aria-label="${esc(name)}：${n}项关联赛事，展开这门课的云图">${esc(name)}<sup>${n}</sup></button>`;
    }).join('');
  }
  function captureCourseParent() {
    return cloudBackdrop.capture(cloudViewport, cloud.querySelectorAll('.course-word'), item => item.dataset.course);
  }
  function setCourseBackdrop(entries) {
    if (!state.course) {
      cloudBackdrop.clear(cloudViewport);
      movingBackdrop = null;
      rootCloudKey = JSON.stringify(entries);
      rootCloudSnapshot = [];
      return;
    }
    if (analysisView !== 'cloud' || !cloudViewport.clientWidth) return;
    // A different parent filter may have changed both the words and their sizes.
    const candidates = all.filter(matchParentFilters).sort((a,b) => (a.professionalPriority-b.professionalPriority) || recommendedYear(a) - recommendedYear(b) || a.catalogNumber - b.catalogNumber);
    const parentEntries = Object.entries(count(candidates, 'courses')).sort((a,b) => b[1] - a[1]);
    const key = JSON.stringify(parentEntries);
    if (!rootCloudSnapshot.length || rootCloudKey !== key) {
      cloud.innerHTML = courseWordMarkup(parentEntries);
      layoutCourseCloud();
      rootCloudSnapshot = captureCourseParent();
      rootCloudKey = key;
    }
    cloudBackdrop.mount(cloudViewport, rootCloudSnapshot, entries.map(([name]) => name));
    const mask = cloudViewport.querySelector('.cloud-depth-backdrop');
    movingBackdrop = null;
    if (mask) {
      const plane = document.createElement('div');
      plane.className = 'cloud-depth-plane';
      plane.append(...mask.children);
      mask.append(plane);
      movingBackdrop = {mask, plane, words:[]};
    }
  }

  let analysisView = 'cloud';
  const courseViewRoutes = {cloud:'#analysis', bars:'#courseRank'};
  let companionCourse = '';
  function renderCourseDrill() {
    const panel = $('#courseDrill');
    panel.hidden = true;
    if (!state.course) companionCourse = '';
    const title = $('#analysis .charthead h3');
    title.textContent = state.course ? state.course + ' · 赛事映射关联图' : '从课程走向赛场';
    let back = document.getElementById('cloudBack');
    if (!back) {
      back = document.createElement('button');
      back.id = 'cloudBack'; back.type = 'button'; back.className = 'textbutton';
      back.textContent = '返回课程云图';
      back.addEventListener('click', () => changeCloudFocus('', cloud.querySelector('.course-focus')));
      title.after(back);
    }
    back.hidden = !state.course;
  }

  function changeCloudFocus(next, trigger) {
    const previous = state.course;
    if (next === previous) return;
    const beforeTop = cloudViewport.getBoundingClientRect().top;
    const arrivalName = next || previous;
    const arrival = () => [...cloud.querySelectorAll('.course-word')].find(el=>el.dataset.course===arrivalName);
    window.JingtuCloudTransition.run(cloudViewport,trigger,() => {
      if (!previous) rootCloudSnapshot = captureCourseParent();
      companionCourse = next ? previous : '';
      state.course = next;
      render();
      // Keep the same word in view if the cloud layout changes height.
      const shift = cloudViewport.getBoundingClientRect().top - beforeTop;
      if (Math.abs(shift) > .5) window.scrollBy({top:shift,behavior:'instant'});
      arrival()?.focus({preventScroll:true});
    },arrival,{returning:!next});
  }
  function chooseCourseView(view) {
    analysisView = view;
    const showCloud = view === 'cloud';
    $('#courseCloudViewport').hidden = !showCloud;
    $('#courseRank').hidden = view !== 'bars';
    $('#analysis .sectionhead .muted').textContent = '统计随赛事目录筛选更新';
    $('#courseViewSwitch').querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });

  }

  function setupCourseViews() {
    if ($('#courseViewSwitch')) return;
    const controls = document.createElement('div');
    controls.id = 'courseViewSwitch';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '课程与赛事视图');
    controls.innerHTML = '<button type="button" data-view="cloud" aria-controls="courseCloudViewport" aria-pressed="true">课程云图</button><button type="button" data-view="bars" aria-controls="courseRank" aria-pressed="false">课程柱图</button>';
    controls.addEventListener('click', event => {
      const button = event.target.closest('button[data-view]');
      if (button) router.go(courseViewRoutes[button.dataset.view],button);
    });
    $('#analysis .coursebox .charthead').append(controls);
    $('#courseCloudViewport').insertAdjacentHTML('afterend', '<section id="courseDrill" tabindex="-1" aria-label="所选课程与关联赛事" hidden></section><div id="courseRank" hidden></div>');
    $('#courseDrill').addEventListener('click', event => {
      if (event.target.closest('[data-cloud-back]')) changeCloudFocus('',cloud.querySelector('.course-focus'));
    });
  }

  function renderStats() {
    $('#statTotal').textContent = filtered.length;
    $('#statCategories').textContent = Object.keys(count(filtered,'category')).length;
    $('#statCourses').textContent = Object.keys(count(filtered,'courses')).length;
    $('#statTeam').textContent = filtered.filter(c => c.teamFormat.includes('团队')).length;
  }

  function renderAnalysis() {
    const courseCounts = count(filtered,'courses');
    setupCourseViews();
    chooseCourseView(analysisView);
    const entries = Object.entries(courseCounts).sort((a,b) => b[1] - a[1]);
    const peak = entries[0]?.[1] || 1;
    const noCourses = '<p class="muted">暂无课程关联</p>';
    cloudViewport.classList.toggle('is-mapping', Boolean(state.course));
    cloud.classList.toggle('mapping-cloud', Boolean(state.course));
    if (state.course) {
      cloudBackdrop.clear(cloudViewport);
      movingBackdrop = null;
    } else setCourseBackdrop(entries);
    renderCourseDrill();
    const nextMappingKey=state.course+'|'+filtered.map(c=>c.id).join(',');
    if (nextMappingKey!==mappingKey) { mappingPage=0;mappingKey=nextMappingKey; }
    const mappingPages=1;
    document.querySelector('#mappingPager')?.remove();
    if (state.course && mappingPages>1) {
      const pager=document.createElement('div');pager.id='mappingPager';pager.className='mapping-pager';
      pager.innerHTML=`<button type="button" data-map-step="-1" ${mappingPage===0?'disabled':''}>上一组</button><span>${mappingPage*8+1}—${Math.min(filtered.length,(mappingPage+1)*8)} / ${filtered.length} 项</span><button type="button" data-map-step="1" ${mappingPage===mappingPages-1?'disabled':''}>下一组</button>`;
      cloudViewport.before(pager);
      pager.addEventListener('click',event=>{const button=event.target.closest('[data-map-step]');if(!button||button.disabled)return;mappingPage+=Number(button.dataset.mapStep);renderAnalysis();});
    }
    const mappingItems=filtered;
    $('#courseCloud').innerHTML = state.course
      ? courseWordMarkup([[state.course, filtered.length]], state.course) + mappingItems.map(c => `<button type="button" class="course-word" data-contest="${esc(c.id)}" data-course="${esc(c.name)}" style="--weight:${Math.max(.28,1-c.name.length*.012)}" title="${esc(c.name)}" aria-label="查看${esc(c.name)}详情">${esc(c.name)}</button>`).join('')
      : courseWordMarkup(entries, state.course)
      || (state.course ? '<p class="muted">当前筛选下没有共同出现的其他课程</p>' : noCourses);
    const bars = entries.map(([name,n]) => `<button type="button" class="rank-row" data-course="${esc(name)}" aria-label="${esc(name)}：${n}项关联赛事，点击筛选"><span>${esc(name)}</span><span class="rank-track" aria-hidden="true"><i style="width:${n / peak * 100}%"></i></span><b>${n} 项</b></button>`);
    const rank = $('#courseRank');
    rank.innerHTML = bars.join('') || noCourses;
    if (analysisView === 'cloud') layoutCourseCloud();
  }
  const cloudViewport = $('#courseCloudViewport');
  const cloud = $('#courseCloud');
  const narrowCloud = matchMedia('(max-width: 700px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const courseLens = window.JingtuCourseLens.create(cloudViewport,reduceMotion);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const cloudHash=text=>[...text].reduce((hash,char)=>(Math.imul(hash,31)+char.codePointAt(0))>>>0,7);

  let bounds = null, fitScale = 1, minScale = 1, maxScale = 1;
  let scale = 1, inputScale = 1, targetScale = 1, velocity = 0;
  let originX = 0, originY = 0, anchorX = 0, anchorY = 0;
  let animation = 0, releaseTimer = 0, previousTime = 0;
  let pinch = null;
  let pullX = 0, pullY = 0, stretchX = 0, stretchY = 0, panReturn = 0;
  const inset = 10;
  let home = {x:0, y:0, scale:1};
  function paintBackdrop(width, height) {
    if (!movingBackdrop || !width || !height) return;
    const factor = scale / home.scale;
    const x = originX + stretchX - home.x * factor, y = originY + stretchY - home.y * factor;
    const {mask, plane, words} = movingBackdrop;
    // Move only the words. The fading mask stays fixed to the visible frame.
    plane.style.transform = `translate(${x}px,${y}px) scale(${factor})`;
    mask.style.opacity = clamp(.32 / Math.pow(factor,1.65), .10, .5);
    for (const item of words) {
      const dx = 2 * ((x / width) + item.x * factor) - 1;
      const dy = 2 * ((y / height) + item.y * factor) - 1;
      const distance = Math.min(1, Math.hypot(dx,dy));
      item.word.style.filter = `blur(${((.7 + 2.4 * distance * distance) / factor).toFixed(2)}px)`;
    }
  }

  // Reserve part of the free margin for pulling against an edge; the hard
  // boundary includes each word's hover size and always stays inside the frame.
  function panAxis(value, low, high, centered, previousPull, stretch, pulling) {
    const reserve = Math.min(17,Math.max(0,(high-low)*.16));
    const center = clamp(centered,low,high);
    const softLow = Math.min(low+reserve,center), softHigh = Math.max(high-reserve,center);
    const desired = value + (pulling ? previousPull : 0);
    const origin = clamp(desired,softLow,softHigh);
    const roomLow = origin-low+inset-2, roomHigh = high-origin+inset-2;
    if (!pulling) return {origin,pull:0,stretch:clamp(stretch,-roomLow,roomHigh)};
    const room = desired<origin ? roomLow : roomHigh;
    const pull = clamp(desired-origin,-room*6,room*6);
    return {origin,pull,stretch:Math.sign(pull)*room*(1-Math.exp(-.46*Math.abs(pull)/Math.max(1,room)))};
  }

  function paintScale(next, dx=0, dy=0, pulling=false) {
    const width=cloudViewport.clientWidth,height=cloudViewport.clientHeight;
    if (!bounds || !width || !height) return;
    const ratio = next / scale;
    const factor=next/home.scale;
    const px=panAxis(anchorX-(anchorX-originX-dx)*ratio,inset-bounds.left*next,width-inset-bounds.right*next,
      width/2-(width/2-home.x)*factor,pullX,stretchX,pulling);
    const py=panAxis(anchorY-(anchorY-originY-dy)*ratio,inset-bounds.top*next,height-inset-bounds.bottom*next,
      height/2-(height/2-home.y)*factor,pullY,stretchY,pulling);
    originX=px.origin; originY=py.origin; stretchX=px.stretch; stretchY=py.stretch;
    if (pulling) {pullX=px.pull;pullY=py.pull;}
    scale = next;
    const ox=originX+stretchX,oy=originY+stretchY;
    cloud.style.transform = `translate(${ox}px, ${oy}px) scale(${scale})`;
    paintBackdrop(width,height);
    courseLens.paint({width,height,scale,home,limit:maxScale,ox,oy});
  }

  function beginPan() {
    cancelAnimationFrame(panReturn);panReturn=0;
    pullX=stretchX/.46;pullY=stretchY/.46;
  }
  function releasePan() {
    cancelAnimationFrame(panReturn);panReturn=0;pullX=0;pullY=0;
    if (!stretchX && !stretchY) return;
    const sx=stretchX,sy=stretchY,start=performance.now();
    function settle(now) {
      const t=(now-start)/1000;
      const remaining=reduceMotion.matches||t>.53 ? 0 : (1+9*t)*Math.exp(-15*t)*Math.cos(12*t);
      stretchX=sx*remaining;stretchY=sy*remaining;paintScale(scale);
      panReturn=remaining ? requestAnimationFrame(settle) : 0;
    }
    settle(start);
  }

  function fitCloud(words) {
    if (!cloudViewport.clientWidth || !cloudViewport.clientHeight) return;
    cancelAnimationFrame(animation);
    cancelAnimationFrame(panReturn);
    clearTimeout(releaseTimer);
    animation = 0;
    panReturn=0;pullX=0;pullY=0;stretchX=0;stretchY=0;
    courseLens.reset();
    velocity = 0;
    pinch = null;
    const items = words.length ? words : [...cloud.children];
    if (!items.length) return;
    // Allow the edge words to grow on hover, even at the peak of a zoom gesture.
    const hoverScale = Number(getComputedStyle(cloud).getPropertyValue('--course-hover-scale')) || 1;
    const margin = (hoverScale - 1) / 2;
    bounds = {
      left: Math.min(...items.map(item => item.offsetLeft - item.offsetWidth * margin)),
      top: Math.min(...items.map(item => item.offsetTop - item.offsetHeight * margin)),
      right: Math.max(...items.map(item => item.offsetLeft + item.offsetWidth * (1 + margin))),
      bottom: Math.max(...items.map(item => item.offsetTop + item.offsetHeight * (1 + margin)))
    };
    const width = cloudViewport.clientWidth, height = cloudViewport.clientHeight;
    const contentW = Math.max(1, bounds.right - bounds.left);
    const contentH = Math.max(1, bounds.bottom - bounds.top);
    fitScale = Math.min((width - 2 * inset) / contentW, (height - 2 * inset) / contentH);
    // Leave room at the upper resting limit for a visible stretch inside the frame.
    const focus = cloud.querySelector('.course-focus');
    const centerX = focus ? focus.offsetLeft + focus.offsetWidth / 2 : (bounds.left + bounds.right) / 2;
    const centerY = focus ? focus.offsetTop + focus.offsetHeight / 2 : (bounds.top + bounds.bottom) / 2;
    const horizontalFit = (width / 2 - inset) / Math.max(centerX - bounds.left, bounds.right - centerX, 1);
    const verticalFit = (height / 2 - inset) / Math.max(centerY - bounds.top, bounds.bottom - centerY, 1);
    const naturalScale = narrowCloud.matches ? 1 : Math.min(width / 700, height / 700);
    scale = state.course ? Math.min(1, horizontalFit, verticalFit) : Math.min(1, naturalScale, fitScale * (narrowCloud.matches ? .92 : .82), horizontalFit, verticalFit);
    minScale = scale * .72;
    maxScale = Math.max(scale, Math.min(fitScale * .93, scale * 2.25));
    inputScale = targetScale = scale;
    anchorX = width / 2;
    anchorY = height / 2;
    originX = anchorX - scale * centerX;
    originY = anchorY - scale * centerY;
    home = {x:originX, y:originY, scale};
    paintScale(scale);
    if (movingBackdrop) {
      movingBackdrop.words = cloudBackdrop.arrange(cloudViewport, movingBackdrop.mask, items);
    }
    courseLens.measure(state.course ? [] : words,movingBackdrop?.words||[],hoverScale);
    courseLens.aim(width/2,height/2,true);
  }

  function animateScale(time) {
    if (!bounds || !cloudViewport.clientWidth) {
      animation=0;
      return;
    }
    const dt = Math.min((time - previousTime) / 1000, .05);
    previousTime = time;
    // Critically damped spring, integrated in seconds for consistent trackpad and wheel motion.
    const stiffness = 18;
    const distance = scale - targetScale;
    const speed = velocity + stiffness * distance;
    const decay = Math.exp(-stiffness * dt);
    const next = targetScale + (distance + speed * dt) * decay;
    velocity = (velocity - stiffness * speed * dt) * decay;
    if (Math.abs(next - targetScale) < .0001 && Math.abs(velocity) < .001) {
      paintScale(targetScale);
      animation = 0;
      return;
    }
    paintScale(clamp(next, minScale * .90, fitScale));
    animation = requestAnimationFrame(animateScale);
  }

  function startSpring() {
    if (animation) return;
    previousTime = performance.now();
    animation = requestAnimationFrame(animateScale);
  }

  function applyZoomResistance(next) {
    inputScale = clamp(next, minScale * .7, maxScale * 1.3);
    const rest = clamp(inputScale, minScale, maxScale);
    targetScale = reduceMotion.matches ? rest : rest + (inputScale - rest) * .22;
    return rest;
  }

  // A short move remains a course click. Only take pointer capture once a drag starts.
  let drag = null, suppressPointerClick = false;
  cloudViewport.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0 || !bounds || cloudViewport.hidden) return;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, active:false};
    suppressPointerClick = false;
  });
  cloudViewport.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') {
      const rect=cloudViewport.getBoundingClientRect();
      courseLens.aim(event.clientX-rect.left,event.clientY-rect.top);
    }
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx,dy) < 5) return;
      drag.active = true;
      beginPan();
      cloudViewport.setPointerCapture(event.pointerId);
      cloudViewport.classList.add('is-panning');
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    paintScale(scale,dx,dy,true);
  });
  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    suppressPointerClick = drag.active;
    if (drag.active) releasePan();
    drag = null;
    cloudViewport.classList.remove('is-panning');
  }
  cloudViewport.addEventListener('pointerup', endDrag);
  cloudViewport.addEventListener('pointercancel', endDrag);
  cloudViewport.addEventListener('lostpointercapture', endDrag);
  cloudViewport.addEventListener('pointerleave', event => {
    if (drag && !drag.active) endDrag(event);
    courseLens.leave?.();
  });
  cloudViewport.addEventListener('click', event => {
    const contest = event.target.closest('[data-contest]');
    if (contest && !suppressPointerClick) {
      event.stopPropagation();
      location.hash = '#contest/' + encodeURIComponent(contest.dataset.contest);
      return;
    }
    if (suppressPointerClick && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    suppressPointerClick = false;
  }, true);

  // Leave one finger to the browser for page scrolling and course taps. Two
  // fingers that started on this cloud control its scale and position together.
  function updateTouch(event) {
    if (!bounds || cloudViewport.hidden) return;
    const touches = Array.from(event.touches).filter(touch => cloudViewport.contains(touch.target));
    if (touches.length < 2) {
      if (pinch) {
        pinch = null;
        releasePan();
        targetScale = inputScale = clamp(inputScale, minScale, maxScale);
        if (reduceMotion.matches) paintScale(targetScale);
        else if (targetScale !== scale) startSpring();
      }
      if (event.type === 'touchstart') suppressPointerClick = false;
      if (suppressPointerClick && event.cancelable) event.preventDefault();
      return;
    }
    suppressPointerClick = true;
    if (event.cancelable) event.preventDefault();
    const [a,b] = touches;
    const rect = cloudViewport.getBoundingClientRect();
    const x = (a.clientX + b.clientX) / 2 - rect.left;
    const y = (a.clientY + b.clientY) / 2 - rect.top;
    courseLens.aim(x,y,true);
    const distance = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
    if (pinch && a.identifier === pinch.a && b.identifier === pinch.b) {
      anchorX = x;
      anchorY = y;
      applyZoomResistance(inputScale * Math.pow(distance / pinch.distance, .86));
      paintScale(targetScale,x-pinch.x,y-pinch.y,true);
    } else {
      cancelAnimationFrame(animation);
      clearTimeout(releaseTimer);
      animation = 0;
      velocity = 0;
      beginPan();
      inputScale = targetScale = scale;
    }
    pinch = {a:a.identifier, b:b.identifier, x, y, distance};
  }
  for (const type of ['touchstart','touchmove','touchend','touchcancel']) {
    cloudViewport.addEventListener(type, updateTouch, {passive:false});
  }

  cloudViewport.addEventListener('wheel', event => {
    if (!event.deltaY || !bounds || !cloud.querySelector('.course-word')) return;
    event.preventDefault();
    const rect = cloudViewport.getBoundingClientRect();
    anchorX = event.clientX - rect.left;
    anchorY = event.clientY - rect.top;
    courseLens.aim(anchorX,anchorY,true);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
    const delta = clamp(event.deltaY * unit, -180, 180);
    const rest = applyZoomResistance(inputScale * Math.exp(-delta * .0007));
    clearTimeout(releaseTimer);
    if (reduceMotion.matches) {
      cancelAnimationFrame(animation);
      animation = 0;
      velocity = 0;
      inputScale = targetScale = rest;
      paintScale(rest);
      return;
    }
    startSpring();
    if (inputScale !== rest) {
      releaseTimer = setTimeout(() => {
        inputScale = targetScale = rest;
        startSpring();
      }, 150);
    }
  }, {passive: false});
  const courseLayouts = new Map();
  let overviewWidth = 0, overviewHeight = 0;
  function layoutNarrowCloud(words) {
    const width = cloudViewport.clientWidth;
    const usable = Math.floor((width - 2 * inset) * .84);
    if (!words.length) {
      cloudViewport.style.setProperty('--mobile-cloud-height','180px');
      bounds = null;
      courseLens.reset();
      return;
    }
    for (const word of words) {
      const weight = Number(word.style.getPropertyValue('--weight'));
      word.style.position = 'absolute';
      word.style.fontSize = (14 + 10 * weight) + 'px';
    }
    const items = words.map(word => ({word, w:word.offsetWidth, h:word.offsetHeight}));
    const horizontalGap = 8;
    const rows = [];
    // Keep the selected course in its own row. Fit the other horizontal labels
    // into rows using their actual widths, then alternate above and below it.
    for (const item of items.slice(1)) {
      let row = rows.find(r => r.width + horizontalGap + item.w <= usable);
      if (!row) {
        row = {items:[], width:0, height:0};
        rows.push(row);
      }
      row.width += (row.items.length ? horizontalGap : 0) + item.w;
      row.height = Math.max(row.height,item.h);
      row.items.push(item);
    }
    const first = items[0];
    const placements = [{item:first, x:(width - first.w) / 2, y:-first.h / 2}];
    let above = first.h / 2, below = above;
    for (const [index,row] of rows.entries()) {
      const seed = cloudHash(row.items[0].word.dataset.course);
      const gap = 9 + seed % 4;
      const top = above <= below;
      const y = top ? -above - gap - row.height : below + gap;
      if (top) above = -y; else below = y + row.height;
      const sideInset = (width - usable) / 2;
      let x = sideInset + (usable - row.width) * (.22 + (seed % 57) / 100);
      const rowItems = index % 2 ? row.items.slice().reverse() : row.items;
      for (const item of rowItems) {
        placements.push({item, x, y:y + (row.height - item.h) / 2 + cloudHash(item.word.dataset.course) % 5 - 2});
        x += item.w + horizontalGap;
      }
    }
    const needed = Math.max(230, Math.ceil(2 * Math.max(above,below) / .84) + 2 * inset);
    if (!state.course) {
      overviewWidth = width;
      overviewHeight = needed;
    }
    const height = Math.max(needed, overviewWidth === width ? overviewHeight : 0);
    cloudViewport.style.setProperty('--mobile-cloud-height',height+'px');
    for (const {item, x, y} of placements) {
      item.word.style.left = Math.round(x)+'px';
      item.word.style.top = Math.round(y + height / 2)+'px';
    }
    fitCloud(words);
  }
  function layoutCourseMapping(words) {
    const width = cloudViewport.clientWidth;
    const mobile = narrowCloud.matches;
    const focus = words.find(word => word.classList.contains('course-focus'));
    const nodes = words.filter(word => word !== focus);
    if (!focus) return;
    const expandedLayout = nodes.length > 8;
    const centerGap = Math.max(mobile ? 112 : 190,focus.offsetWidth + 52);
    const sideWidth = (width-centerGap)/2-16;
    const lanes = sideWidth >= 290 ? 2 : 1;
    const cellWidth = sideWidth / lanes;
    const labelWidth = expandedLayout ? Math.max(64,Math.min(190,cellWidth-18)) : (mobile ? Math.max(76,Math.min(134,width*.34)) : Math.min(210,width*.24));
    for (const word of words) {
      word.style.position = 'absolute';
      word.style.fontSize = (word === focus ? (mobile ? 17 : 24) : (mobile ? 12.5 : 16))+'px';
      if (word !== focus) word.style.width = labelWidth+'px';
    }
    const maxHeight = Math.max(0,...nodes.map(word=>word.offsetHeight));
    const leftCount = Math.ceil(nodes.length/2), rightCount = nodes.length-leftCount;
    const pitch = expandedLayout ? maxHeight+(mobile?26:40) : (mobile ? Math.max(maxHeight+24,focus.offsetHeight/2+maxHeight/2+22) : maxHeight+28);
    const phoneRows = (count,right) => count===0 ? [] : count===1 ? [right?1:-1] : count===2 ? [-1,1]
      : Array.from({length:count},(_,i)=>i<Math.floor(count/2)?i-Math.floor(count/2):i-Math.floor(count/2)+1);
    const rows = (count,right) => mobile ? phoneRows(count,right) : Array.from({length:count},(_,i)=>i-(count-1)/2);
    const leftRows = rows(leftCount,false), rightRows=rows(rightCount,true);
    const offsets = expandedLayout ? nodes.map((_,i)=>{
      const index=i<leftCount?i:i-leftCount;
      const count=i<leftCount?leftCount:rightCount;
      const lane=index%lanes;
      const rows=Math.ceil(count/lanes);
      return (Math.floor(index/lanes)-(rows-1)/2)*pitch+(lanes>1?(lane?1:-1)*pitch*.16:0);
    }) : [...leftRows,...rightRows].map(row=>row*pitch);
    const extent = Math.max(focus.offsetHeight/2,...offsets.map(y=>Math.abs(y)+maxHeight/2));
    const naturalHeight = Math.ceil(Math.max(mobile?430:460,extent*2+76));
    const heightLimit = Math.max(360,Math.min(680,window.innerHeight-180));
    const height = expandedLayout ? Math.min(naturalHeight,heightLimit) : naturalHeight;
    const verticalScale = expandedLayout ? Math.min(1,(height-60)/(naturalHeight-60)) : 1;
    for (const word of words) word.style.scale = String(verticalScale);
    const cx=width/2, cy=height/2, gutter=mobile?12:30;
    cloudViewport.style.setProperty('--mapping-height',height+'px');
    Object.assign(cloud.style,{width:width+'px',height:height+'px'});
    Object.assign(focus.style,{left:(cx-focus.offsetWidth/2)+'px',top:(cy-focus.offsetHeight/2)+'px'});
    const paths=[];
    nodes.forEach((word,i)=>{
      const right=i>=leftCount;
      const index=right?i-leftCount:i;
      const lane=index%lanes;
      const stagger=lanes===1?(index%2?8:0):0;
      const distance=centerGap/2+lane*cellWidth+stagger;
      const x=expandedLayout ? (right?cx+distance:cx-distance-word.offsetWidth) : (right?width-gutter-word.offsetWidth:gutter);
      const y=cy+offsets[i]*verticalScale;
      word.dataset.mappingSide=right?'right':'left';
      Object.assign(word.style,{left:x+'px',top:(y-word.offsetHeight/2)+'px'});
      const endX=right?x:x+word.offsetWidth;
      if (mobile && !expandedLayout) {
        const startY=cy+(offsets[i]<0?-1:1)*focus.offsetHeight/2;
        const midY=(startY+y)/2;
        paths.push(`M ${cx} ${startY} C ${cx} ${midY}, ${endX} ${midY}, ${endX} ${y}`);
      } else {
        const startX=cx+(right?1:-1)*focus.offsetWidth/2;
        const midX=(startX+endX)/2;
        paths.push(`M ${startX} ${cy} C ${midX} ${cy}, ${midX} ${y}, ${endX} ${y}`);
      }
    });
    cloud.querySelector('.course-mapping-lines')?.remove();
    cloud.insertAdjacentHTML('afterbegin',`<svg class="course-mapping-lines" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">
      ${paths.map(path=>`<path d="${path}"/>`).join('')}
    </svg>`);
    fitCloud(words);
  }
  function layoutCourseCloud() {
    if (!cloudViewport.clientWidth || !cloudViewport.clientHeight) return;
    const cloud=$('#courseCloud'), words=[...cloud.querySelectorAll('.course-word')];
    const centralCourse = state.course || '程序设计';
    words.sort((a,b)=>(b.dataset.course===centralCourse)-(a.dataset.course===centralCourse));
    cloud.classList.remove('cloud-fallback');
    if (state.course) { layoutCourseMapping(words); return; }
    cloud.style.removeProperty('width');
    cloud.style.removeProperty('height');
    if (narrowCloud.matches) { layoutNarrowCloud(words); return; }
    // The same words and font metrics reuse their settled positions on return.
    const idealSizes = words.map(word=>23 + Number(word.style.getPropertyValue('--weight')) * 38);
    words.forEach((word,i)=>{
      word.style.position = 'absolute';
      word.style.fontSize = idealSizes[i]+'px';
    });
    const key = JSON.stringify(words.map((w,i)=>[w.dataset.course,idealSizes[i],w.offsetWidth,w.offsetHeight]));
    // Stable per-word offsets stagger horizontal labels without reshuffling on each render.
    let layout=courseLayouts.get(key);
    for(let attempt=0;!layout&&words.length&&attempt<30;attempt++){
      const placed=[];let success=true;
      const shrink = Math.pow(.95,attempt);
      if (attempt) words.forEach((word,i)=>{word.style.fontSize=idealSizes[i]*shrink+'px';});
      for(let index=0;index<words.length;index++){
        const word=words[index];
        const seed=cloudHash(word.dataset.course);
        const w=word.offsetWidth,h=word.offsetHeight;
        const gap=9+seed%10;
        const phase=(seed%360)*Math.PI/180;
        const offsetX=index?((seed%241)-120):0,offsetY=index?((Math.floor(seed/241)%181)-90):0;
        let found=false;
        for(let t=0;t<(index?22000:1);t++){
          const angle=phase+t*.19,r=index?2.8*Math.sqrt(t):0;
          const x=350+offsetX+r*Math.cos(angle)-w/2,y=350+offsetY+r*Math.sin(angle)-h/2;
          const dx=Math.abs(x+w/2-350)+w/2, dy=Math.abs(y+h/2-350)+h/2;
          if(dx*dx+dy*dy>338*338)continue;
          if(placed.some(p=>x<p.x+p.w+gap&&x+w+gap>p.x&&y<p.y+p.h+gap&&y+h+gap>p.y))continue;
          placed.push({x,y,w,h,font:idealSizes[index]*shrink});found=true;break;
        }
        if(!found){success=false;break;}
      }
      if(success){
        layout=placed;
        if (courseLayouts.size>=48) courseLayouts.delete(courseLayouts.keys().next().value);
        courseLayouts.set(key,layout);
      }
    }
    cloud.classList.toggle('cloud-fallback',words.length>0&&!layout);
    if(layout)layout.forEach((p,i)=>{
      Object.assign(words[i].style,{left:p.x+'px',top:p.y+'px',fontSize:p.font+'px'});
    });
    fitCloud(words);
  }
  let cloudLayoutFrame;
  new ResizeObserver(()=>{
    cancelAnimationFrame(cloudLayoutFrame);
    cloudLayoutFrame=requestAnimationFrame(layoutCourseCloud);
  }).observe(cloudViewport);
  document.fonts?.ready.then(()=>requestAnimationFrame(layoutCourseCloud));
  const coursePractice = {
    '程序设计':'将解题思路写成程序，用边界输入检验结果。', 'C语言程序设计':'检查数组边界、指针和内存生命周期。', 'Python程序设计':'编写可复用的脚本，核对每一步的输入与输出。',
    '数据结构':'根据查找、更新和遍历需求选择数据结构。', '算法设计':'比较候选算法，解释正确性和时间复杂度。', '软件工程':'把需求拆成模块，制定接口与验收条件。',
    '数据库':'建立数据模型，编写并验证查询。', '软件测试':'设计覆盖正常情况和边界情况的测试。', '人机交互':'根据用户任务设计操作流程，用原型检验可用性。',
    '数字逻辑':'用组合逻辑与时序逻辑描述电路行为。', '嵌入式系统':'编写外设控制程序，在板端验证时序与资源占用。', '自动控制':'调整控制参数，观察响应速度与稳定性。',
    '计算机视觉':'检验图像识别结果，分析光照或遮挡造成的误差。', '计算机网络':'理解协议与数据传输，通过链路记录定位故障。', '计算机组成':'追踪指令执行、存储访问与外设通信。',
    '操作系统':'分析进程调度、内存分配和文件读写。', '云计算':'配置服务和资源，观察部署后的负载变化。', '信息安全':'识别威胁，比较不同防护措施的作用。',
    '密码学':'理解加密、签名与认证的适用条件。', 'Web开发':'连接页面、接口与数据存储，验证端到端流程。', '计算机图形学':'将几何模型转换为可显示的图像。',
    '机器学习':'划分训练与验证数据，比较模型与基线。', '人工智能':'将应用目标拆成感知、预测或决策任务。', '数据分析':'清洗数据，解释图表和评估指标。',
    '高等数学':'用函数、变化率或积分描述连续过程。', '线性代数':'用向量与矩阵表达数据变换和方程组。', '概率统计':'估计不确定性，检验数据和模型假设。',
    '物联网技术':'梳理采集、传输与设备控制的数据链。', '通信原理':'分析信号传输、噪声与编码。', '编译原理':'从词法和语法分析走到中间表示与代码生成。',
    '计算机体系结构':'比较不同流水线、存储层次与并行方案的性能。'
  };

  // These prompts describe practice tasks, not difficulty ratings or entry requirements.
  const prepPrompts = {
    icpc:'能否和两位队友在同一台机器上分配读题、编码和验证时间？',
    cumcm:'能否从实际问题提出模型假设，并用计算结果支持论文结论？',
    nuedc:'能否将程序部署到目标硬件，并通过实际测量验证性能？',
    smartcar:'能否在小车运行时定位感知错误和控制偏差？',
    robomaster:'能否与机械、电控队友联调视觉和控制模块？',
    'computer-design':'能否把一个应用从需求做到演示，并解释设计取舍？',
    gplt:'能否独立完成分层题目，并在时间压力下检查边界输入？',
    lanqiao:'能否独立选择算法，并在给定数据范围内完成程序？',
    'software-cup':'能否带着测试结果演示软件，逐项回应赛题需求？',
    'huawei-ict':'能否在实际或模拟环境中完成系统配置，并解释故障定位步骤？',
    embedded:'能否在开发板上完成外设联调，并验证资源消耗？',
    'baidu-star':'能否比较不同解法的复杂度，再用边界用例验证实现？',
    'system-design':'能否调试内核模块，并用可重复的测试定位错误？',
    'robocup-china':'能否把视觉、规划与控制模块接到同一项机器人任务？',
    raicom:'能否先选定赛项，再按其任务验证程序或机器人原型？',
    'datang-cup':'能否在通信或网络实验中核对配置、日志与测量结果？',
    craic:'能否将识别或决策算法接入机器人任务，并验证实际效果？',
    iscc:'能否解释安全挑战涉及的系统机制，记录分析依据？',
    'digital-media':'能否完成可操作的数字作品，并把交互和视觉设计讲清楚？',
    'global-ai':'能否建立模型基线，并用一致的指标比较改进？',
    outsourcing:'能否把企业命题拆成需求、数据接口和可验收的软件交付物？',
    'c4-bigdata':'能否保证数据划分合理，并解释特征选择对结果的影响？',
    'c4-ai':'能否将模型接入完整应用，并演示其使用场景？',
    compiler26:'能否定位编译流程中的错误，并同时验证正确性与性能？',
    cpu26:'能否从指令执行轨迹定位设计错误，并通过测试验证修复？'
  };

  function prepPrompt(c) {
    return prepPrompts[c.id] || '能否根据赛事任务列出所需知识，并独立完成一次小规模验证？';
  }

  function courseComparison(contests) {
    if (contests.length < 2) return '<p class="compare-empty-prompt">再加入一项赛事，即可查看共同课程与各自侧重。</p>';
    const membership = new Map();
    contests.forEach((c,index) => {
      new Set(c.courses).forEach(name => {
        if (!membership.has(name)) membership.set(name, []);
        membership.get(name).push(index);
      });
    });
    const groups = new Map();
    membership.forEach((indices, name) => {
      const key = indices.join(',');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(name);
    });
    const allKey = contests.map((_,i) => i).join(',');
    const common = groups.get(allKey) || [];
    function chips(names) {
      return names.map(name => `<span class="compare-course-chip">${esc(name)}</span>`).join('');
    }
    const shared = common.length ? chips(common) : '<span class="compare-empty">暂无共同课程</span>';
    const pairs = contests.length === 3 ? [[0,1],[0,2],[1,2]].filter(pair => groups.has(pair.join(','))) : [];
    const initials = ['A','B','C'];
    const pairRows = pairs.map(([a,b]) => `<div class="compare-intersection"><strong>仅 ${initials[a]} 与 ${initials[b]} 共有</strong><div>${chips(groups.get([a,b].join(',')))}</div></div>`).join('');
    const own = contests.map((c,i) => {
      const names = groups.get(String(i)) || [];
      return `<article><h4><b>${initials[i]}</b>${esc(c.name)}</h4><p>仅此项关联</p><div>${names.length ? chips(names) : '<span class="compare-empty">所列课程均与其他选项重合</span>'}</div></article>`;
    }).join('');
    const practice = [...membership.keys()].filter(name => coursePractice[name]).map(name => `<li><b>${esc(name)}</b><span>${esc(coursePractice[name])}</span></li>`).join('');
    return `<section class="compare-overlap" aria-label="课程交集与差异"><h3>课程交集与差异</h3><div class="compare-intersection all"><strong>共同课程 · ${common.length} 门</strong><div>${shared}</div></div>${pairRows}<div class="compare-distinct">${own}</div><details><summary>查看这些课程对应的练习</summary><ul>${practice}</ul></details></section>`;
  }

  function renderCompare() {
    syncSavedCompareButtons();
    window.JingtuAdvisor.syncCompare(state.compare);
    $('#compareTray').hidden = !state.compare.length;
    $('#compareCount').textContent = `${state.compare.length} / 3 项`;
    $('#compareNames').innerHTML = state.compare.map(id => `<button data-compare="${esc(id)}" title="移除${esc(byId(id).name)}">${esc(byId(id).name)} <span aria-hidden="true">×</span></button>`).join('');
    if (!$('#compareDialog').open) return;
    const cs = state.compare.map(byId);
    if (!cs.length) { $('#compareDialog').close(); return; }
    const rows = [
      ['方向', c => esc(c.category)],
      ['目录收录', c => `${esc(c.level)} · ${c.catalogNumber ? '目录序号 '+c.catalogNumber : '补充收录'}`],
      ['建议备赛起点', c => grades([recommendedYear(c)])],
      ['已收录赛程', c => (c.competitionDates || []).map(d => esc(d.start===d.end?d.start:d.start+' 至 '+d.end)).join('、') || '见赛事通知'],
      ['报名窗口', c => esc(c.registration.windowText)],
      ['参赛形式', c => `${esc(c.teamFormat)}<br>${esc(c.teamSize)}<br>${esc(c.deliveryMode)}`],
      ['参赛资格', c => esc(c.eligibility)],
      ['交大计算机学院报名提示', c => esc(c.sjtuParticipation.note)],
      ['课程关联', c => c.courses.map(esc).join('、')],
      ['备赛难点自测', c => esc(prepPrompt(c))],
      ['官方入口', c => officialEntry(c) + officialNotice(c)]
    ];
    $('#compareTable').innerHTML = `${courseComparison(cs)}${window.JingtuAdvisor.radar(cs)}<div class="compare-rows" role="region" aria-label="并排对比表" tabindex="0"><table><caption class="sr-only">所选赛事的报名、赛制、课程与备赛难点</caption><thead><tr><th scope="col">对比维度</th>${cs.map(c => `<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,fn]) => `<tr><th scope="row">${label}</th>${cs.map(c => `<td>${fn(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function rememberBrowseState() {
    const {course,search,category,grade,format,saved} = state;
    history.replaceState({...history.state,atlasContest:state.selected,
      atlasFilters:{course,search,category,grade,format,saved}},'');
  }
  let lastFilters, lastAnalysis, lastSaved, lastIds;
  function renderVisibleAnalysis() {
    if ($('#analysis').hidden) return;
    const key = JSON.stringify([lastFilters,lastIds,analysisView]);
    if (key === lastAnalysis) return;
    renderAnalysis();
    lastAnalysis = key;
  }
  function render({selection} = {}) {
    filtered = all.filter(match).sort((a,b)=>(a.professionalPriority-b.professionalPriority)||recommendedYear(a)-recommendedYear(b)||a.catalogNumber-b.catalogNumber);
    const filterKey = JSON.stringify([state.search,state.category,state.course,state.grade,state.format,state.saved]);
    const ids = filtered.map(c=>c.id).join('|');
    if (selection) { state.selected = selection; wheelExpandedId = selection; wheelCollapsed = false; }
    else if ((lastFilters !== filterKey || state.saved) && !filtered.some(c=>c.id===state.selected)) state.selected = filtered[0]?.id;
    if (location.hash.startsWith('#contest/') && !selection && '#contest/'+state.selected !== location.hash) {
      router.replaceAnchor('#explore');
    }
    rememberBrowseState();
    renderList();
    lastFilters = filterKey;
    renderDetail();
    if (ids !== lastIds) {
      lastIds = ids;
      renderStats();
      renderCalendar();
    }
    renderVisibleAnalysis();
    const savedKey = [...saved].join('|');
    if (savedKey !== lastSaved) { lastSaved = savedKey; updateSaved(); }
    renderCompare();
  }
  const allCourseNames = [...new Set(all.flatMap(c => c.courses))].sort((a,b) => a.localeCompare(b,'zh-CN'));
  const gradePlans = [
    {name:'大一', goal:'从一门基础课开始', steps:['选一门已学课程','完成一道往届题','记录解题过程'], focus:['程序设计','数据结构','高等数学']},
    {name:'大二', goal:'确定方向，补齐基础', steps:['选定主攻方向','对照题目补课','完成一次模拟赛'], focus:['算法设计','计算机组成','信息安全']},
    {name:'大三', goal:'把课程知识做成项目', steps:['明确分工','完成可运行原型','准备测试与答辩'], focus:['机器学习','软件工程','嵌入式系统']},
    {name:'大四', goal:'把成果整理为作品', steps:['选与毕业设计相近的题目','复现实验或系统','整理可展示的作品'], focus:['软件工程','操作系统','数据库']}
  ];
  let chosenGrade = 1;
  const planLink = c => `<a href="#contest/${encodeURIComponent(c.id)}" data-plan-link="${esc(c.id)}">${esc(c.name)}</a>`;
  const planOptions = list => list.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');

  function routeMarkup() {
    return `<section class="coursebox" id="gradeRoutes" data-feature-page="gradeRoutes" hidden><h2>按年级规划备赛路线</h2><p>选择年级、方向和已学课程，查看匹配的赛事与备赛建议。</p>
      <div class="grade-tabs" role="group" aria-label="选择年级">${gradePlans.map((g,i)=>`<button type="button" data-plan-grade="${i+1}" aria-pressed="${i+1===chosenGrade}">${g.name}</button>`).join('')}</div>
      <div id="routeGoal"></div><div class="plan-fields"><div class="plan-field"><label for="planCategory">感兴趣的方向</label><select id="planCategory"><option value="">全部方向</option>${planOptions(categories)}</select></div><div class="plan-field"><label for="planCourse">已学课程</label><select id="planCourse"><option value="">全部课程</option>${planOptions(allCourseNames)}</select></div></div>
      <p id="planPractice" hidden></p><p id="routeCount" role="status"></p><div id="routeResults"></div></section>`;
  }

  function updateRoutes() {
    const grade = gradePlans[chosenGrade-1], category = $('#planCategory').value, course = $('#planCourse').value;
    const stageMatches = c => c.courses.filter(name => grade.focus.includes(name)).length;
    const matches = all.filter(c => c.grades.includes(chosenGrade) && (!category || c.category===category) && (!course || c.courses.includes(course)));
    matches.sort((a,b) => Number(recommendedYear(b)===chosenGrade)-Number(recommendedYear(a)===chosenGrade) || stageMatches(b)-stageMatches(a) || a.catalogNumber-b.catalogNumber);
    $('#gradeRoutes').querySelectorAll('[data-plan-grade]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.planGrade)===chosenGrade)));
    $('#routeGoal').innerHTML = `<h3>${grade.goal}</h3><ol class="route-steps">${grade.steps.map(step=>`<li>${step}</li>`).join('')}</ol>`;
    $('#routeCount').textContent = matches.length ? `匹配 ${matches.length} 项 · 优先推荐适合本年级起步的赛事，同组按本阶段相关课程数排序` : '没有匹配赛事，试试选择「全部方向」或「全部课程」。';
    const practice = coursePractice[course];
    $('#planPractice').hidden = !practice;
    $('#planPractice').textContent = practice ? `${course}练习示例：${practice}` : '';
    const cards = matches.map(c => {
      const relevant = course ? [course] : c.courses.filter(k=>grade.focus.includes(k));
      const reason = course ? `关联课程：${esc(course)}。赛事简介：${esc(c.summary)}` : relevant.length ? `与本阶段课程相关：${relevant.map(esc).join('、')}` : `适合${grade.name}，可从${esc(c.courses[0])}入手`;
      return `<article><span class="plan-meta">${esc(c.category)} · ${esc(c.teamFormat)}</span><h4>${planLink(c)}</h4><p>${reason}</p><div class="plan-window"><b>${c.registration.year} 届报名记录</b><span>${esc(c.registration.windowText)}</span></div></article>`;
    });
    $('#routeResults').innerHTML = cards.length ? `<div class="route-cards">${cards.slice(0,3).join('')}</div>${cards.length>3?`<details class="plan-more"><summary>查看其余 ${cards.length-3} 项</summary><div class="route-cards">${cards.slice(3).join('')}</div></details>`:''}` : '';
  }

  function savedMarkup() {
    return `<section class="coursebox" id="savedContests" data-feature-page="savedContests" hidden><div class="saved-heading"><h2>我的收藏</h2><button type="button" id="exportSaved" class="primary">导出收藏 CSV <img src="assets/icons/download.svg" width="17" height="17" alt=""></button></div>
      <div class="plan-fields" id="savedTools"><label>在收藏中搜索<input type="search" id="savedQuery" placeholder="赛事名称或课程" autocomplete="off"></label>
      <div class="plan-field"><label for="savedCategory">按方向筛选</label><select id="savedCategory"><option value="">全部方向</option>${planOptions(categories)}</select></div></div>
      <p id="savedCount" role="status"></p><div id="savedResults"></div></section>`;
  }

  function syncSavedCompareButtons() {
    const savedBox = $('#savedResults');
    if (!savedBox) return;
    for (const b of savedBox.querySelectorAll('[data-compare]')) {
      const active = state.compare.includes(b.dataset.compare);
      b.textContent = active ? '移出对比' : '加入对比';
      b.setAttribute('aria-pressed',String(active));
    }
  }

  function updateSaved() {
    const query = $('#savedQuery').value.trim().toLowerCase(), category = $('#savedCategory').value;
    const collection = all.filter(c => saved.has(c.id));
    const matches = collection.filter(c => (!category || c.category===category) && (!query || [c.name,...c.courses].join(' ').toLowerCase().includes(query)));
    $('#savedTools').hidden = !collection.length;
    $('#exportSaved').disabled = !collection.length;
    $('#exportSaved').title = collection.length ? `导出全部 ${collection.length} 项收藏赛事` : '收藏赛事后即可导出';
    $('#savedCount').textContent = collection.length ? `显示 ${matches.length} / ${collection.length} 项收藏` : '在赛事详情点击「收藏」，即可在这里按方向整理和比较赛事。';
    $('#savedResults').innerHTML = categories.map(cat => {
      const items = matches.filter(c=>c.category===cat);
      if (!items.length) return '';
      const rows = items.map(c => `<div class="saved-row"><div>${planLink(c)}<small>${c.courses.map(esc).join('、')}</small></div><button type="button" class="plan-action" data-compare="${esc(c.id)}"></button></div>`);
      return `<div class="saved-group"><h3>${esc(cat)} <small>${items.length}</small></h3>${rows.join('')}</div>`;
    }).join('') || (collection.length ? '<p>没有匹配的收藏。<button type="button" class="plan-action" id="clearSavedQuery">清除筛选</button></p>' : '<a class="plan-action" href="#explore">去赛事探索</a>');
    syncSavedCompareButtons();
  }

  function setupPlanning(box) {
    box.innerHTML = routeMarkup()+savedMarkup();
    box.addEventListener('click',e => {
      const b = e.target.closest('button,a');
      if (!b) return;
      if (b.dataset.planLink && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault(); navigate(b.dataset.planLink,b); return;
      }
      if (b.dataset.planGrade) { chosenGrade=Number(b.dataset.planGrade); updateRoutes(); return; }
      if (b.id==='clearSavedQuery') {
        $('#savedQuery').value=''; $('#savedCategory').value='';
        $('#savedCategory').dispatchEvent(new Event('change',{bubbles:true})); $('#savedQuery').focus();
      }
    });
    $('#planCourse').addEventListener('change',updateRoutes);
    $('#planCategory').addEventListener('change',updateRoutes);
    $('#savedQuery').addEventListener('input',updateSaved);
    $('#savedCategory').addEventListener('change',updateSaved);
    updateRoutes();
  }

  function toggleCompare(id) {
    if(state.compare.includes(id))state.compare=state.compare.filter(x=>x!==id);
    else if(state.compare.length<3)state.compare.push(id);
    else {toast('最多同时对比 3 项赛事，请先移除一项。');return;}
    renderDetail();renderCompare();
  }
  $('#category').innerHTML+=categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
  ['search','category','grade','format'].forEach(key=>$('#'+key).addEventListener(key==='search'?'input':'change',()=>{state[key]=$('#'+key).value.trim();render();}));
  $('#savedOnly').addEventListener('change',()=>{state.saved=$('#savedOnly').checked;render();});
  $('#clearCourse').addEventListener('click',()=>{state.course='';render();});
  $('#reset').addEventListener('click',()=>{clearFilters();render();});
  $('#calendarYear').addEventListener('change',()=>{state.year=Number($('#calendarYear').value);state.month=null;renderCalendar();});
  $('#clearMonth').addEventListener('click',()=>{state.month=null;renderCalendar();});
  $('#clearCompare').addEventListener('click',()=>{state.compare=[];renderDetail();renderCompare();});
  $('#openCompare').addEventListener('click',()=>{$('#compareDialog').showModal();renderCompare();});
  $('#closeCompare').addEventListener('click',()=>$('#compareDialog').close());
  $('#contestList').addEventListener('click', event => {
    const button = event.target.closest('[data-catalog-detail]');
    if (button) {
      event.preventDefault();
      event.stopPropagation();
      navigate(button.dataset.catalogDetail,button);
      return;
    }
    const viewing = event.target.closest('.wf-viewing');
    if (viewing) {
      window.JingtuContestList.expandId?.(state.selected, {center:true});
      return;
    }
    const wheelCard = event.target.closest('.catalog-cycle-viewport [data-select], .catalog-cycle-viewport [data-catalog-mirror-id]');
    if (wheelCard) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopPropagation();
      const id = wheelCard.dataset.select || wheelCard.dataset.catalogMirrorId;
      if (id && !wheelCard.classList.contains('is-expanded')) {
        window.JingtuContestList.expandId?.(id, {center:true, clickedEl:wheelCard});
      }
      return;
    }
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-select],[data-save],[data-compare],[data-category],[data-course],[data-month],[data-reset],[data-calendar-contest]');
    if(!b)return;
    if(b.dataset.select) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (b.classList.contains('is-expanded')) return;
      e.preventDefault();
      wheelCollapsed = false;
      navigate(b.dataset.select,b);
    }
    else if(b.dataset.save){const id=b.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);try{localStorage.setItem('jingtu.saved.v1',JSON.stringify([...saved]));}catch{toast('此浏览器无法保存收藏，当前页面仍可使用。');}render();}
    else if(b.dataset.compare)toggleCompare(b.dataset.compare);
    else if(b.hasAttribute('data-reset')){clearFilters();render();}
    else if(b.dataset.category){
      clearFilters();
      state.category = b.dataset.category;
      syncControls();
      render(); router.go('#explore');
    }
    else if(b.dataset.contest && b.closest('#courseCloud')) location.hash='#contest/'+encodeURIComponent(b.dataset.contest);
    else if(b.dataset.course && b.closest('#courseCloud')) changeCloudFocus(b.dataset.course,b);
    else if(b.dataset.course){companionCourse='';state.course=b.dataset.course;render();router.go('#explore');}
    else if(b.dataset.month){state.month=state.month===Number(b.dataset.month)?null:Number(b.dataset.month);renderCalendar();}
    else if(b.dataset.calendarContest && !e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(b.dataset.calendarContest,b);}
  });
  const directory = $('.nav-directory');
  if (directory) {
    directory.addEventListener('click', event => {
      if (event.target.closest('a')) directory.open = false;
    });
    document.addEventListener('click', event => {
      if (directory.open && !directory.contains(event.target)) directory.open = false;
    });
    directory.addEventListener('keydown', event => {
      if (event.key === 'Escape' && directory.open) {
        directory.open = false;
        directory.querySelector('summary').focus();
      }
    });
  }
  function exportSavedContests() {
    const collection=all.filter(contest=>saved.has(contest.id));
    if (!collection.length) { toast('请先收藏赛事'); return; }
    const cols=['赛事','榜单序号','方向','级别','建议年级','报名届次','报名窗口','交大校内资料说明','附加报名记录','开始日期','截止日期','日期核验','建议备赛起点','已收录比赛日期','赛程来源','个人/团队','人数','线上/线下','课程关联','官网','官网状态','官网核查日期','交大资料链接','资料核查日期','活动类型','专业定位','交大校内报名状态','交大计算机学院报名提示','学院认定说明','本科适用范围','计算机学生参与方向','全国获奖数据状态','获奖数据来源','交大获奖记录'];
    const rows=collection.map(c=>[c.name,c.catalogNumber,c.category,c.level,grades(c.grades),c.registration.edition,c.registration.windowText,schoolResourceInfo(c).note,(c.registration.additionalWindows || []).map(w=>`${w.label}: ${w.start || '开始日待核实'} — ${w.end || '截止日待核实'}`).join('；'),c.registration.start,c.registration.end,c.registration.status,grades([recommendedYear(c)]),(c.competitionDates || []).map(d=>[d.label,d.start,d.end].join(' / ')).join('；'),(c.competitionDates || []).map(d=>d.sourceUrl).join(' | '),c.teamFormat,c.teamSize,c.deliveryMode,c.courses.join('、'),c.officialUrl || '赛事官网暂不可访问',c.officialLink?.note || '',c.officialLink?.checkedAt || '',schoolResourceInfo(c).entries.map(e=>e.url).join(' | '),data.meta.accessed,c.activityType,c.professionalFocus,c.sjtuParticipation.status,c.sjtuParticipation.note,c.sjtuParticipation.recognitionNote,c.undergraduateScope,c.studentFit?.note,(window.COMPETITION_RESULTS || []).find(r=>r.contestId===c.id)?.status,(window.COMPETITION_RESULTS || []).find(r=>r.contestId===c.id)?.source,(window.SJTU_EVIDENCE?.awards || []).filter(r=>r.contestId===c.id).map(r=>`${r.year} / ${r.scope || ''} / ${r.breakdown || r.award || ''} / ${r.count ?? ''}${r.unit || ''} / ${r.source}`).join('；')]);
    const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    const blob=new Blob(['\ufeff'+[cols,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='竞途-已收藏赛事.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(`已导出 ${collection.length} 项收藏赛事`);
  }
  document.addEventListener('click',event=>{ if (event.target.closest('#exportSaved')) exportSavedContests(); });
  window.JingtuCourseMatch.mount($('#learningMatch'), all, id =>
    navigate(id,$('#learningMatch [data-match-contest="'+CSS.escape(id)+'"]')), id => state.compare.includes(id));
  const schoolSources = window.SJTU_EVIDENCE;
  $('#sjtuGuide .school-resource-links').innerHTML = [
    [schoolSources.generalChannel,'校内科创赛事平台'],
    [schoolSources.schoolPolicy,'2027 届科技创新特长生审核通知'],
    [schoolSources.collegePolicy,'计算机学院 2027 届推免办法']
  ].map(([url,label]) => `<a href="${safeUrl(url)}" target="_blank" rel="noopener">${esc(label)} ${ext}</a>`).join('');
  window.JingtuAdvisor.mountAwards($('#advisorAwards'));
  setupPlanning($('#planning'));
  document.addEventListener('jingtu:pagechange', () => {
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  });
  router.start(byId, (route, missing, initial, restore) => {
    const courseView = Object.keys(courseViewRoutes).find(view => courseViewRoutes[view] === '#'+route.page) || analysisView;
    const changedView = courseView !== analysisView;
    analysisView = courseView;
    if ((restore || initial) && history.state?.atlasFilters) {
      Object.assign(state,history.state.atlasFilters);
      syncControls();
    }
    const selection = route.id || ((restore || initial) && history.state?.atlasContest);
    if (route.id && !match(byId(route.id))) clearFilters();
    if (initial || restore || selection || changedView) render({selection});
    else {
      rememberBrowseState();
      renderVisibleAnalysis();
    }
    if (missing) toast('已打开赛事目录。');
  });
})();
