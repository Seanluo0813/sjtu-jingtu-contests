// 竞途通用组件：图标、赛事卡片、时间轴、雷达、对比等。
(() => {
  'use strict';
  const {h, esc, link, safeUrl, CAT_KEY, STAGE, recommendedYear, ED} = JT;

  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    explore: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    learningMatch: '<path d="M4 7h10M4 12h7M4 17h10"/><path d="m15 14 2.5 2.5L22 12"/>',
    gradeRoutes: '<path d="M4 20h4v-5h4v-5h4V5h4"/>',
    savedContests: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
    analysis: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="9" cy="18" r="2.5"/><path d="M8.2 7.2 16 8M7 8.3l1.6 7.3M16.5 10l-5.7 6.4"/>',
    participation: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    sjtuGuide: '<path d="M2 9 12 4l10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    sources: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    star: '<path d="m12 3.5 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.8l6-.7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    compare: '<rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    play: '<path d="M8 5v14l11-7z"/>'
  };
  const icon = (name, size=18) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;

  const catTag = c => `<span class="cat cat-${CAT_KEY[c.category]}">${h(c.category)}</span>`;
  const badge = s => `<span class="status status-${s.kind}"><i></i>${h(s.badge)}</span>`;
  const saveBtn = (c, compact=false) => {
    const on = JT.saved.has(c.id);
    return `<button type="button" class="btn-save${compact?' compact':''}${on?' on':''}" data-save="${h(c.id)}" aria-pressed="${on}" title="${on?'取消收藏':'收藏'}">${icon('star',compact?17:16)}${compact?'<span class="sr-only">':'<span>'}${on?'已收藏':'收藏'}</span></button>`;
  };
  const compareBtn = (c, cls='btn') => {
    const on = JT.compare.includes(c.id);
    return `<button type="button" class="${cls} btn-compare${on?' on':''}" data-compare="${h(c.id)}" aria-pressed="${on}">${icon(on?'check':'plus',16)}<span>${on?'已加入对比':'加入对比'}</span></button>`;
  };
  function officialEntry(c, cls='btn btn-primary') {
    if (!c.officialUrl) return `<span class="muted" role="status">官网暂不可用</span>`;
    return `<a class="${cls}" href="${safeUrl(c.officialUrl)}" target="_blank" rel="noopener">${esc(c.officialLink?.label || '前往赛事官网')} ${icon('external',15)}</a>`;
  }
  function officialNotice(c) {
    const info = c.officialLink;
    if (!info) return '';
    return `<p class="fine">${esc(info.note)} <span>核查：${esc(info.checkedAt)}</span>${info.reference && !c.officialUrl ? ` <a href="${safeUrl(info.reference.url)}" target="_blank" rel="noopener">${esc(info.reference.label)}</a>` : ''}</p>`;
  }

  // 压缩赛程条：一行文字 + 相对时间轨道
  function scale(stages, t) {
    const dates = stages.filter(s=>!s.notApplicable).flatMap(s=>[s.start,s.end]).filter(Boolean).sort();
    const low = dates[0], high = dates.at(-1);
    const fraction = d => high===low ? 50 : (Date.parse(d)-Date.parse(low))/(Date.parse(high)-Date.parse(low))*100;
    return {low, high, fraction, inRange: low && t>=low && t<=high};
  }
  function miniTrack(c, t=JT.today()) {
    const stages = JT.schedule(c), summary = JT.stageSummary(stages, t), {low, fraction, inRange} = scale(stages, t);
    const marks = stages.filter(s=>!s.notApplicable && (s.start||s.end)).map(s=>{
      const a = fraction(s.start||s.end), w = fraction(s.end||s.start)-a;
      return `<i class="k-${h(s.kind)}" style="left:${a}%;width:${w}%"></i>`;
    }).join('');
    return `<div class="mini-track" title="${h(summary)}"><span>${h(summary)}</span>${low?`<b aria-hidden="true">${marks}${inRange?`<em style="left:${fraction(t)}%"></em>`:''}</b>`:''}</div>`;
  }

  function contestCard(c, opts={}) {
    const s = JT.status(c);
    return `<article class="ccard cat-${CAT_KEY[c.category]}-edge">
      <header>${catTag(c)}<span class="ccard-stage">${STAGE[recommendedYear(c)]}</span>${badge(s)}</header>
      <h3><a href="#contest/${encodeURIComponent(c.id)}" class="stretch">${esc(c.name)}</a></h3>
      <p class="ccard-sum">${esc(c.summary)}</p>
      <dl class="ccard-metrics"><div><dt>参赛规模</dt><dd>${h(s.team)}</dd></div><div><dt>${h(s.deadlineLabel)}</dt><dd>${h(s.deadlineValue)}</dd></div><div><dt>关联课程</dt><dd>${c.courses.length} 门</dd></div></dl>
      ${miniTrack(c)}
      <footer><span class="ccard-no">CATALOG / ${String(c.catalogNumber).padStart(2,'0')} · ${esc(c.level)}</span>${saveBtn(c,true)}${opts.compare?compareBtn(c,'btn btn-ghost btn-sm'):''}</footer>
    </article>`;
  }

  // 完整赛程时间轴（原 advisor.js timeline）
  function timeline(c, t=JT.today()) {
    const stages = JT.schedule(c), summary = JT.stageSummary(stages, t);
    const {low, high, fraction, inRange} = scale(stages, t);
    const dated = stages.filter(s=>!s.notApplicable && (s.start||s.end));
    const track = low ? `<div class="tl-track" aria-hidden="true">${inRange?`<i class="tl-today" style="left:${fraction(t)}%" title="今天"></i>`:''}
      ${dated.map(s=>{const a=fraction(s.start||s.end), b=fraction(s.end||s.start);
        return `<span class="tl-row"><i class="tl-bar k-${h(s.kind)}" style="left:${a}%;width:${b-a}%" title="${h(s.label+' '+JT.range(s))}"></i></span>`;}).join('')}
      </div><div class="tl-scale"><span>${h(low)}</span><span>${low!==high?h(high):''}</span></div>` : '';
    const localDate = summary.includes(t) ? '上海时间' : '上海时间 '+t;
    return `<p class="eyebrow-sm">${esc(c.registration.edition)} · ${h(localDate)}</p><p class="tl-phase">${h(summary)}</p>${track}
      <ol class="tl-list">${stages.map(s=>`<li><span class="dot k-${h(s.kind)}"></span><div><strong>${h(s.label)}</strong>${s.catalogLabel?`<small>${h(s.catalogLabel)}</small>`:''}</div><span class="tl-date">${h(JT.range(s))}</span>${s.source?link(s.source,'日程来源','tl-src'):'<span></span>'}</li>`).join('')}</ol>`;
  }

  // 选拔与获奖记录（原 advisor.js awardEvidence）
  function awardEvidence(c) {
    const d = JT.evidence(c).difficulty;
    if (!d) return '';
    const score = JT.awardScore(c), r = d.rate, records = [];
    if (r && score !== null) records.push(`<article class="panel"><h4>${h(r.year)} 年获奖比例</h4><p class="big-num">${JT.percentage(r.numerator/r.denominator)}</p>
      <p>${h(r.label)}，${r.numerator.toLocaleString('zh-CN')} / ${r.denominator.toLocaleString('zh-CN')} ${h(r.unit)}。</p><p class="fine">${h(r.caveat)}</p>
      <p class="rarity">获奖稀缺度 <strong>${score} / 5</strong><span class="pips">${[1,2,3,4,5].map(i=>`<i class="${i<=score?'on':''}"></i>`).join('')}</span></p><p class="fine">${h(ED.awardScale)}</p>
      <p>${link(r.numeratorSource || r.source,'查看获奖统计')}${r.denominatorSource?' · '+link(r.denominatorSource,'参赛队数来源'):''}</p>
      ${(d.previousRates || []).map(q=>`<p class="fine">${h(q.year)} 年 · ${link(q.numeratorSource || q.source, JT.percentage(q.numerator/q.denominator))}（${q.numerator.toLocaleString('zh-CN')} / ${q.denominator.toLocaleString('zh-CN')} ${h(q.unit)}）${q.denominatorSource?' · '+link(q.denominatorSource,'参赛统计'):''}<br>${h(q.caveat)}</p>`).join('')}</article>`);
    if (d.layers || d.quotas?.length) records.push(`<article class="panel"><h4>选拔流程与章程名额</h4>${d.layers?`<p class="flow">${d.layers.split('→').map(x=>`<span>${h(x.trim())}</span>`).join('<i aria-hidden="true">→</i>')}</p>`:''}
      ${(d.quotas||[]).map(q=>`<div class="quota"><div><strong>${h(q.label)}</strong><b>${JT.percentage(q.numerator/q.denominator)}</b></div><span class="meter"><i style="width:${100*q.numerator/q.denominator}%"></i></span><p class="fine">${h(q.year)} 年 · ${h(q.numerator)} / ${h(q.denominator)} ${h(q.unit)} · ${h(q.caveat)}</p></div>`).join('')}<p>${link(d.source || c.officialUrl,'查看赛制资料')}</p></article>`);
    if (d.school) records.push(`<article class="panel"><h4>交大历年参赛记录</h4><p>${h(d.school)}</p>${d.schoolSource?`<p>${link(d.schoolSource,'查看成绩来源')}</p>`:''}</article>`);
    return records.length ? `<div class="grid-auto">${records.join('')}</div>` : '';
  }

  // 赛事能力雷达（原 advisor.js radar）
  const COLORS = ['#c8161e','#2f6f86','#b7791f','#7a4fa0','#9b6659','#556d88'];
  function radar(contests) {
    const L = ED.radarLabels, center=[200,153], radius=102;
    const point=(i,v)=>{const a=i*Math.PI*2/5-Math.PI/2; return [center[0]+radius*v/5*Math.cos(a),center[1]+radius*v/5*Math.sin(a)];};
    const grid=[1,2,3,4,5].map(v=>`<polygon points="${L.map((_,i)=>point(i,v).join(',')).join(' ')}"/>`).join('');
    const labels=L.map((s,i)=>{const [x,y]=point(i,6.4),[a,b]=point(i,5);
      return `<line x1="200" y1="153" x2="${a}" y2="${b}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${s}</text>`;}).join('');
    const rows=contests.map((c,i)=>({c,v:JT.radarAxes(c),color:COLORS[i]}));
    const shapes=rows.map(({v,color})=>{
      const full = v.every(n=>n!==null) ? `<polygon points="${v.map((n,i)=>point(i,n).join(',')).join(' ')}" fill="${color}" fill-opacity=".1" stroke="none"/>` : '';
      return full + v.map((n,i)=>{
        if (n===null) return '';
        const [x,y]=point(i,n), next=(i+1)%5;
        let line='';
        if (v[next]!==null) { const [a,b]=point(next,v[next]); line=`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="2.3"/>`; }
        return line+`<circle cx="${x}" cy="${y}" r="3.8" fill="${color}"/>`;
      }).join('');
    }).join('');
    return `<section class="radar"><h3>赛事能力雷达</h3><svg viewBox="0 0 400 300" role="img" aria-label="五项指标对比，分值见下方数据表"><g class="radar-grid">${grid}${labels}</g>${shapes}</svg>
      <div class="legend">${rows.map(({c,color})=>`<span><i style="background:${color}"></i>${h(c.name)}</span>`).join('')}</div>
      <details class="disclosure"><summary>查看雷达数据与计算方法</summary><div class="table-wrap"><table><thead><tr><th scope="col">赛事</th>${L.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(({c,v})=>`<tr><th scope="row">${h(c.name)}</th>${v.map(n=>`<td>${n??'资料不足'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="fine">${h(ED.radarMethod)}</p><p class="fine">${h(ED.awardScale)} 缺少同口径数据时图中留空。</p></details></section>`;
  }

  // 课程交集与差异（原 app.js courseComparison）
  function courseComparison(contests) {
    if (contests.length < 2) return '<p class="empty-inline">再加入一项赛事，即可查看共同课程与各自侧重。</p>';
    const membership = new Map();
    contests.forEach((c,i) => new Set(c.courses).forEach(n => { if (!membership.has(n)) membership.set(n,[]); membership.get(n).push(i); }));
    const groups = new Map();
    membership.forEach((idx,n) => { const k=idx.join(','); if (!groups.has(k)) groups.set(k,[]); groups.get(k).push(n); });
    const common = groups.get(contests.map((_,i)=>i).join(',')) || [];
    const chips = names => names.map(n=>`<span class="chip">${esc(n)}</span>`).join('');
    const initials = ['A','B','C'];
    const pairs = contests.length===3 ? [[0,1],[0,2],[1,2]].filter(p=>groups.has(p.join(','))) : [];
    const own = contests.map((c,i)=>{const names=groups.get(String(i))||[];
      return `<article><h4><b class="tag-letter">${initials[i]}</b>${esc(c.name)}</h4><p class="fine">仅此项关联</p><div class="chips">${names.length?chips(names):'<span class="muted">所列课程均与其他选项重合</span>'}</div></article>`;}).join('');
    const practice = [...membership.keys()].filter(n=>ED.coursePractice[n]).map(n=>`<li><b>${esc(n)}</b><span>${esc(ED.coursePractice[n])}</span></li>`).join('');
    return `<section class="overlap"><h3>课程交集与差异</h3><div class="overlap-common"><strong>共同课程 · ${common.length} 门</strong><div class="chips">${common.length?chips(common):'<span class="muted">暂无共同课程</span>'}</div></div>
      ${pairs.map(([a,b])=>`<div class="overlap-pair"><strong>仅 ${initials[a]} 与 ${initials[b]} 共有</strong><div class="chips">${chips(groups.get([a,b].join(',')))}</div></div>`).join('')}
      <div class="overlap-own">${own}</div><details class="disclosure"><summary>查看这些课程对应的练习</summary><ul class="practice-list">${practice}</ul></details></section>`;
  }

  function compareView() {
    const cs = JT.compare.map(JT.byId);
    if (!cs.length) return '<p class="empty-inline">还没有加入对比的赛事。</p>';
    const rows = [
      ['方向', c => esc(c.category)],
      ['目录收录', c => `${esc(c.level)} · 目录序号 ${c.catalogNumber}`],
      ['建议备赛起点', c => JT.grades([recommendedYear(c)])],
      ['已收录赛程', c => (c.competitionDates || []).map(d => esc(d.start===d.end?d.start:d.start+' 至 '+d.end)).join('、') || '见赛事通知'],
      ['报名窗口', c => esc(c.registration.windowText)],
      ['参赛形式', c => `${esc(c.teamFormat)}<br>${esc(c.teamSize)}<br>${esc(c.deliveryMode)}`],
      ['参赛资格', c => esc(c.eligibility)],
      ['课程关联', c => c.courses.map(esc).join('、')],
      ['备赛难点自测', c => esc(JT.prepPrompt(c))],
      ['官方入口', c => officialEntry(c,'textlink') + officialNotice(c)]
    ];
    return `<div class="compare-heads">${cs.map((c,i)=>`<div><b class="tag-letter" style="background:${COLORS[i]}">${'ABC'[i]}</b><a href="#contest/${encodeURIComponent(c.id)}" data-close-dialog>${esc(c.name)}</a><button type="button" class="icon-btn" data-compare="${h(c.id)}" aria-label="移出对比">${icon('close',15)}</button></div>`).join('')}</div>
      <div class="compare-top">${courseComparison(cs)}${radar(cs)}</div>
      <div class="table-wrap compare-table" role="region" aria-label="并排对比表" tabindex="0"><table><caption class="sr-only">所选赛事的报名、赛制、课程与备赛难点</caption>
      <thead><tr><th scope="col">对比维度</th>${cs.map(c=>`<th scope="col">${esc(c.name)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label,fn])=>`<tr><th scope="row">${label}</th>${cs.map(c=>`<td>${fn(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  // 交大历年全国竞赛成绩：南丁格尔玫瑰图（原 advisor.js mountAwards）
  function awardsRose(records, year) {
    const items = records.filter(r => r.year === year);
    if (!items.length) return '<p class="muted">该年度暂无公开记录。</p>';
    const size = items.length, max = Math.max(1,...items.map(r=>r.count));
    const catalogIds = new Set(JT.all.map(c=>c.id));
    const sectors = items.map((r,i) => {
      if (!r.count) return '';
      const a=i*2*Math.PI/size-Math.PI/2, b=(i+1)*2*Math.PI/size-Math.PI/2-.02, rad=104*Math.sqrt(r.count/max);
      const pt=t=>[122+rad*Math.cos(t),122+rad*Math.sin(t)].join(',');
      if (size===1) return `<circle cx="122" cy="122" r="${rad}" fill="${COLORS[i%COLORS.length]}"><title>${h(r.name)} · ${r.count} ${h(r.unit)}</title></circle>`;
      return `<path d="M122,122 L${pt(a)} A${rad},${rad} 0 ${b-a>Math.PI?1:0} 1 ${pt(b)} Z" fill="${COLORS[i%COLORS.length]}"><title>${h(r.name)} · ${r.count} ${h(r.unit)}</title></path>`;
    }).join('');
    return `<div class="rose"><figure><svg viewBox="0 0 244 244" role="img" aria-label="${year}年各项赛事的获奖数量，详见文字列表"><circle cx="122" cy="122" r="104" class="rose-ring"/>${sectors}</svg><figcaption>扇区面积表示报道中的奖项数</figcaption></figure>
      <div class="rose-list">${items.map((r,i)=>`<article><h4><i style="background:${COLORS[i%COLORS.length]}"></i>${h(r.name)}<b>${r.count} ${h(r.unit)}</b></h4><p>${h(r.scope)}</p><p class="fine">${h(r.breakdown)} · ${link(r.source,'查看公开来源')}${r.linkToCatalog && catalogIds.has(r.contestId)?` · <a href="#contest/${encodeURIComponent(r.contestId)}">查看 2026 届赛事</a>`:''}</p></article>`).join('')}</div></div>`;
  }

  function sectionHead(eyebrow, title, extra='') {
    return `<div class="page-head"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1></div>${extra}</div>`;
  }

  window.JTC = {icon, catTag, badge, saveBtn, compareBtn, officialEntry, officialNotice, miniTrack, contestCard, timeline, awardEvidence, radar, courseComparison, compareView, awardsRose, sectionHead, COLORS};
})();
