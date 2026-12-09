(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  const sourceCanOpen=r=>{if(r.sourceAccess===200)return true;try{return r.officialAccess!=='unavailable'||new URL(r.source).hostname!==new URL(r.officialUrlCandidate).hostname;}catch{return false;}};
  const rows = window.COMPETITION_RESULTS || [], db = window.SJTU_EVIDENCE;
  const host = document.querySelector('#competitionResults');
  host.innerHTML = `<p class="advisor-note">与目录同步 ${rows.length} 项活动 · 核对日期 ${esc(db.checkedAt)}。展示最近已核实结果与明确的届次；能力认证单列成绩说明；成绩按届次、赛区与赛道区分。没有完整名单时保留查询入口，不推算奖数。 <a href="results-audit.md" target="_blank" rel="noopener">核对记录</a> · <a href="competition-results.json" download>下载成绩资料</a></p>
    <label class="results-search">查找赛事 <input type="search" id="resultSearch" placeholder="输入赛事名称或关键词"></label>
    <p id="resultCount" class="advisor-note" aria-live="polite"></p><div class="results-list"></div>`;
  const list = host.querySelector('.results-list'), search = host.querySelector('input');
  function draw() {
    const term=search.value.trim().toLowerCase();
    const items=rows.filter(r=>(r.name+' '+r.status+' '+r.summary).toLowerCase().includes(term));
    host.querySelector('#resultCount').textContent=`显示 ${items.length} / ${rows.length} 项赛事`;
    list.innerHTML=items.map(r=>`<article class="result-card"><div class="result-card-head"><h3>${esc(r.name)}</h3><span class="result-status">${esc(r.status)}</span></div><p>${esc(r.summary)}</p><div class="result-links">${r.source&&sourceCanOpen(r)?link(r.source,r.resultVerified?'查看成绩来源':'查看核查依据'):'<span>官方资料链接当前无法访问</span>'}${r.officialUrl && r.officialAccess!=='unavailable' && r.source!==r.officialUrl?link(r.officialUrl,'赛事官网'):r.officialAccess==='unavailable'?'<span class="official-unavailable">赛事官网暂不可访问</span>':''}<a href="#contest/${encodeURIComponent(r.contestId)}">赛事详情 →</a></div></article>`).join('') || '<p>没有匹配的赛事。</p>';
  }
  search.addEventListener('input',draw);draw();
  const guide=document.querySelector('#sjtuGuide');
  const verifiedRecords=(db.awards||[]).filter(record=>record.source && record.count>0);
  const verifiedCoverage=(db.schoolCoverage||[]).filter(record=>record.status==='有核实记录' && verifiedRecords.some(award=>award.contestId===record.contestId));
  if (verifiedCoverage.length) {
    const coverage=document.createElement('section');coverage.className='school-coverage';
    coverage.innerHTML=`<h3>已核实的交大参赛记录</h3><p class="advisor-note">以下 ${verifiedCoverage.length} 项赛事已有可追溯的交大记录。点击文章或名单查看原始依据；仅代表已核实的范围。</p><div class="coverage-list">${verifiedCoverage.map(record=>{
      const contest=rows.find(item=>item.contestId===record.contestId);
      const sources=[...new Map(verifiedRecords.filter(award=>award.contestId===record.contestId).map(award=>[award.source,award])).values()];
      return `<article><h4>${esc(contest?.name||record.contestId)}</h4><p><span class="result-status">已核实</span> · ${record.years.join('、')}</p><p>${esc(record.note)}</p><div class="result-links">${sources.map(award=>link(award.source,award.year+' 年核实文章 / 名单')).join('')}<a href="#contest/${encodeURIComponent(record.contestId)}">赛事详情 →</a></div></article>`;
    }).join('')}</div>`;
    guide.append(coverage);
  }
  const relatedRecords=(db.relatedAwards||[]).filter(record=>record.source && record.count>0);
  if (relatedRecords.length) {
    const related=document.createElement('section');related.className='related-awards';
    related.innerHTML=`<h3>已核实的相关赛道记录</h3><p class="advisor-note">以下属于同名赛事的其他赛道，单独展示，不计入目录所列赛道成绩。</p>${relatedRecords.map(record=>`<article class="result-card"><h4>${esc(record.year+' · '+record.name)}</h4><p>${esc(record.scope)}</p><p>${esc(record.breakdown)}</p>${link(record.source,'查看核实文章')}</article>`).join('')}`;
    guide.append(related);
  }
})();

