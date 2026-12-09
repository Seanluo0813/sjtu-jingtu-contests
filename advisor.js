(() => {
  'use strict';

  const db = window.SJTU_EVIDENCE;
  const colors = ['#9d273e','#39757c','#a36924','#775880','#9b6659','#556d88'];
  const career = {
    算法编程: ['算法研发、软件开发', '题解、复杂度分析和可复现的代码'],
    数据智能: ['数据分析、机器学习工程', '数据处理流程、模型评估和实验报告'],
    硬件系统: ['嵌入式、机器人和控制工程', '系统设计、联调记录、测试报告和演示视频'],
    工程开发: ['软件工程、系统研发和产品开发', '可运行的项目、接口文档和协作记录'],
    网络安全: ['安全工程与安全研究', '安全评估报告、系统加固记录和风险分析'],
    综合科创: ['技术产品、交叉研究与科技创业', '可运行的技术原型、调研依据、实验报告与项目展示']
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
    const national=(window.COMPETITION_RESULTS || []).find(r=>r.contestId===c.id);
    const sourceCanOpen=(()=>{if(national?.sourceAccess===200)return true;try{return c.officialLink?.status!=='unavailable'||new URL(national?.source).hostname!==new URL(c.officialUrlCandidate).hostname;}catch{return false;}})();
    const nationalHtml=national ? `<section class="detail-section advisor-section"><h3>赛事成绩资料</h3><p><strong>${escape(national.status)}</strong></p><p>${escape(national.summary)}</p>${national.source&&sourceCanOpen?link(national.source,national.resultVerified?'查看成绩原文':'查看查询 / 核查依据'):'<span class="official-unavailable">该官方资料链接当前无法访问</span>'}</section>` : ''; 
    if (!d) return nationalHtml+`<section class="detail-section advisor-section"><h3>选拔与获奖记录</h3><p>${c.activityType==='能力认证'?'能力认证按成绩报告呈现，不套用竞赛奖项。':'暂无已核实获奖数据；不据此推断未获奖。'}</p></section>`;
    const score=awardScore(c), r=d.rate;
    const records=[];
    if (r && score!==null) records.push(`<article><h4>${escape(r.year)} 年获奖比例</h4><b>${percentage(r.numerator/r.denominator)}</b>
      <p>${escape(r.label)}，${r.numerator.toLocaleString('zh-CN')} / ${r.denominator.toLocaleString('zh-CN')} ${escape(r.unit)}。</p><p>${escape(r.caveat)}</p>
      <p class="award-rarity">获奖稀缺度 <strong>${score} / 5</strong></p><small>${awardScale}</small>
      <p>${link(r.numeratorSource || r.source,'查看获奖统计')}${r.denominatorSource?' · '+link(r.denominatorSource,'参赛队数来源'):''}</p>
      ${(d.previousRates || []).map(q=>`<p>${escape(q.year)} 年 · ${link(q.numeratorSource || q.source,percentage(q.numerator/q.denominator))}（${q.numerator.toLocaleString('zh-CN')} / ${q.denominator.toLocaleString('zh-CN')} ${escape(q.unit)}）${q.denominatorSource?' · '+link(q.denominatorSource,'参赛统计'):''}<br><small>${escape(q.caveat)}</small></p>`).join('')}</article>`);
    if (d.layers || d.quotas?.length) records.push(`<article><h4>选拔流程与章程名额</h4><p>${escape(d.layers)}</p>
      ${(d.quotas||[]).map(q=>`<p><strong>${escape(q.label)} · ${percentage(q.numerator/q.denominator)}</strong><br>${escape(q.year)} 年 · ${escape(q.numerator)} / ${escape(q.denominator)} ${escape(q.unit)}<br><small>${escape(q.caveat)}</small></p>`).join('')}${link(d.source || c.officialUrl,'查看赛制资料')}</article>`);
    if (d.school) {
      const parts=d.school.split('；').map(x=>x.replace(/。该站官方名单中交大获奖队次.*$/,'').trim()).filter(Boolean);
      const items=[];
      for (const part of parts) {
        if (/^(按赛季起始年归档|非公告发布年)/.test(part)) {
          const award=part.split('：').slice(1).join('：').trim();
          if (award && items.length) items[items.length-1] += '：' + award;
        } else if (/^(金牌|银牌|铜牌|一等奖|二等奖|三等奖|特等奖|冠军|亚军|季军)/.test(part) && items.length) items[items.length-1] += '：' + part;
        else items.push(part);
      }
      records.push(`<article><h4>交大历年参赛记录</h4><ul class="award-record-list">${items.map(x=>`<li>${escape(x)}</li>`).join('')}</ul>${d.schoolSource?link(d.schoolSource,'查看成绩来源'):''}</article>`);
    }
    return records.length ? nationalHtml+`<details class="detail-section advisor-section advisor-collapsible"><summary><h3>选拔与获奖记录</h3><span>展开查看</span></summary><div class="advisor-grid">${records.join('')}</div></details>` : nationalHtml;
  }
  function keywords(c) {
    const text=[c.name,c.summary,c.eligibility,c.deliveryMode,...(c.courseRelation||[]).map(r=>r.course+' '+r.use)].join(' ');
    const vocabulary=new Set([...c.courses,'算法','编程','设计','系统','数据','模型','团队','开发','软件','硬件','机器人','创新','分析','控制','网络','安全','实现','作品','测试','优化','论文','智能','工程','应用']);
    return [...vocabulary].map(word=>({word,n:text.split(word).length-1})).filter(k=>k.n).sort((a,b)=>b.n-a.n).slice(0,20);
  }
  function detail(c) {
    const x=evidence(c), [job,work]=career[c.category], words=keywords(c);
    const rating=c.ratings;
    const stars=(label,score,reason)=>`<article><h4>${label}</h4><div aria-label="${label}：${score}/5星" style="color:#ad7430;font-size:24px;letter-spacing:3px"><span aria-hidden="true" style="position:relative;display:inline-block;white-space:nowrap;color:#d9d0c7">★★★★★<span style="position:absolute;left:0;top:0;overflow:hidden;white-space:nowrap;width:${score*20}%;color:#ad7430">★★★★★</span></span><small style="font-size:13px;letter-spacing:0;margin-left:8px">${score}/5</small></div><p>${escape(reason)}</p></article>`;
    const ratings=rating?`<section class="detail-section"><h3>赛事评估 <small style="font-size:12px;font-weight:400">编辑评分 · 交大计算机专业视角</small></h3><div class="advisor-grid">${stars('难度系数',rating.difficulty,rating.difficultyReason)}${stars('竞赛价值',rating.value,rating.valueReason)}</div></section>`:'';
    const channels=x.channels?.length ? x.channels.map(ch=>`<p>${link(ch.url,ch.name)}<br><small>${escape(ch.note)}</small></p>`).join('')
      : `<p>${link(db.generalChannel,'交大计算机学院科创赛事平台')} · ${link('https://si.sjtu.edu.cn/home','学生创新中心')}</p>`;
    return ratings+timeline(c)+`<section class="detail-section advisor-section"><h3>交大参赛指南</h3><div class="advisor-grid">
      <article><h4>${x.channels?.length?'校内渠道与培训':'校内咨询入口'}</h4>${channels}</article>
      <article><h4>2027 届推免政策</h4><p>按毕业届次、奖项等级、团队排序和第一参赛单位核对适用条件。</p>
        ${link(db.schoolPolicy,'科技创新特长生审核通知')} · ${link(db.collegePolicy,'计算机学院办法及附件')}
        ${x.policyNote?`<p>${escape(x.policyNote)}</p>`:''}</article>
      <article><h4>作品积累与就业方向</h4><p>${escape(job)}</p><p>可准备${escape(work)}。</p></article></div></section>`+
      awardEvidence(c)+`<section class="detail-section advisor-section"><h3>赛事资料词频</h3><p class="advisor-note">统计本赛事简介、参赛要求和课程用途中出现的词语，数字为出现次数。</p><div class="contest-keywords">${words.map(k=>
        `<span style="--word-size:${14+9*k.n/words[0].n}px">${escape(k.word)}<sup>${k.n}</sup></span>`).join('')}</div></section>`;
  }

  const radarLabels=['算法与逻辑深度','工程与代码量','数据与AI能力','硬件与底层控制','创意与产品设计','文档与答辩展示'];
  const demandBase={算法编程:[90,50,25,15,35,45],数据智能:[70,65,90,25,60,70],硬件系统:[50,85,50,90,60,70],工程开发:[60,90,50,50,75,75],网络安全:[85,75,40,45,45,65]};
  const demandTerms=[/算法|数据结构|离散|复杂度/,/软件|编程|系统|工程|开发/,/机器学习|人工智能|数据挖掘|深度学习|统计/,/嵌入式|电路|硬件|控制|组成|体系结构/,/交互|产品|创意|设计|创新/,/文档|论文|报告|答辩|展示/];
  function axes(c) {
    const base=demandBase[c.category]||[50,50,50,50,50,50];
    const courses=c.courses||[], text=[c.summary,c.eligibility,c.deliveryMode].join(' ');
    return base.map((n,i)=>Math.min(100,n+Math.min(10,courses.filter(t=>demandTerms[i].test(t)).length*3)+(demandTerms[i].test(text)?2:0)));
  }
  function radar(contests) {
    const cx=320,cy=300,r=205,labelR=240;
    const point=(i,v,offset=0)=>{const a=i*Math.PI/3-Math.PI/2+offset;return [cx+r*v/100*Math.cos(a),cy+r*v/100*Math.sin(a)];};
    const grid=[20,40,60,80,100].map(v=>`<circle cx="${cx}" cy="${cy}" r="${r*v/100}"/><text x="${cx+6}" y="${cy-r*v/100+14}" class="radar-tick">${v}</text>`).join('');
    const labels=radarLabels.map((label,i)=>{
      const angle=i*Math.PI/3-Math.PI/2, left=angle>0 && angle<Math.PI;
      const mid=angle,half=.235,start=left?mid+half:mid-half,end=left?mid-half:mid+half;
      const pt=a=>[cx+labelR*Math.cos(a),cy+labelR*Math.sin(a)];const [x,y]=pt(start),[u,v]=pt(end);const [ax,ay]=point(i,100);
      return `<line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}"/><defs><path id="radar-label-${i}" d="M${x},${y} A${labelR},${labelR} 0 0 ${left?0:1} ${u},${v}"/></defs><text class="radar-axis-label"><textPath href="#radar-label-${i}" startOffset="50%" text-anchor="middle">${label}</textPath></text>`;
    }).join('');
    const rows=contests.map((c,i)=>({c,v:axes(c),color:colors[i%colors.length],offset:(i-(contests.length-1)/2)*.04}));
    const shapes=rows.map(({c,v,color,offset},i)=>{
      const pts=v.map((n,j)=>point(j,n,offset));
      return `<g><title>${escape(c.name)}：${v.join(' / ')}</title><polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="2.3" stroke-linejoin="round"/>${pts.map(([x,y])=>i%2?`<path d="M${x},${y-4.5} l4.5,4.5 -4.5,4.5 -4.5,-4.5 Z" fill="${color}" stroke="white" stroke-width="1"/>`:`<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" stroke="white" stroke-width="1"/>`).join('')}</g>`;
    }).join('');
    return `<section class="radar-panel"><h3>赛事能力雷达</h3><p class="advisor-note">六个维度 · 百分制参考分，数值越高代表该方向要求越强</p><svg viewBox="0 0 640 600" role="img" aria-label="六维赛事能力对比，具体数值与方法见下方"><g class="radar-grid-new">${grid}${labels}</g>${shapes}</svg>
      <div class="radar-legend">${rows.map(({c,color})=>`<span><i style="background:${color}"></i>${escape(c.name)}</span>`).join('')}</div>
      <details><summary>查看雷达数据与计算方法</summary><div class="advisor-table-wrap"><table><thead><tr><th>赛事</th>${radarLabels.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(({c,v})=>`<tr><th>${escape(c.name)}</th>${v.map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="advisor-note">本站按赛事方向设定六维基础分，再依据关联课程及简介关键词，每门相关课程加3分（最多10分），简介命中加2分，上限100分。属于选赛参考估计，不是组委会评分或实测难度。</p><div class="advisor-table-wrap"><table><thead><tr><th>方向基础分</th>${radarLabels.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${Object.entries(demandBase).map(([cat,v])=>`<tr><th>${cat}</th>${v.map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="advisor-note">关键词依次为：算法/数据结构/离散/复杂度；软件/编程/系统/工程/开发；机器学习/人工智能/数据挖掘/深度学习/统计；嵌入式/电路/硬件/控制/组成/体系结构；交互/产品/创意/设计/创新；文档/论文/报告/答辩/展示。</p></details>
      <p class="advisor-note">折线按赛事顺序轻微错开角度，半径与数据保持一致；填色表示各维度参考轮廓。</p></section>`;
  }

  function mountAwards(host) {
    const records=db.awards||[], years=[...new Set(records.map(r=>r.year))].sort((a,b)=>b-a);
    host.innerHTML=`<h3>交大历年全国竞赛成绩</h3><p class="advisor-note">收录 ${records.length} 条可核实公开记录，按年份查看赛事、赛道及团队。各条仅覆盖指定报道或名单，不代表全校完整获奖总数。重点核对 2023—2026 年，保留 2021 年历史资料。ICPC按赛季起始年归档。</p>
      <label class="advisor-year">统计年份 <select id="awardYear">${years.map(y=>`<option>${y}</option>`).join('')}</select></label><div class="rose-layout"></div>`;
    const select=host.querySelector('select'), chart=host.querySelector('.rose-layout');
    const catalogIds=new Set(window.CONTEST_DATA.contests.map(c=>c.id));
    function draw() {
      const items=records.filter(r=>r.year===Number(select.value));
      if (!items.length) {chart.textContent='该年度暂无公开记录。';return;}
      const groups=[...items.reduce((map,r)=>{const g=map.get(r.contestId)||{id:r.contestId,name:r.contestId==='icpc'?'ICPC（跨站队次）':r.name,count:0};g.count+=r.count;map.set(r.contestId,g);return map;},new Map()).values()];
      const total=groups.reduce((n,g)=>n+g.count,0), palette=['#9d273e','#39757c','#b17d39','#77628d','#bc7763','#557a9c','#7e8a52','#c45b77','#668a82'];
      let start=-Math.PI/2;
      const sectors=groups.map((g,i)=>{
        const sweep=g.count/total*Math.PI*2,end=start+sweep,gap=Math.min(.025,sweep*.14),a=start+gap/2,b=end-gap/2;
        const pt=(r,t)=>[130+r*Math.cos(t),130+r*Math.sin(t)].join(',');
        const d=groups.length===1?`M130,23 A107,107 0 1 1 129.99,23 L129.99,62 A68,68 0 1 0 130,62 Z`:`M${pt(107,a)} A107,107 0 ${b-a>Math.PI?1:0} 1 ${pt(107,b)} L${pt(68,b)} A68,68 0 ${b-a>Math.PI?1:0} 0 ${pt(68,a)} Z`;
        start=end;return `<path d="${d}" fill="${palette[i%palette.length]}" class="award-sector"><title>${escape(g.name)}：${g.count} 条，占${(g.count/total*100).toFixed(1)}%</title></path>`;
      }).join('');
      chart.innerHTML=`<figure class="awards-donut"><svg viewBox="0 0 260 260" role="img" aria-label="${select.value}年已收录获奖记录构成，非全校总量">${sectors}<text x="130" y="124" text-anchor="middle" class="donut-total">${total}</text><text x="130" y="148" text-anchor="middle" class="donut-caption">已收录获奖记录</text></svg><figcaption>按赛事汇总已收录记录；ICPC含跨站重复队次，不代表全校获奖团队总数。</figcaption><ul class="donut-legend">${groups.map((g,i)=>`<li><i style="background:${palette[i%palette.length]}"></i><span>${escape(g.name)}</span><b>${g.count}</b></li>`).join('')}</ul></figure>
        <div>${items.map((r,i)=>`<article class="award-row"><h4><i style="background:${palette[groups.findIndex(g=>g.id===r.contestId)%palette.length]}"></i>${escape(r.name)} · ${r.count} ${escape(r.unit)}</h4><p>${escape(r.scope)}</p><small>${escape(r.breakdown)}</small><p class="advisor-note">${escape(r.coverage || '指定来源范围内记录')}</p> · ${link(r.source,'查看公开来源')}
          ${r.linkToCatalog && catalogIds.has(r.contestId)?` · <a href="#contest/${encodeURIComponent(r.contestId)}">查看赛事目录</a>`:''}</article>`).join('')}</div>`;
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
    let badge = c.eventStatus==='paused' ? '本年暂停' : reg.year ? reg.year+' 届' : '届次待核实', badgeKind = 'neutral';
    const regOngoing = stages.some(s => s.kind === 'registration' && s.start && s.end && s.start <= today && today <= s.end);
    const anyOngoing = stages.some(s => s.start && s.end && s.start <= today && today <= s.end);
    const regUpcoming = reg.end && reg.end >= today && (!reg.start || reg.start <= today);
    if (regOngoing || regUpcoming) { badge = '报名中'; badgeKind = 'active'; }
    else if (anyOngoing) { badge = '进行中'; badgeKind = 'active'; }
    else if (stages.some(s => (s.start || s.end) > today)) { badge = '备赛中'; badgeKind = 'upcoming'; }
    else if (stages.some(s => s.start || s.end)) { badge = '已知赛程已结'; badgeKind = 'done'; }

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
