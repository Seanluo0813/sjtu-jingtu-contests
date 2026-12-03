(() => {
  'use strict';
  const data = window.CONTEST_DATA;
  // Fail closed: only reviewed 2026 editions may enter any view or CSV.
  const all = data.contests.filter(c => c.registration?.year === 2026 && c.yearVerification?.year === 2026 && c.yearVerification?.status === 'verified' && c.evidence?.some(e => e.eventYear === 2026) && /^https:\/\//.test(c.officialUrl || '') && ['verified','updated'].includes(c.officialLink?.status));
  const $ = s => document.querySelector(s);
  const header = $('header');
  const syncHeaderHeight = () => document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  syncHeaderHeight();
  new ResizeObserver(syncHeaderHeight).observe(header);
  const esc = v => String(v ?? '').replace(/[^；。]*?(?:待核实|未核实|未核验|待核验|未核到)[^；。]*/g,'详见赛事通知').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const grades = v => v.map(n => ['','大一','大二','大三','大四'][n]).join(' / ');
  const ext = '<img src="assets/icons/external.svg" width="14" height="14" alt="">';
  const categories = ['算法编程','数据智能','硬件系统','工程开发','网络安全'];
  const byId = id => all.find(c => c.id === id);
  const safeUrl = value => /^https?:\/\//.test(value || '') ? esc(value) : '#sources';
  function officialEntry(c, className = '') {
    if (!c.officialUrl) return `<span class="official-unavailable" role="status">官网暂不可用</span>`;
    return `<a class="${esc(className)}" href="${safeUrl(c.officialUrl)}" target="_blank" rel="noopener">${esc(c.officialLink?.label || '前往赛事官网')} ${ext}</a>`;
  }
  function officialNotice(c) {
    const info = c.officialLink;
    if (!info) return '';
    return `<p class="official-note">${esc(info.note)} <span>核查：${esc(info.checkedAt)}</span>${info.reference && !c.officialUrl ? ` <a href="${safeUrl(info.reference.url)}" target="_blank" rel="noopener">${esc(info.reference.label)}</a>` : ''}</p>`;
  }
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem('jingtu.saved.v1') || '[]').filter(id => byId(id))); } catch {}
  const state = {course:'', search:'', category:'', grade:'', format:'', saved:false, selected:all[0]?.id, compare:[], month:null, year:null};
  let filtered = all;
  let toastTimer;
  const toast = message => { $('#toast').textContent = message; $('#toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2400); };
  const count = (list, field) => list.reduce((result,c) => { for (const value of [].concat(c[field] || [])) result[value] = (result[value] || 0) + 1; return result; }, {});
  function match(c) {
    const text = [c.name,c.catalogName,c.category,c.summary,...c.courses,...(c.tags || [])].join(' ').toLowerCase();
    return (!state.course || c.courses.includes(state.course)) && (!state.search || text.includes(state.search.toLowerCase())) && (!state.category || c.category === state.category) && (!state.grade || c.grades.includes(Number(state.grade))) && (!state.format || c.teamFormat.includes(state.format)) && (!state.saved || saved.has(c.id));
  }
  function syncControls() { for (const key of ['search','category','grade','format']) $('#' + key).value = state[key]; $('#savedOnly').checked = state.saved; }
  function clearFilters() { Object.assign(state,{course:'',search:'',category:'',grade:'',format:'',saved:false}); syncControls(); }
  function navigate(id, reset = false) {
    if (!byId(id)) return;
    if (reset) clearFilters();
    state.selected = id;
    render({syncRoute:false});
    const hash = '#contest/' + encodeURIComponent(id);
    if (location.hash !== hash) history.pushState(null, '', hash);
    const target = window.matchMedia('(max-width: 700px)').matches ? $('#detail') : $('#explore');
    target.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    if (target.id === 'detail') target.focus({preventScroll:true});
  }
  function recommendedYear(c){
    if(/蓝桥|天梯|数学建模|计算机设计/.test(c.name))return 1;
    if(/ICPC|信息安全|电子设计/.test(c.name))return 2;
    if(/大数据|人工智能|网络|服务外包|ICT/.test(c.name))return 3;
    return 4;
  }
  let autoPaused=false,autoDirection=1,lastAutoTime=0,manualUntil=0;
  const scrollingList=$('#contestList');
  const pauseControl=document.createElement('button');pauseControl.type='button';pauseControl.className='auto-scroll-toggle';pauseControl.textContent='暂停自动滚动';
  scrollingList.before(pauseControl);
  pauseControl.onclick=()=>{autoPaused=!autoPaused;pauseControl.textContent=autoPaused?'开启自动滚动':'暂停自动滚动'};
  ['wheel','touchstart','keydown','click'].forEach(type=>scrollingList.addEventListener(type,()=>{manualUntil=performance.now()+8000},{passive:true}));
  function tickList(now){
    const elapsed=Math.min(now-lastAutoTime,50);lastAutoTime=now;
    const rect=scrollingList.getBoundingClientRect();
    if(!autoPaused&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&now>manualUntil&&!scrollingList.matches(':hover,:focus-within')&&rect.top<innerHeight&&rect.bottom>0){
      scrollingList.scrollTop+=autoDirection*elapsed*.018;
      if(scrollingList.scrollTop>=scrollingList.scrollHeight-scrollingList.clientHeight-1)autoDirection=-1;
      if(scrollingList.scrollTop<=0)autoDirection=1;
    }
    requestAnimationFrame(tickList);
  }
  requestAnimationFrame(tickList);
  function renderList() {
    $('#activeCourse').hidden=!state.course;$('#clearCourse').textContent=state.course+' ×';
    $('#listCount').textContent = filtered.length;
    $('#resultStatus').textContent = `找到 ${filtered.length} 项赛事，共收录 ${all.length} 项 ${state.course ? ' · 课程精确匹配「'+state.course+'」' : ' · 点击赛事查看规则、报名窗口与课程关联'}`;
    $('#contestList').innerHTML = filtered.length ? filtered.map(c => `<button type="button" class="contest-item ${c.id === state.selected ? 'active':''}" data-select="${esc(c.id)}" aria-pressed="${c.id === state.selected}"><span class="category-label">${esc(c.category)} · ${["","大一入门","大二进阶","大三实践","大四综合"][recommendedYear(c)]} <span>${saved.has(c.id)?'已收藏':''}</span></span><strong class="item-title">${esc(c.name)}</strong><span class="item-meta">${esc(c.teamFormat)} · ${esc(c.teamSize)}</span><span class="item-arrow" aria-hidden="true">↗</span></button>`).join('') : '<div class="empty-state"><h3>没有匹配的赛事</h3><p>试试减少筛选条件，或换个课程关键词。</p><button class="textbutton" data-reset>重置筛选</button></div>';
  }
  function renderDetail() {
    const c = filtered.find(c => c.id === state.selected);
    if (!c) { $('#detail').innerHTML = '<div class="empty-state"><span class="empty-icon">⌕</span><h3>等待一个新的方向</h3><p>调整筛选条件，继续寻找适合你的竞赛。</p></div>'; return; }
    const r = c.registration;
    $('#detail').innerHTML = `<div class="detail-heading"><div><p class="detail-category">${esc(c.category)} · ${["","大一入门","大二进阶","大三实践","大四综合"][recommendedYear(c)]} <span>CATALOG / ${String(c.catalogNumber).padStart(2,'0')}</span></p><h2>${esc(c.name)}</h2></div><button class="savebutton ${saved.has(c.id)?'is-saved':''}" data-save="${esc(c.id)}" aria-pressed="${saved.has(c.id)}">${saved.has(c.id)?'★ 已收藏':'☆ 收藏'}</button></div>
      <div class="badges"><span class="badge red">2026 当届资料</span><span class="badge">${esc(c.teamFormat)}</span><span class="badge">${esc(c.deliveryMode)}</span></div><p class="detail-summary">${esc(c.summary)}</p>
      <div class="detail-actions">${officialEntry(c, 'primary')}<button class="secondary" data-compare="${esc(c.id)}" aria-pressed="${state.compare.includes(c.id)}">${state.compare.includes(c.id)?'已加入对比 ✓':'＋ 加入对比'}</button></div>
      <div class="info-grid"><div class="info-card"><span>报名时间窗口</span><strong>${esc(r.windowText)}</strong>${(r.additionalWindows || []).map(w=>`<small class="window-extra">${esc(w.label)}：${esc(w.start || '开始日待核实')} — ${esc(w.end || '截止日待核实')}</small>`).join('')}<small>${esc(r.edition || r.year || '届次待核验')}${r.status === 'complete'?' · 已核实完整区间':r.status === 'partial'?' · 仅核实部分日期':' · 完整日期待核验'}</small></div><div class="info-card"><span>适合年级 · 学习建议</span><strong>${grades(c.grades)}</strong><small>${esc(c.gradeReason || '结合课程基础与备赛任务整理')}</small></div><div class="info-card"><span>组队与赛制</span><strong>${esc(c.teamSize)}</strong><small>${esc(c.deliveryMode)}</small></div><div class="info-card"><span>参赛资格</span><strong>${esc(c.eligibility)}</strong><small>详细资格以所链接届次章程为准</small></div></div>
      <section class="detail-section"><div class="detail-section-head"><h3>这些课程，可以成为你的起点</h3><span>项目整理的课程关联</span></div><div class="course-tags">${c.courseRelation.map(x => `<div class="course-item"><strong>${esc(x.course)}</strong><p>${esc(x.use)}</p></div>`).join('')}</div></section>
      <section class="detail-section evidence-section"><h3>赛事资料</h3><p class="detail-note">${esc(r.note)} ${esc(c.levelNote || 'A类认定请查询所在学校的竞赛目录。')}</p><div class="evidence-list">${c.evidence.map(e => e.linkUnavailable ? `<div class="evidence-unavailable"><span>${esc(e.title)}<small>当届来源 · 链接暂不可用：${esc(e.linkUnavailable)}</small></span></div>` : `<a href="${safeUrl(e.url)}" target="_blank" rel="noopener"><span>${esc(e.title)}<small>${esc((e.supports || []).join('、'))} · ${esc(e.accessed)}${e.accessNote?' · '+esc(e.accessNote):''}</small></span>${ext}</a>`).join('')}</div></section>`;
  }
  function validRange(c) { const r=c.registration; return r.status==='complete' && /^\d{4}-\d{2}-\d{2}$/.test(r.start || '') && /^\d{4}-\d{2}-\d{2}$/.test(r.end || '') && r.start<=r.end; }
  // Date strings use calendar-year boundaries, even when the competition season spans years.
  function overlaps(c,year,month) { if(!validRange(c))return false; const from=`${year}-${String(month).padStart(2,'0')}-01`; const next=month===12?`${year+1}-01-01`:`${year}-${String(month+1).padStart(2,'0')}-01`;return c.registration.start<next&&c.registration.end>=from; }
  function calendarRecords(c) {
    return [c, ...(c.registration.additionalWindows || []).map(r => ({...c, registration:{...c.registration,...r,edition:c.registration.edition + ' · ' + (r.label || '其他报名阶段')}}))];
  }
  function renderCalendar() {
    const records = filtered.flatMap(calendarRecords);
    const years = [...new Set(all.flatMap(calendarRecords).flatMap(c => [c.registration.start,c.registration.end].filter(Boolean).map(d => Number(d.slice(0,4)))))].sort((a,b)=>b-a);
    if(!years.length)years.push(Number(data.meta.referenceYear || 2026));
    if(!state.year)state.year=years[0];
    $('#calendarYear').innerHTML=years.map(y=>`<option value="${y}" ${y===state.year?'selected':''}>${y} 年日期记录</option>`).join('');
    const yearEntries=records.filter(c=>validRange(c)&&Array.from({length:12},(_,i)=>i+1).some(m=>overlaps(c,state.year,m)));
    $('#monthGrid').innerHTML=Array.from({length:12},(_,i)=>{const n=new Set(yearEntries.filter(c=>overlaps(c,state.year,i+1)).map(c=>c.id)).size;return `<button class="month-cell ${state.month===i+1?'active':''} ${n?'has-records':''}" data-month="${i+1}" aria-pressed="${state.month===i+1}"><span>${String(i+1).padStart(2,'0')} 月</span><strong>${n}</strong><small>${n?'项报名窗口':''}</small></button>`;}).join('');
    const entries=yearEntries.filter(c=>!state.month||overlaps(c,state.year,state.month)).sort((a,b)=>a.registration.start.localeCompare(b.registration.start));
    const partial=records.filter(c=>!validRange(c)&&[c.registration.start,c.registration.end].some(d=>d?.startsWith(String(state.year)) && (!state.month||Number(d.slice(5,7))===state.month)));
    const unknown=filtered.filter(c=>!calendarRecords(c).some(validRange)).length;
    $('#clearMonth').textContent=state.month?'查看全年':'全年';
    $('#calendarList').innerHTML=`<div class="calendar-caption">${state.year} 年${state.month?' '+state.month+' 月':''} · ${new Set(entries.map(c=>c.id)).size} 项赛事的完整窗口${partial.length?' · '+partial.length+' 项单端日期':''}<span>${unknown} 项日期详见赛事通知</span></div>`+(entries.length||partial.length ? [...entries,...partial].map(c=>`<a class="calendar-entry" href="#contest/${encodeURIComponent(c.id)}" data-calendar-contest="${esc(c.id)}"><div class="calendar-name"><strong>${esc(c.name)}</strong><small>${esc(c.registration.edition)}</small></div><div class="calendar-date"><small>报名时间</small>${esc(c.registration.start || '开始日待核验')} <span>—</span> ${esc(c.registration.end || '截止日待核验')}</div><span class="calendar-note">${validRange(c)?'查看赛事 ↗':'仅部分日期 ↗'}</span></a>`).join('') : '<div class="empty-state compact"><p>此范围暂无已核实的报名日期，试试其他年份或月份。</p></div>');
    window.JingtuSelects?.refresh();
  }
  function renderAnalysis() {
    const total=filtered.length, counts=count(filtered,'category'), courseCounts=count(filtered,'courses');
    $('#statTotal').textContent=total;$('#statCategories').textContent=Object.keys(counts).length;$('#statCourses').textContent=Object.keys(courseCounts).length;
    const teams=filtered.filter(c=>c.teamFormat.includes('团队')).length; $('#statTeam').textContent=teams;
    $('#courseCloud').innerHTML=Object.entries(courseCounts).sort((a,b)=>b[1]-a[1]).map(([name,n])=>`<button class="course-word" data-course="${esc(name)}" style="--weight:${n/Math.max(...Object.values(courseCounts))}" title="${esc(name)} · ${n}项关联赛事" aria-label="${esc(name)}：${n}项关联赛事，点击筛选">${esc(name)}<sup>${n}</sup></button>`).join('') || '<p class="muted">暂无课程关联</p>';
    requestAnimationFrame(layoutCourseCloud);
  }
  const cloudViewport = $('#courseCloudViewport');
  const cloud = $('#courseCloud');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const cloudHash=text=>[...text].reduce((hash,char)=>(Math.imul(hash,31)+char.codePointAt(0))>>>0,7);

  let bounds = null, fitScale = 1, minScale = 1, maxScale = 1;
  let scale = 1, inputScale = 1, targetScale = 1, velocity = 0;
  let originX = 0, originY = 0, anchorX = 0, anchorY = 0;
  let animation = 0, releaseTimer = 0, previousTime = 0;
  const inset = 10;

  function paintScale(next) {
    // Keep the point under the cursor steady until a word reaches the inset.
    const ratio = next / scale;
    originX = clamp(anchorX - (anchorX - originX) * ratio,
      inset - bounds.left * next, cloudViewport.clientWidth - inset - bounds.right * next);
    originY = clamp(anchorY - (anchorY - originY) * ratio,
      inset - bounds.top * next, cloudViewport.clientHeight - inset - bounds.bottom * next);
    scale = next;
    cloud.style.transform = `translate(${originX}px, ${originY}px) scale(${scale})`;
  }

  function fitCloud(words) {
    cancelAnimationFrame(animation);
    clearTimeout(releaseTimer);
    animation = 0;
    velocity = 0;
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
    scale = Math.min(1, width / 700, height / 700, fitScale * .82);
    minScale = scale * .72;
    maxScale = Math.min(fitScale * .93, scale * 2.25);
    inputScale = targetScale = scale;
    anchorX = width / 2;
    anchorY = height / 2;
    originX = anchorX - scale * (bounds.left + bounds.right) / 2;
    originY = anchorY - scale * (bounds.top + bounds.bottom) / 2;
    paintScale(scale);
  }

  function animateScale(time) {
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

  cloudViewport.addEventListener('wheel', event => {
    if (!event.deltaY || !bounds || !cloud.querySelector('.course-word')) return;
    event.preventDefault();
    const rect = cloudViewport.getBoundingClientRect();
    anchorX = event.clientX - rect.left;
    anchorY = event.clientY - rect.top;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
    const delta = clamp(event.deltaY * unit, -180, 180);
    inputScale = clamp(inputScale * Math.exp(-delta * .0007), minScale * .7, maxScale * 1.3);
    const rest = clamp(inputScale, minScale, maxScale);
    clearTimeout(releaseTimer);
    if (reduceMotion.matches) {
      cancelAnimationFrame(animation);
      animation = 0;
      velocity = 0;
      inputScale = targetScale = rest;
      paintScale(rest);
      return;
    }
    // Apply resistance beyond either resting limit, then release when the wheel stops.
    targetScale = rest + (inputScale - rest) * .22;
    function startSpring() {
      if (animation) return;
      previousTime = performance.now();
      animation = requestAnimationFrame(animateScale);
    }
    startSpring();
    if (inputScale !== rest) {
      releaseTimer = setTimeout(() => {
        inputScale = targetScale = rest;
        startSpring();
      }, 150);
    }
  }, {passive: false});
  function layoutCourseCloud() {
    const cloud=$('#courseCloud'), words=[...cloud.querySelectorAll('.course-word')];
    words.sort((a,b)=>(b.dataset.course==='程序设计')-(a.dataset.course==='程序设计'));
    // Stable per-word offsets stagger horizontal labels without reshuffling on each render.
    let layout=null;
    for(let attempt=0;words.length&&attempt<30;attempt++){
      const placed=[];let success=true;
      for(let index=0;index<words.length;index++){
        const word=words[index],weight=Number(word.style.getPropertyValue('--weight'));
        const seed=cloudHash(word.dataset.course);
        word.style.fontSize=((23+weight*38)*Math.pow(.95,attempt))+'px';
        word.style.position='absolute';
        const w=word.offsetWidth,h=word.offsetHeight;
        const gap=9+seed%10;
        const phase=(seed%360)*Math.PI/180;
        const offsetX=index?((seed%241)-120):0,offsetY=index?((Math.floor(seed/241)%181)-90):0;
        let found=false;
        for(let t=0;t<(index?22000:1);t++){
          const angle=phase+t*.19,r=index?2.8*Math.sqrt(t):0;
          const x=350+offsetX+r*Math.cos(angle)-w/2,y=350+offsetY+r*Math.sin(angle)-h/2;
          if(Math.max(...[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>Math.hypot(a-350,b-350)))>338)continue;
          if(placed.some(p=>x<p.x+p.w+gap&&x+w+gap>p.x&&y<p.y+p.h+gap&&y+h+gap>p.y))continue;
          placed.push({x,y,w,h});found=true;break;
        }
        if(!found){success=false;break;}
      }
      if(success){layout=placed;break;}
    }
    cloud.classList.toggle('cloud-fallback',words.length>0&&!layout);
    if(layout)layout.forEach((p,i)=>{words[i].style.left=p.x+'px';words[i].style.top=p.y+'px'});
    fitCloud(words);
  }
  let cloudLayoutFrame;
  new ResizeObserver(()=>{
    cancelAnimationFrame(cloudLayoutFrame);
    cloudLayoutFrame=requestAnimationFrame(layoutCourseCloud);
  }).observe(cloudViewport);
  document.fonts?.ready.then(()=>requestAnimationFrame(layoutCourseCloud));
  function renderCompare() {
    $('#compareTray').hidden=!state.compare.length;
    $('#compareCount').textContent=`${state.compare.length} / 3 项`;
    $('#compareNames').innerHTML=state.compare.map(id=>`<button data-compare="${esc(id)}" title="移除${esc(byId(id).name)}">${esc(byId(id).name)} <span aria-hidden="true">×</span></button>`).join('');
    if(!$('#compareDialog').open)return;
    const cs=state.compare.map(byId);
    if(!cs.length){$('#compareDialog').close();return;}
    const rows=[['备赛难度（编辑估计）',c=>`${Math.min(5,2+Math.ceil(c.courses.length/3))} / 5 · 按关联课程数量估计，非官方评级`],['方向',c=>esc(c.category)],['赛事级别',c=>`2026 当届资料 · 序号 ${c.catalogNumber}`],['建议年级',c=>grades(c.grades)],['报名窗口',c=>esc(c.registration.windowText)],['参赛形式',c=>`${esc(c.teamFormat)}<br>${esc(c.teamSize)}<br>${esc(c.deliveryMode)}`],['参赛资格',c=>esc(c.eligibility)],['课程关联',c=>c.courses.map(esc).join('、')],['官方入口',c=>officialEntry(c)+officialNotice(c)]];
    $('#compareTable').innerHTML=`<table><caption class="sr-only">已选赛事的级别、年级、窗口、形式与课程对比</caption><thead><tr><th scope="col">对比维度</th>${cs.map(c=>`<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,fn])=>`<tr><th scope="row">${label}</th>${cs.map(c=>`<td>${fn(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function render({syncRoute=true} = {}) {
    document.querySelectorAll('[data-orbit-category]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.orbitCategory === state.category));
    });
    filtered=all.filter(match).sort((a,b)=>recommendedYear(a)-recommendedYear(b)||a.catalogNumber-b.catalogNumber);
    if(!filtered.some(c=>c.id===state.selected))state.selected=filtered[0]?.id;
    if(syncRoute && location.hash.startsWith('#contest/')) {
      const next=state.selected ? '#contest/'+encodeURIComponent(state.selected) : '#explore';
      if(location.hash!==next)history.replaceState(null,'',next);
    }
    renderList();renderDetail();renderCalendar();renderAnalysis();renderCompare();renderPlanning();
  }
  let chosenCourse='',chosenContest='',chosenGrade=1;
  function renderPlanning(){
    let box=$('#planning');if(!box){box=document.createElement('section');box.id='planning';$('#analysis').after(box);}
    const courses=['程序设计','数据结构','算法设计','计算机组成','操作系统','计算机网络','数据库','软件工程','人工智能','机器学习','信息安全','嵌入式系统'];
    const goals=['打基础，找兴趣','形成主攻方向','完成综合项目，冲刺成果','结合毕设与科研，沉淀作品'];
    const names=[/蓝桥|天梯|数学建模|计算机设计/,/ICPC|数学建模|信息安全|电子设计|计算机设计/,/大数据|人工智能|网络|服务外包|ICT/,/设计|创新|软件|系统/];
    const recommended=all.filter(c=>names[chosenGrade-1].test(c.name));
    box.innerHTML=`<div class="coursebox"><h2>课程 × 赛事关联矩阵</h2><p>深色表示已有课程关联，浅色表示未标注。点击行列交叉查看；不将未标注解读为弱关联。</p><div class="matrix-scroll"><table class="matrix"><thead><tr><th>课程 / 赛事</th>${all.map(c=>`<th><button data-mcontest="${esc(c.id)}">${esc(c.name)}</button></th>`).join('')}</tr></thead><tbody>${courses.map(course=>`<tr class="${chosenCourse===course?'selected':''}"><th><button data-mcourse="${course}">${course}</button></th>${all.map(c=>`<td class="${c.courses.includes(course)?'linked':''} ${chosenContest===c.id?'selected':''}"><button data-mcontest="${c.id}" aria-label="${course}与${esc(c.name)}：${c.courses.includes(course)?'有关联':'未标注'}">${c.courses.includes(course)?'●':'—'}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="coursebox"><h2>按年级规划备赛路线</h2><p>学习路线建议，不代表报名资格或官方难度评级。</p><div class="grade-tabs">${[1,2,3,4].map(n=>`<button data-plan-grade="${n}" aria-pressed="${n===chosenGrade}">${['','大一','大二','大三','大四'][n]}</button>`).join('')}</div><h3>${goals[chosenGrade-1]}</h3><div class="route-cards">${recommended.map(c=>`<article><a href="#contest/${c.id}">${esc(c.name)}</a><p>${esc(c.registration.windowText)}</p><small>建议基础：${esc(c.courses.slice(0,3).join('、'))}</small></article>`).join('')}</div></div>
    <div class="coursebox"><h2>我的收藏 · 分类整理</h2><p>按方向归类，可直接加入赛事对比。</p>${categories.map(cat=>{const cs=all.filter(c=>saved.has(c.id)&&c.category===cat);return cs.length?`<h3>${cat}</h3>${cs.map(c=>`<div class="saved-row"><a href="#contest/${c.id}">${esc(c.name)}</a><button data-compare="${c.id}">${state.compare.includes(c.id)?'移出对比':'加入对比'}</button></div>`).join('')}`:''}).join('')||'<p>收藏感兴趣的赛事后，将显示在这里。</p>'}</div>`;
    box.querySelectorAll('[data-mcourse]').forEach(b=>b.onclick=()=>{chosenCourse=b.dataset.mcourse;renderPlanning()});
    box.querySelectorAll('[data-mcontest]').forEach(b=>b.onclick=()=>{chosenContest=b.dataset.mcontest;renderPlanning()});
    box.querySelectorAll('[data-plan-grade]').forEach(b=>b.onclick=()=>{chosenGrade=Number(b.dataset.planGrade);renderPlanning()});
  }
  function toggleCompare(id) {
    if(state.compare.includes(id))state.compare=state.compare.filter(x=>x!==id);
    else if(state.compare.length<3)state.compare.push(id);
    else {toast('最多同时对比 3 项赛事，请先移除一项。');return;}
    renderDetail();renderCompare();
  }
  $('#category').innerHTML+=categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
  $('#orbitNodes').innerHTML=categories.map((c,i)=>`<button class="orbit-node n${i+1}" data-orbit-category="${esc(c)}"><strong>${esc(c)}</strong><small>${all.filter(x=>x.category===c).length} 项赛事</small></button>`).join('');
  $('#sourceSummary').innerHTML=`<a class="source-link" href="${safeUrl(data.meta.catalogUrl)}" target="_blank" rel="noopener">竞赛目录基准 · ${data.meta.catalogCount || 84} 个母项 ${ext}</a><p>优先计算机专业核心方向，当前收录 ${all.length} 个 2026 赛事／赛项，对应 ${new Set(all.map(c=>c.catalogNumber)).size} 个目录母项；同一系列的独立赛项分开展示。</p><p><strong>只收录已查到可靠 2026 当届信息的比赛。</strong>查不到当届信息、官网不可用或偏离计算机技术方向的均不收录；未核实报名日期保留空值。2027 届不纳入。跨年赛季保留真实报名年份。</p><p>2023—2025 年目录材料仅用于核对赛事归属，不作为本届报名或赛制数据。五大分类、年级建议与课程关联由本项目整理；A 类认定以本校政策为准。</p><div class="source-date">2026 资料核对日期 <strong>${esc(data.meta.accessed)}</strong></div><p>官网不可用的赛事已整项剔除；保留条目的官网均已通过本次浏览器核查。<a href="official-link-audit.html" target="_blank" rel="noopener">官网核查结果</a> · <a href="catalog-audit.md" target="_blank" rel="noopener">目录筛选记录</a></p>`;
  ['search','category','grade','format'].forEach(key=>$('#'+key).addEventListener(key==='search'?'input':'change',()=>{state[key]=$('#'+key).value.trim();render();}));
  $('#savedOnly').addEventListener('change',()=>{state.saved=$('#savedOnly').checked;render();});
  $('#clearCourse').addEventListener('click',()=>{state.course='';render();});
  $('#reset').addEventListener('click',()=>{clearFilters();render();});
  $('#calendarYear').addEventListener('change',()=>{state.year=Number($('#calendarYear').value);state.month=null;renderCalendar();});
  $('#clearMonth').addEventListener('click',()=>{state.month=null;renderCalendar();});
  $('#clearCompare').addEventListener('click',()=>{state.compare=[];renderDetail();renderCompare();});
  $('#openCompare').addEventListener('click',()=>{$('#compareDialog').showModal();renderCompare();});
  $('#closeCompare').addEventListener('click',()=>$('#compareDialog').close());
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-select],[data-save],[data-compare],[data-category],[data-orbit-category],[data-orbit-all],[data-course],[data-month],[data-reset],[data-calendar-contest]');
    if(!b)return;
    if(b.dataset.select)navigate(b.dataset.select);
    else if(b.dataset.save){const id=b.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);try{localStorage.setItem('jingtu.saved.v1',JSON.stringify([...saved]));}catch{toast('此浏览器无法保存收藏，当前页面仍可使用。');}render();}
    else if(b.dataset.compare)toggleCompare(b.dataset.compare);
    else if(b.hasAttribute('data-reset')){clearFilters();render();}
    else if(b.hasAttribute('data-orbit-all')){
      if(state.category){state.category='';syncControls();render({syncRoute:false});}
      $('#explore').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    }
    else if(b.dataset.category||b.dataset.orbitCategory){clearFilters();state.category=b.dataset.category||b.dataset.orbitCategory;syncControls();render();$('#explore').scrollIntoView({behavior:'smooth'});}
    else if(b.dataset.course){state.course=b.dataset.course;render();$('#explore').scrollIntoView({behavior:'smooth'});}
    else if(b.dataset.month){state.month=state.month===Number(b.dataset.month)?null:Number(b.dataset.month);renderCalendar();}
    else if(b.dataset.calendarContest && !e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(b.dataset.calendarContest,true);}
  });
  function fromHash() { const m=location.hash.match(/^#contest\/(.+)$/);if(m){let id;try{id=decodeURIComponent(m[1]);}catch{return;}if(byId(id)){state.selected=id;clearFilters();render({syncRoute:false});$('#explore').scrollIntoView();}else{history.replaceState(null,'','#explore');clearFilters();render({syncRoute:false});toast('该赛事已移出当前目录：仅收录2026届、官网可用且贴合计算机专业的赛事。');$('#explore').scrollIntoView();}} }
  window.addEventListener('hashchange',fromHash);
  window.addEventListener('popstate',fromHash);
  $('#export').addEventListener('click',()=>{
    const cols=['赛事','榜单序号','方向','级别','建议年级','报名届次','报名窗口','报名补充说明','附加报名记录','开始日期','截止日期','日期核验','个人/团队','人数','线上/线下','课程关联','官网','官网状态','官网核查日期','证据链接','2026资料访问日期'];
    const rows=filtered.map(c=>[c.name,c.catalogNumber,c.category,c.level,grades(c.grades),c.registration.edition,c.registration.windowText,c.registration.note,(c.registration.additionalWindows || []).map(w=>`${w.label}: ${w.start || '开始日待核实'} — ${w.end || '截止日待核实'}`).join('；'),c.registration.start,c.registration.end,c.registration.status,c.teamFormat,c.teamSize,c.deliveryMode,c.courses.join('、'),c.officialUrl || '官网暂不可用',c.officialLink?.note || '',c.officialLink?.checkedAt || '',c.evidence.filter(e=>!e.linkUnavailable).map(e=>e.url).join(' | '),data.meta.accessed]);
    const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
    const blob=new Blob(['\ufeff'+[cols,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='竞途-赛事筛选.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(`已导出 ${filtered.length} 项赛事`);
  });
  render({syncRoute:false});fromHash();
})();
