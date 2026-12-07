(() => {
  'use strict';

  const db = window.SJTU_EVIDENCE;
  const colors = ['#9d273e','#39757c','#a36924','#775880','#9b6659','#556d88'];
  const career = {
    算法编程: ['算法研发、软件开发', '题解、复杂度分析和可复现的代码'],
    数据智能: ['数据分析、机器学习工程', '数据处理流程、模型评估和实验报告'],
    硬件系统: ['嵌入式、机器人和控制工程', '系统设计、联调记录、测试报告和演示视频'],
    工程开发: ['软件工程、系统研发和产品开发', '可运行的项目、接口文档和协作记录'],
    网络安全: ['安全工程与安全研究', '安全评估报告、系统加固记录和风险分析']
  };
  const evidence = c => db.contests[c.id] || {};
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function link(url, label) {
    return /^https?:\/\//i.test(url || '')
      ? `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)}</a>` : escape(label);
  }
  function percentage(rate) {
    return new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2}).format(rate);
  }
  function dateToday() {
    return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  }
  function range(s) {
    if (s.notApplicable) return '本赛道无此环节';
    if (s.start && s.end) return s.start === s.end ? s.start : s.start+' 至 '+s.end;
    if (s.start) return s.start+' 起';
    if (s.end) return s.end+' 截止';
    return '日期以赛事通知为准';
  }
  function schedule(c) {
    const r = c.registration;
    const sourceOf = s => s.sourceUrl || c.evidence?.find(e=>s.sourceIds?.includes(e.id))?.url;
    const documented = (evidence(c).stages || []).map(s=>({...s}));
    const stages = [...documented], paired = new Set();
    function add(stage) {
      const sameDates = s => s.start===stage.start && s.end===stage.end
        || s.end && s.end===stage.end && (!s.start || !stage.start);
      const sameKind = s => s.kind===stage.kind || stage.kind==='competition' && ['final','defense'].includes(s.kind);
      const duplicate = stages.find(s=>s.label===stage.label && sameKind(s) && sameDates(s))
        || documented.find(s=>!paired.has(s) && sameKind(s) && sameDates(s) && (stage.label==='报名' || stage.kind==='competition'));
      if (duplicate) {
        paired.add(duplicate);
        if (!duplicate.start && stage.start) duplicate.start=stage.start;
        if (!duplicate.source) duplicate.source=stage.source;
        if (stage.kind==='competition' && stage.label!==duplicate.label) duplicate.catalogLabel=stage.label;
      } else stages.push(stage);
    }
    if (r.start || r.end || !stages.some(s=>s.kind==='registration')) {
      add({kind:'registration',label:'报名',start:r.start,end:r.end,source:sourceOf(r)});
    }
    for (const window of r.additionalWindows || []) {
      add({kind:'registration',label:window.label || '补充报名',start:window.start,end:window.end,source:sourceOf(window)});
    }
    for (const date of c.competitionDates || []) {
      add({kind:'competition',label:date.label || '比赛',start:date.start,end:date.end,source:date.sourceUrl});
    }
    const dated = stages.filter(s=>s.start || s.end).sort((a,b)=>(a.start||a.end).localeCompare(b.start||b.end));
    return [...dated,...stages.filter(s=>!s.start && !s.end)];
  }
  function stageMilestone(stage, date) {
    if (stage.start === stage.end) return stage.label;
    const starts=date===stage.start;
    if ((starts ? /开始|启动|开放|开赛/ : /截止|结束|收官/).test(stage.label)) return stage.label;
    const suffix=starts ? '开始' : ['registration','submission'].includes(stage.kind) ? '截止' : '结束';
    const [name,...notes]=stage.label.split(' · ');
    return [name+suffix,...notes].join(' · ');
  }
  function stageSummary(stages, today) {
    const dated=stages.filter(s=>!s.notApplicable && (s.start || s.end));
    if (!dated.length) return '暂无明确赛程日期';
    function describe(status, labels, date) {
      const names=[...new Set(labels)];
      const more=names.length>1 ? '（共 '+names.length+' 项）' : '';
      return status+' · '+date+' · '+names[0]+more;
    }
    const boundaries=dated.flatMap(s=>[...new Set([s.start,s.end])].filter(Boolean)
      .map(date=>({date,label:stageMilestone(s,date)}))).sort((a,b)=>a.date.localeCompare(b.date));
    const onDay=date=>boundaries.filter(b=>b.date===date).map(b=>b.label);
    const todayLabels=onDay(today);
    if (todayLabels.length) return describe('今日节点',todayLabels,today);
    const ongoing=dated.filter(s=>s.start && s.end && s.start<today && today<s.end).sort((a,b)=>a.end.localeCompare(b.end));
    if (ongoing.length) return describe('进行中',ongoing.map(s=>s.label),range(ongoing[0]));
    const next=boundaries.find(b=>b.date>today);
    const date=next?.date || boundaries.at(-1).date;
    return describe(next ? '下一节点' : '最近已知节点',onDay(date),date);
  }
  function scheduleSummary(c, today=dateToday()) {
    return stageSummary(schedule(c),today);
  }
  function timelineScale(stages, today) {
    const dates=stages.filter(s=>!s.notApplicable).flatMap(s=>[s.start,s.end]).filter(Boolean).sort();
    const low=dates[0], high=dates.at(-1);
    const fraction = d => high===low ? 50 : (Date.parse(d)-Date.parse(low))/(Date.parse(high)-Date.parse(low))*100;
    return {low,high,fraction,inRange:low && today>=low && today<=high};
  }
  function compactTimeline(c, today=dateToday()) {
    const stages=schedule(c);
    const summary=escape(stageSummary(stages,today)), {low,fraction,inRange}=timelineScale(stages,today);
    const marks=stages.filter(s=>!s.notApplicable && (s.start || s.end)).map(s=>{
      const start=fraction(s.start||s.end), width=fraction(s.end||s.start)-start;
      return `<i class="catalog-schedule-stage ${escape(s.kind)}" style="left:${start}%;width:${width}%"></i>`;
    }).join('');
    const todayMark=inRange ? `<i class="catalog-schedule-today" style="left:${fraction(today)}%"></i>` : '';
    const track=low ? `<span class="catalog-schedule-track" aria-hidden="true">${marks}${todayMark}</span>` : '';
    return `<span class="catalog-schedule" title="${summary}"><span class="catalog-schedule-text">${summary}</span>${track}</span>`;
  }
  function timeline(c, today=dateToday()) {
    const stages=schedule(c), summary=stageSummary(stages,today);
    const {low,high,fraction,inRange}=timelineScale(stages,today);
    const track = low ? `<div class="timeline-track" aria-hidden="true">${inRange?`<i class="advisor-today" style="left:${fraction(today)}%" title="今天"></i>`:''}
      ${stages.filter(s=>!s.notApplicable && (s.start||s.end)).map(s=>{
        const begin=fraction(s.start||s.end), end=fraction(s.end||s.start);
        return `<span class="advisor-track-row"><i class="advisor-stage ${escape(s.kind)}" style="left:${begin}%;width:${end-begin}%" title="${escape(s.label+' '+range(s))}"></i></span>`;
      }).join('')}</div><div class="timeline-scale"><span>${escape(low)}</span><span>${low!==high?escape(high):''}</span></div>` : '';
    const localDate=summary.includes(today) ? '上海时间' : '上海时间 '+today;
    return `<section class="detail-section event-timeline"><h3>赛程时间轴</h3><p class="advisor-note">${escape(c.registration.edition)} · ${escape(localDate)}</p><p class="advisor-phase">${escape(summary)}</p>${track}
      <ul class="advisor-stage-list">${stages.map(s=>`<li><span class="advisor-stage-dot ${escape(s.kind)}"></span><strong>${escape(s.label)}${s.catalogLabel?`<br><small>${escape(s.catalogLabel)}</small>`:''}</strong><span>${escape(range(s))}</span>${s.source?link(s.source,'日程来源'):''}</li>`).join('')}</ul></section>`;
  }
  function awardScore(c) {
    const r=evidence(c).difficulty?.rate;
    if (!r || !Number.isFinite(r.numerator) || !(r.denominator>0) || r.numerator>r.denominator || r.numerator<0) return null;
    const rate = r.numerator/r.denominator;
    return rate <= .01 ? 5 : rate <= .05 ? 4 : rate <= .15 ? 3 : rate <= .30 ? 2 : 1;
  }
  const awardScale='同届获奖占比越低，稀缺度分值越高。以 1%、5%、15%、30% 为上限依次计 5、4、3、2 分，超过 30% 计 1 分。';
  function awardEvidence(c) {
    const d=evidence(c).difficulty;
    if (!d) return '';
    const score=awardScore(c), r=d.rate;
    const records=[];
    if (r && score!==null) records.push(`<article><h4>${escape(r.year)} 年获奖比例</h4><b>${percentage(r.numerator/r.denominator)}</b>
      <p>${escape(r.label)}，${r.numerator.toLocaleString('zh-CN')} / ${r.denominator.toLocaleString('zh-CN')} ${escape(r.unit)}。</p><p>${escape(r.caveat)}</p>
      <p class="award-rarity">获奖稀缺度 <strong>${score} / 5</strong></p><small>${awardScale}</small>
      <p>${link(r.numeratorSource || r.source,'查看获奖统计')}${r.denominatorSource?' · '+link(r.denominatorSource,'参赛队数来源'):''}</p>
      ${(d.previousRates || []).map(q=>`<p>${escape(q.year)} 年 · ${link(q.numeratorSource || q.source,percentage(q.numerator/q.denominator))}（${q.numerator.toLocaleString('zh-CN')} / ${q.denominator.toLocaleString('zh-CN')} ${escape(q.unit)}）${q.denominatorSource?' · '+link(q.denominatorSource,'参赛统计'):''}<br><small>${escape(q.caveat)}</small></p>`).join('')}</article>`);
    if (d.layers || d.quotas?.length) records.push(`<article><h4>选拔流程与章程名额</h4><p>${escape(d.layers)}</p>
      ${(d.quotas||[]).map(q=>`<p><strong>${escape(q.label)} · ${percentage(q.numerator/q.denominator)}</strong><br>${escape(q.year)} 年 · ${escape(q.numerator)} / ${escape(q.denominator)} ${escape(q.unit)}<br><small>${escape(q.caveat)}</small></p>`).join('')}${link(d.source || c.officialUrl,'查看赛制资料')}</article>`);
    if (d.school) records.push(`<article><h4>交大历年参赛记录</h4><p>${escape(d.school)}</p>${d.schoolSource?link(d.schoolSource,'查看成绩来源'):''}</article>`);
    return records.length ? `<section class="detail-section advisor-section"><h3>选拔与获奖记录</h3><div class="advisor-grid">${records.join('')}</div></section>` : '';
  }
  function keywords(c) {
    const text=[c.name,c.summary,c.eligibility,c.deliveryMode,...(c.courseRelation||[]).map(r=>r.course+' '+r.use)].join(' ');
    const vocabulary=new Set([...c.courses,'算法','编程','设计','系统','数据','模型','团队','开发','软件','硬件','机器人','创新','分析','控制','网络','安全','实现','作品','测试','优化','论文','智能','工程','应用']);
    return [...vocabulary].map(word=>({word,n:text.split(word).length-1})).filter(k=>k.n).sort((a,b)=>b.n-a.n).slice(0,20);
  }
  function detail(c) {
    const x=evidence(c), [job,work]=career[c.category], words=keywords(c);
    const channels=x.channels?.length ? x.channels.map(ch=>`<p>${link(ch.url,ch.name)}<br><small>${escape(ch.note)}</small></p>`).join('')
      : `<p>${link(db.generalChannel,'交大计算机学院科创赛事平台')} · ${link('https://si.sjtu.edu.cn/home','学生创新中心')}</p>`;
    return timeline(c)+`<section class="detail-section advisor-section"><h3>交大参赛指南</h3><div class="advisor-grid">
      <article><h4>${x.channels?.length?'校内渠道与培训':'校内咨询入口'}</h4>${channels}</article>
      <article><h4>2027 届推免政策</h4><p>按毕业届次、奖项等级、团队排序和第一参赛单位核对适用条件。</p>
        ${link(db.schoolPolicy,'科技创新特长生审核通知')} · ${link(db.collegePolicy,'计算机学院办法及附件')}
        ${x.policyNote?`<p>${escape(x.policyNote)}</p>`:''}</article>
      <article><h4>作品积累与就业方向</h4><p>${escape(job)}</p><p>可准备${escape(work)}。</p></article></div></section>`+
      awardEvidence(c)+`<section class="detail-section advisor-section"><h3>赛事资料词频</h3><p class="advisor-note">统计本赛事简介、参赛要求和课程用途中出现的词语，数字为出现次数。</p><div class="contest-keywords">${words.map(k=>
        `<span style="--word-size:${14+9*k.n/words[0].n}px">${escape(k.word)}<sup>${k.n}</sup></span>`).join('')}</div></section>`;
  }

  const radarLabels=['课程广度','算法侧重','工程侧重','团队协作','获奖稀缺度'];
  function axes(c) {
    return [Math.min(5,c.courses.length), c.category==='算法编程'?5:['数据智能','网络安全'].includes(c.category)?4:2,
      ['硬件系统','工程开发'].includes(c.category)?5:c.category==='数据智能'?3:2,c.teamFormat.includes('团队')?4:1,awardScore(c)];
  }
  function radar(contests) {
    const center=[200,153], radius=102;
    const point=(i,v)=>{const a=i*Math.PI*2/5-Math.PI/2; return [center[0]+radius*v/5*Math.cos(a),center[1]+radius*v/5*Math.sin(a)];};
    const grid=[1,2,3,4,5].map(v=>`<polygon points="${radarLabels.map((_,i)=>point(i,v).join(',')).join(' ')}"/>`).join('');
    const labels=radarLabels.map((s,i)=>{
      const [x,y]=point(i,6.4), [a,b]=point(i,5);
      return `<line x1="200" y1="153" x2="${a}" y2="${b}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${s}</text>`;
    }).join('');
    const rows=contests.map((c,i)=>({c,v:axes(c),color:colors[i]}));
    const lines=rows.map(({v,color})=>v.map((n,i)=>{
      if (n===null) return '';
      const [x,y]=point(i,n), next=(i+1)%5;
      let line='';
      if (v[next]!==null) {
        const [a,b]=point(next,v[next]);
        line=`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="2.3"/>`;
      }
      return line+`<circle cx="${x}" cy="${y}" r="3.8" fill="${color}"/>`;
    }).join('')).join('');
    return `<section class="radar-panel"><h3>赛事能力雷达</h3><svg viewBox="0 0 400 290" role="img" aria-label="五项指标对比，分值见下方数据表"><g class="advisor-radar-grid">${grid}${labels}</g>${lines}</svg>
      <div class="radar-legend">${rows.map(({c,color})=>`<span><i style="background:${color}"></i>${escape(c.name)}</span>`).join('')}</div>
      <details><summary>查看雷达数据与计算方法</summary><div class="advisor-table-wrap"><table><thead><tr><th scope="col">赛事</th>${radarLabels.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({c,v})=>`<tr><th scope="row">${escape(c.name)}</th>${v.map(n=>`<td>${n??'资料不足'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="advisor-note">课程广度按关联课程门数计，最高 5 分。算法侧重按算法方向 5 分、数据和安全方向 4 分、其余 2 分计算。工程侧重按工程和硬件方向 5 分、数据方向 3 分、其余 2 分计算。团队赛 4 分，个人赛 1 分。</p>
      <p class="advisor-note">${awardScale} 缺少同口径数据时图中留空。</p></details></section>`;
  }

  function mountAwards(host) {
    const records=db.awards||[], years=[...new Set(records.map(r=>r.year))].sort((a,b)=>b-a);
    host.innerHTML=`<h3>交大历年全国竞赛成绩</h3><p class="advisor-note">收录 ${records.length} 条公开记录，按年份查看赛事、赛道及团队。</p>
      <label class="advisor-year">统计年份 <select id="awardYear">${years.map(y=>`<option>${y}</option>`).join('')}</select></label><div class="rose-layout"></div>`;
    const select=host.querySelector('select'), chart=host.querySelector('.rose-layout');
    const catalogIds=new Set(window.CONTEST_DATA.contests.map(c=>c.id));
    function draw() {
      const items=records.filter(r=>r.year===Number(select.value));
      if (!items.length) {chart.textContent='该年度暂无公开记录。';return;}
      const size=items.length,max=Math.max(1,...items.map(r=>r.count));
      const sectors=items.map((r,i)=>{
        if (!r.count) return '';
        const a=i*2*Math.PI/size-Math.PI/2, b=(i+1)*2*Math.PI/size-Math.PI/2-.02, radius=104*Math.sqrt(r.count/max);
        const pt=t=>[122+radius*Math.cos(t),122+radius*Math.sin(t)].join(',');
        return `<path d="M122,122 L${pt(a)} A${radius},${radius} 0 ${b-a>Math.PI?1:0} 1 ${pt(b)} Z" fill="${colors[i%colors.length]}"><title>${escape(r.name)} · ${r.count} ${escape(r.unit)}</title></path>`;
      }).join('');
      chart.innerHTML=`<figure><svg viewBox="0 0 244 244" role="img" aria-label="${select.value}年各项赛事的获奖数量，详见文字列表">${sectors}</svg><figcaption>扇区面积表示报道中的奖项数</figcaption></figure>
        <div>${items.map((r,i)=>`<article class="award-row"><h4><i style="background:${colors[i%colors.length]}"></i>${escape(r.name)} · ${r.count} ${escape(r.unit)}</h4><p>${escape(r.scope)}</p><small>${escape(r.breakdown)}</small> · ${link(r.source,'查看公开来源')}
          ${r.linkToCatalog && catalogIds.has(r.contestId)?` · <a href="#contest/${encodeURIComponent(r.contestId)}">查看 2026 届赛事</a>`:''}</article>`).join('')}</div>`;
    }
    select.addEventListener('change',draw);draw();
    window.JingtuSelects?.refresh();
  }

  const goalLabels=['保研加分','就业作品集','算法提升','硬件实践','团队协作'];
  const experienceLabels=['新手','有课程项目','有参赛经验'];
  const matchesBeginner = contest => /蓝桥|天梯|计算机设计|数学建模/.test(contest.name);
  function mountPreferences(host,onChange) {
    const key='jingtu.match.preferences.v1';
    let saved={};
    try { saved=JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch {}
    const goals=new Set(goalLabels.filter(g=>Array.isArray(saved.goals) && saved.goals.includes(g)));
    let experience=experienceLabels.includes(saved.experience) ? saved.experience : '';
    function group(legend,values,attr) {
      return `<fieldset><legend>${legend}</legend><div>${values.map(v=>`<button type="button" data-choice-${attr}="${v}">${v}</button>`).join('')}</div></fieldset>`;
    }
    host.innerHTML=group('参赛目标',goalLabels,'goal')+group('参赛经验',experienceLabels,'exp')+
      `<p class="advisor-policy" hidden>推免条件以毕业届次和所在学院为准。 ${link(db.schoolPolicy,'2027 届校级通知')} · ${link(db.collegePolicy,'计算机学院办法')}</p>
      <small class="advisor-score-method" hidden>推荐分按已选条件加权。课程覆盖占 60 份、目标契合占 25 份、经验适配占 15 份；仅计入已填写项。推免目标提供政策入口。</small>`;
    const scoredGoals=()=>[...goals].filter(g=>g!=='保研加分');
    const active=()=>Boolean(experience || scoredGoals().length);
    function update() {
      for (const button of host.querySelectorAll('button')) {
        const {choiceGoal,choiceExp}=button.dataset;
        button.setAttribute('aria-pressed',String(choiceGoal?goals.has(choiceGoal):experience===choiceExp));
      }
      host.querySelector('.advisor-policy').hidden=!goals.has('保研加分');
      host.querySelector('.advisor-score-method').hidden=!active();
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if (!button) return;
      const {choiceGoal,choiceExp}=button.dataset;
      if (choiceGoal) { if (goals.has(choiceGoal)) goals.delete(choiceGoal); else goals.add(choiceGoal); }
      else if (choiceExp) experience=experience===choiceExp?'':choiceExp;
      try {localStorage.setItem(key,JSON.stringify({goals:[...goals],experience}));} catch {}
      update();onChange();
    });
    function score(c,hits,total,usesCourses) {
      const targets=scoredGoals(), projects=['数据智能','硬件系统','工程开发'].includes(c.category);
      const fits={'就业作品集':projects,'算法提升':c.category==='算法编程','硬件实践':c.category==='硬件系统','团队协作':c.teamFormat.includes('团队')};
      const goalFit=targets.length?targets.filter(g=>fits[g]).length/targets.length:0;
      const expFit=experience==='新手'?matchesBeginner(c):experience==='有课程项目'?projects:experience==='有参赛经验';
      const weight=(usesCourses?60:0)+(targets.length?25:0)+(experience?15:0);
      return weight ? Math.round(100*((usesCourses && total?hits/total*60:0)+goalFit*25+Number(expFit)*15)/weight) : 0;
    }
    update();
    return {active,score};
  }
  function syncCompare(ids) {
    for (const b of document.querySelectorAll('[data-advisor-compare]')) {
      const added=ids.includes(b.dataset.compare);
      b.textContent=added?'移出对比':'加入对比';
      b.setAttribute('aria-pressed',String(added));
    }
  }
  function wheelMeta(c, today=dateToday()) {
    const stages = schedule(c).filter(s => !s.notApplicable);
    const shortDate = d => d ? d.slice(5).replace('-', '.') : '待定';
    const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
    const reg = c.registration || {};
    let badge = '2026 届', badgeKind = 'neutral';
    const regOngoing = stages.some(s => s.kind === 'registration' && s.start && s.end && s.start <= today && today <= s.end);
    const anyOngoing = stages.some(s => s.start && s.end && s.start <= today && today <= s.end);
    const regUpcoming = reg.end && reg.end >= today && (!reg.start || reg.start <= today);
    if (regOngoing || regUpcoming) { badge = '报名中'; badgeKind = 'active'; }
    else if (anyOngoing) { badge = '进行中'; badgeKind = 'active'; }
    else if (stages.some(s => (s.start || s.end) > today)) { badge = '备赛中'; badgeKind = 'upcoming'; }
    else if (stages.some(s => s.start || s.end)) { badge = '2026 已结'; badgeKind = 'done'; }

    const deadlineDate = reg.end || reg.start || stages.find(s => s.start || s.end)?.start || stages.find(s => s.end)?.end || '';
    const deadlineLabel = reg.end ? '报名截止' : reg.start ? '报名开启' : '参考时间';
    const deadlineValue = deadlineDate ? shortDate(deadlineDate) : '待公布';

    const compactTeam = (() => {
      const s = String(c.teamSize || '');
      const m = s.match(/(\d+(?:\s*[-—–~至]\s*\d+)?)\s*名?(?:学生|人)/);
      if (m) return m[1].replace(/\s+/g, '') + ' 人团队';
      if (c.teamFormat === '个人') return '个人赛';
      return c.teamFormat || '团队赛';
    })();

    const shown = stages.slice(0, 4);
    let currentPicked = false;
    let doneCount = 0;
    const rows = shown.map(s => {
      const refStart = s.start || s.end;
      const refEnd = s.end || s.start;
      let status = 'upcoming', note = '';
      if (refEnd && refEnd < today) {
        status = 'done'; doneCount++; note = '已结束';
      } else if (refStart && refEnd && refStart <= today && today <= refEnd) {
        status = 'current'; currentPicked = true;
        const left = daysBetween(today, refEnd);
        note = left > 0 ? `进行中 · 余 ${left} 天` : '今日截止';
      } else if (refStart && refStart > today) {
        if (!currentPicked) { status = 'current'; currentPicked = true; }
        const diff = daysBetween(today, refStart);
        note = diff <= 180 ? `${diff} 天后` : shortDate(refStart);
      } else {
        note = '见当届通知';
      }
      const label = s.label.replace(/\s*·\s*/g, ' · ');
      return `<li class="wf-step is-${status}"><span class="wf-date">${escape(shortDate(refStart))}</span><span class="wf-dot" aria-hidden="true"></span><span class="wf-step-body"><b>${escape(label)}</b><small>${escape(note)}</small></span></li>`;
    });
    const stagesHtml = rows.length
      ? `<ul class="wf-timeline">${rows.join('')}</ul>`
      : '<p class="wf-timeline-empty">当届详细赛程以组委会通知为准</p>';
    const progressText = shown.length ? `节点 ${Math.min(doneCount + 1, shown.length)} / ${shown.length}` : '待公布';
    return {
      badge, badgeKind, deadlineLabel, deadlineValue, compactTeam,
      courseCount: (c.courses || []).length,
      stagesHtml, progressText
    };
  }
  window.JingtuAdvisor={detail,timeline,scheduleSummary,compactTimeline,wheelMeta,radar,mountAwards,mountPreferences,syncCompare,matchesBeginner};
})();
