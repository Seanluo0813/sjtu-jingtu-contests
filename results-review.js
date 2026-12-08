(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  const rows = window.COMPETITION_RESULTS || [], db = window.SJTU_EVIDENCE;
  const host = document.querySelector('#competitionResults');
  host.innerHTML = `<p class="advisor-note">覆盖目录全部 ${rows.length} 项赛事 · 核对日期 ${esc(db.checkedAt)}。优先展示 2026 届官网结果；成绩按届次、赛区与赛道区分。没有完整名单时保留查询入口，不推算奖数。 <a href="results-audit.md" target="_blank" rel="noopener">核对记录</a> · <a href="competition-results.json" download>下载成绩资料</a></p>
    <label class="results-search">查找赛事 <input type="search" id="resultSearch" placeholder="输入赛事名称或关键词"></label>
    <p id="resultCount" class="advisor-note" aria-live="polite"></p><div class="results-list"></div>`;
  const list = host.querySelector('.results-list'), search = host.querySelector('input');
  function draw() {
    const term=search.value.trim().toLowerCase();
    const items=rows.filter(r=>(r.name+' '+r.status+' '+r.summary).toLowerCase().includes(term));
    host.querySelector('#resultCount').textContent=`显示 ${items.length} / ${rows.length} 项赛事`;
    list.innerHTML=items.map(r=>`<article class="result-card"><div class="result-card-head"><h3>${esc(r.name)}</h3><span class="result-status">${esc(r.status)}</span></div><p>${esc(r.summary)}</p><div class="result-links">${link(r.source,'查看成绩来源')}${r.source!==r.officialUrl?link(r.officialUrl,'赛事官网'):''}<a href="#contest/${encodeURIComponent(r.contestId)}">赛事详情 →</a></div></article>`).join('') || '<p>没有匹配的赛事。</p>';
  }
  search.addEventListener('input',draw);draw();
  const guide=document.querySelector('#sjtuGuide');
  const coverage=document.createElement('section');coverage.className='school-coverage';
  coverage.innerHTML=`<h3>25 项赛事的交大记录核对</h3><p class="advisor-note">重点查阅 2023—2026 年。下表列出全部收录赛事；“待核实”表示证据尚不完整，不表示未参赛或零获奖。学院、团队报道只统计明确提及的范围。</p><div class="coverage-list">${db.schoolCoverage.map(r=>{
    const c=rows.find(c=>c.contestId===r.contestId);
    return `<article><h4>${esc(c.name)}</h4><p><span class="result-status">${esc(r.status)}</span>${r.years.length?' · '+r.years.join('、'):''}</p><p>${esc(r.note)}</p><div class="result-links">${link(c.source,'官网成绩入口')}<a href="#contest/${encodeURIComponent(c.contestId)}">赛事详情 →</a></div></article>`;
  }).join('')}</div>`;
  guide.append(coverage);
  const related=document.createElement('section');related.className='related-awards';
  related.innerHTML=`<h3>相关赛道记录</h3><p class="advisor-note">以下记录属于同名赛事的其他赛道，单独展示，不计入目录所列赛道成绩。</p>${(db.relatedAwards||[]).map(r=>`<article class="result-card"><h4>${esc(r.year+' · '+r.name)}</h4><p>${esc(r.scope)}</p><p>${esc(r.breakdown)}</p>${link(r.source,'校方报道')}</article>`).join('')}`;
  guide.append(related);
})();
