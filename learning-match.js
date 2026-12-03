(() => {
  'use strict';
  const storageKey = 'jingtu.match.courses.v1';

  function mount(panel, contests, openContest) {
    const counts = new Map();
    for (const contest of contests) {
      for (const course of new Set(contest.courses)) counts.set(course, (counts.get(course) || 0) + 1);
    }
    const courses = [...counts.keys()].sort((a,b) => counts.get(b)-counts.get(a) || a.localeCompare(b,'zh-CN'));
    const selected = new Set();
    try {
      const values = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(values)) for (const name of values) if (counts.has(name)) selected.add(name);
    } catch {}
    const find = selector => panel.querySelector(selector);
    const node = (tag, text, className) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    panel.innerHTML = `
      <div class="match-intro"><h2>我的课程匹配</h2><p>选出已经学过的课程，查看可以一起备赛的赛事和接下来可补的知识。</p></div>
      <div class="match-layout"><div class="match-input">
        <h3>已学课程</h3>
        <label class="match-search"><span class="sr-only">查找已学课程</span><input type="search" placeholder="查找课程" autocomplete="off"></label>
        <div class="match-options" aria-label="课程选项" role="group"></div>
        <button class="match-more" type="button" aria-expanded="false">展开全部课程</button>
        <div class="match-selected"><h4>已选 <span></span></h4><button class="match-clear" type="button">清空选择</button><div class="match-tags"></div></div>
      </div><div class="match-output">
        <div class="match-output-head"><h3>赛事匹配结果</h3><select id="matchCategory" aria-label="匹配结果的竞赛方向"><option value="">全部方向</option></select></div>
        <p class="match-status" role="status"></p><div class="match-ranked"></div>
      </div></div>`;
    const options = find('.match-options'), query = find('input'), more = find('.match-more');
    const select = find('select'), chips = find('.match-tags'), results = find('.match-ranked');
    for (const category of new Set(contests.map(c => c.category))) select.add(new Option(category, category));
    let expanded = false, showAllMatches = false;

    function courseOptions() {
      const search = query.value.trim().toLocaleLowerCase();
      const names = courses.filter(name => name.toLocaleLowerCase().includes(search));
      options.replaceChildren();
      for (const name of search || expanded ? names : names.slice(0,8)) {
        const button = node('button',name); button.type = 'button'; button.dataset.courseToggle = name;
        button.setAttribute('aria-pressed',String(selected.has(name))); options.append(button);
      }
      if (!names.length) options.append(node('p','没有找到这门课，试试缩短关键词。'));
      more.hidden = Boolean(search) || courses.length<=8;
      more.textContent = expanded ? '收起课程' : '展开全部 '+courses.length+' 门课程';
      more.setAttribute('aria-expanded',String(expanded));
    }
    function selectionSummary() {
      find('.match-selected h4 span').textContent = selected.size+' 门';
      find('.match-clear').disabled = !selected.size;
      chips.replaceChildren();
      for (const name of selected) {
        const chip = node('button',name+' ×'); chip.type = 'button'; chip.dataset.removeCourse = name;
        chip.setAttribute('aria-label','移除已选课程'+name); chips.append(chip);
      }
    }
    function resultCard(row) {
      const card = node('article',null,'match-result');
      const top = node('div',null,'match-result-title');
      const a = node('a',row.contest.name); a.href = '#contest/'+encodeURIComponent(row.contest.id);
      a.dataset.matchContest = row.contest.id;
      const title = node('h4'); title.append(a);
      const score = node('span',row.hits.length+' / '+row.total+' 门','match-score');
      score.setAttribute('aria-label','关联的 '+row.total+' 门课程中已选 '+row.hits.length+' 门');
      top.append(title,score);
      const meter = node('div',null,'match-meter'); meter.setAttribute('aria-hidden','true');
      const fill = node('i'); fill.style.width=(100*row.hits.length/row.total)+'%';meter.append(fill);
      const covered = node('p');covered.append(node('b','已覆盖'),document.createTextNode(row.hits.join('、')));
      const next = node('p');next.append(node('b',row.missing.length?'可补充':'下一步'),document.createTextNode(row.missing.length ? row.missing.join('、') : '打开详情，从第一项练习开始。'));
      card.append(top,meter,covered,next);
      return card;
    }
    function renderResults() {
      results.replaceChildren();
      if (!selected.size) {
        find('.match-status').textContent='选择一门或多门课程，即可按课程覆盖比例查看赛事。';
        const presets=node('div',null,'match-presets'); presets.append(node('h4','从常见课程组合开始'));
        for (const group of [['程序设计','数据结构','算法设计'],['线性代数','概率统计','Python程序设计'],['数字逻辑','计算机组成','嵌入式系统']]) {
          if (!group.every(name=>counts.has(name))) continue;
          const button=node('button',group.join(' + ')); button.type='button';
          button.addEventListener('click',()=>{for(const name of group)selected.add(name);changed();options.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});});
          presets.append(button);
        }
        results.append(presets);return;
      }
      const ranking = contests.filter(c=>!select.value || c.category===select.value).map(contest=>{
        const related=[...new Set(contest.courses)];
        return {contest,total:related.length,hits:related.filter(n=>selected.has(n)),missing:related.filter(n=>!selected.has(n))};
      }).filter(row=>row.hits.length).sort((a,b)=>
        b.hits.length/b.total - a.hits.length/a.total || b.hits.length-a.hits.length || a.contest.name.localeCompare(b.contest.name,'zh-CN'));
      find('.match-status').textContent = ranking.length
        ? `匹配 ${ranking.length} 项，按已选课程占赛事关联课程的比例排序。`
        : '这个方向暂无课程交集。可更换方向，或再选一门课。';
      for (const row of ranking.slice(0,showAllMatches?ranking.length:3)) results.append(resultCard(row));
      if (ranking.length>3) {
        const button=node('button',showAllMatches?'收起其余赛事':`再看 ${ranking.length-3} 项赛事`,'match-expand');
        button.type='button';button.setAttribute('aria-expanded',String(showAllMatches));
        button.addEventListener('click',()=>{showAllMatches=!showAllMatches;renderResults();const target=showAllMatches?results.querySelectorAll('article a')[3]:results.querySelector('.match-expand');target?.focus();});results.append(button);
      }
    }
    function changed() {
      try { localStorage.setItem(storageKey,JSON.stringify([...selected])); } catch {}
      showAllMatches=false;courseOptions();selectionSummary();renderResults();
    }
    options.addEventListener('click',event=>{
      const name=event.target.closest('button')?.dataset.courseToggle;if (!name) return;
      if (selected.has(name)) selected.delete(name);else selected.add(name);
      changed();[...options.querySelectorAll('button')].find(b=>b.dataset.courseToggle===name)?.focus({preventScroll:true});
    });
    chips.addEventListener('click',event=>{
      const name=event.target.closest('button')?.dataset.removeCourse;if(!name) return;
      selected.delete(name);changed();(chips.querySelector('button') || query).focus({preventScroll:true});
    });
    more.addEventListener('click',()=>{expanded=!expanded;courseOptions();});
    find('.match-clear').addEventListener('click',()=>{selected.clear();changed();query.focus({preventScroll:true});});
    query.addEventListener('input',courseOptions);
    select.addEventListener('change',()=>{showAllMatches=false;renderResults();});
    results.addEventListener('click',event=>{
      const link=event.target.closest('[data-match-contest]');
      if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();openContest(link.dataset.matchContest);
      }
    });
    courseOptions();selectionSummary();renderResults();
    window.JingtuSelects?.refresh();
  }
  window.JingtuCourseMatch = {mount};
})();
