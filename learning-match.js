(() => {
  'use strict';
  const storageKey = 'jingtu.match.courses.v1';

  function mount(panel, contests, openContest, isCompared=()=>false) {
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
      <div class="match-intro"><h2>我的课程匹配</h2></div>
      <div class="match-layout"><section class="match-input" aria-labelledby="matchInputTitle">
        <h3 id="matchInputTitle">已学课程</h3>
        <label class="match-search"><span class="sr-only">查找已学课程</span><input type="search" placeholder="查找课程" autocomplete="off"></label>
        <div class="match-options" aria-label="课程选项" role="group"></div>
        <div class="match-selected"><h4>已选中 <span></span></h4><button class="match-clear" type="button">清空选择</button><div class="match-tags"></div></div>
      </section><section class="match-output" aria-labelledby="matchOutputTitle">
        <div class="match-output-head"><h3 id="matchOutputTitle">赛事匹配结果</h3><select id="matchCategory" aria-label="匹配结果的竞赛方向"><option value="">全部方向</option></select></div>
        <div class="advisor-preferences"></div><p class="match-status" role="status"></p><div class="match-ranked"></div>
      </section></div>`;
    const options = find('.match-options'), query = find('input');
    const select = find('select'), chips = find('.match-tags'), results = find('.match-ranked');
    for (const category of new Set(contests.map(c => c.category))) select.add(new Option(category, category));

    const preferences = window.JingtuAdvisor.mountPreferences(find('.advisor-preferences'), renderResults);
    const layout = find('.match-layout'), inputPanel = find('.match-input');
    function measureEntryTop() {
      const anchorInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      const titleHeight = layout.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      panel.style.setProperty('--match-entry-top',Math.ceil(anchorInset + titleHeight)+'px');
    }
    const panelObserver = new ResizeObserver(measureEntryTop);
    panelObserver.observe(document.querySelector('header'));
    panelObserver.observe(find('.match-intro'));
    measureEntryTop();

    function courseOptions() {
      const search = query.value.trim().toLocaleLowerCase();
      const matched = courses.filter(name => name.toLocaleLowerCase().includes(search));
      const names = matched.filter(name => !selected.has(name));
      options.replaceChildren();
      for (const name of names) {
        const button = node('button',name); button.type = 'button'; button.dataset.courseToggle = name;
        options.append(button);
      }
      if (!names.length) options.append(node('p',matched.length ? (search ? '匹配的课程均已选中。' : '全部课程均已选中。') : '没有找到这门课，试试缩短关键词。'));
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
    function resultCard(row, starter) {
      const card = node('article',null,'match-result');
      const top = node('div',null,'match-result-title');
      const a = node('a',row.contest.name); a.href = '#contest/'+encodeURIComponent(row.contest.id);
      a.dataset.matchContest = row.contest.id;
      const title = node('h4'); title.append(a);
      top.append(title);
      card.append(top);
      if (selected.size) {
        const score = node('span',row.hits.length+' / '+row.total+' 门','match-score');
        score.setAttribute('aria-label','关联的 '+row.total+' 门课程中已选 '+row.hits.length+' 门');
        top.append(score);
        const meter = node('div',null,'match-meter'); meter.setAttribute('aria-hidden','true');
        const fill = node('i'); fill.style.width=(100*row.hits.length/row.total)+'%';meter.append(fill);
        const covered = node('p');
        if (row.hits.length) covered.append(node('b','已覆盖'),document.createTextNode(row.hits.join('、')));
        else covered.textContent='符合参赛偏好，已选课程尚未覆盖这项赛事。';
        card.append(meter,covered);
      }
      const next = node('p');
      if (row.missing.length) next.append(node('b',starter?'起步课程':'可补充'),document.createTextNode(row.missing.join('、')));
      else next.append(node('b','下一步'),document.createTextNode('打开详情，从第一项练习开始。'));
      const foot = node('div',null,'advisor-result-foot');
      if (row.recommendation !== null) foot.append(node('span','推荐分 '+row.recommendation+' / 100','advisor-score'));
      const compared=isCompared(row.contest.id);
      const button=node('button',compared?'移出对比':'加入对比');
      button.type='button';button.dataset.compare=row.contest.id;button.dataset.advisorCompare='';
      button.setAttribute('aria-pressed',String(compared));
      foot.append(button);
      card.append(next,foot);
      return card;
    }
    function renderResults() {
      results.replaceChildren();
      if (!selected.size) {
        const presets=node('div',null,'match-presets'); presets.append(node('h4','常见课程组合'));
        for (const group of [['程序设计','数据结构','算法设计'],['线性代数','概率统计','Python程序设计'],['数字逻辑','计算机组成','嵌入式系统']]) {
          if (!group.every(name=>counts.has(name))) continue;
          const button=node('button',group.join(' + ')); button.type='button';
          button.addEventListener('click',event=>{for(const name of group)selected.add(name);changed();focusInputControl(chips.firstElementChild,event.detail===0);});
          presets.append(button);
        }
        results.append(presets);
      }
      const usePreferences=preferences.active();
      const starter=!selected.size && !usePreferences;
      const ranking = contests.filter(c=>!select.value || c.category===select.value).map(contest=>{
        const related=[...new Set(contest.courses)], hits=related.filter(n=>selected.has(n));
        const recommendation=usePreferences?preferences.score(contest,hits.length,related.length,selected.size>0):null;
        return {contest,total:related.length,hits,missing:related.filter(n=>!selected.has(n)),recommendation};
      }).filter(row=>starter ? window.JingtuAdvisor.matchesBeginner(row.contest) : row.hits.length || row.recommendation>0).sort((a,b)=>
        (b.recommendation ?? 0)-(a.recommendation ?? 0) || b.hits.length/b.total-a.hits.length/a.total ||
        b.hits.length-a.hits.length || a.contest.name.localeCompare(b.contest.name,'zh-CN'));
      const shown=selected.size?ranking:ranking.slice(0,6);
      const status=find('.match-status');
      if (!shown.length) {
        status.textContent='这个方向没有匹配赛事，试试换个方向或再选一门课。';
      } else if (starter) {
        status.textContent='可从常见课程组合或下方的新手赛事开始。';
        results.append(node('h4','新手起步赛事','match-starter-heading'));
      } else if (usePreferences) {
        status.textContent=`按已选条件推荐 ${shown.length} 项赛事，按推荐分排序。`;
      } else {
        status.textContent=`匹配 ${shown.length} 项，按已学课程占该赛事关联课程的比例排序。`;
      }
      for (const row of shown) results.append(resultCard(row,starter));
    }
    function changed() {
      try { localStorage.setItem(storageKey,JSON.stringify([...selected])); } catch {}
      courseOptions();selectionSummary();renderResults();
    }
    function focusInputControl(control,keyboard) {
      control.focus({preventScroll:true});
      if (!keyboard) return;
      for (const scroller of [control.closest('.match-options,.match-tags'),inputPanel]) {
        if (!scroller || scroller.scrollHeight<=scroller.clientHeight) continue;
        const panelBox = scroller.getBoundingClientRect(), box = control.getBoundingClientRect();
        if (box.top < panelBox.top+4) scroller.scrollTop += box.top-panelBox.top-4;
        else if (box.bottom > panelBox.bottom-4) scroller.scrollTop += box.bottom-panelBox.bottom+4;
      }
    }
    function focusRemaining(container,index,fallback,keyboard) {
      const buttons=container.querySelectorAll('button');
      focusInputControl(buttons[Math.min(index,buttons.length-1)] || fallback,keyboard);
    }
    options.addEventListener('click',event=>{
      const button=event.target.closest('[data-course-toggle]');if (!button) return;
      const index=[...options.children].indexOf(button);
      selected.add(button.dataset.courseToggle);changed();
      const keyboard = event.detail===0;
      focusRemaining(options,index,keyboard ? query : chips.lastElementChild,keyboard);
    });
    chips.addEventListener('click',event=>{
      const button=event.target.closest('[data-remove-course]');if(!button) return;
      const index=[...chips.children].indexOf(button);
      selected.delete(button.dataset.removeCourse);changed();focusRemaining(chips,index,query,event.detail===0);
    });
    find('.match-clear').addEventListener('click',event=>{selected.clear();changed();focusInputControl(query,event.detail===0);});
    query.addEventListener('input',courseOptions);
    select.addEventListener('change',renderResults);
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

