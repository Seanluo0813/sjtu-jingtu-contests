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
      <div class="match-intro"><h2>我的课程匹配</h2></div>
      <div class="match-layout"><section class="match-input" aria-labelledby="matchInputTitle">
        <h3 id="matchInputTitle">已学课程</h3>
        <label class="match-search"><span class="sr-only">查找已学课程</span><input type="search" placeholder="查找课程" autocomplete="off"></label>
        <div class="match-options" aria-label="课程选项" role="group"></div>
        <div class="match-selected"><h4>已选中 <span></span></h4><button class="match-clear" type="button">清空选择</button><div class="match-tags"></div></div>
      </section><section class="match-output" aria-labelledby="matchOutputTitle">
        <div class="match-output-head"><h3 id="matchOutputTitle">赛事匹配结果</h3><select id="matchCategory" aria-label="匹配结果的竞赛方向"><option value="">全部方向</option></select></div>
        <p class="match-status" role="status"></p><div class="match-ranked"></div>
      </section></div>`;
    const options = find('.match-options'), query = find('input');
    const select = find('select'), chips = find('.match-tags'), results = find('.match-ranked');
    for (const category of new Set(contests.map(c => c.category))) select.add(new Option(category, category));

    const layout = find('.match-layout'), header = document.querySelector('header');
    const inputPanel = find('.match-input'), outputPanel = find('.match-output');
    let stickyTop, arrivalTop, fittedTop, fitFrame;
    function fitCoursePanel() {
      fitFrame = 0;
      const top = Math.ceil(Math.max(stickyTop,Math.min(arrivalTop,layout.getBoundingClientRect().top)));
      if (top !== fittedTop) {
        fittedTop = top;
        panel.style.setProperty('--match-visible-top',top+'px');
      }
    }
    function measureCoursePanel() {
      const gap = parseFloat(getComputedStyle(panel).getPropertyValue('--match-gutter')) || 16;
      stickyTop = header.getBoundingClientRect().bottom + gap;
      const anchorInset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || stickyTop;
      arrivalTop = anchorInset + layout.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      fitCoursePanel();
    }
    const panelObserver = new ResizeObserver(measureCoursePanel);
    panelObserver.observe(header); panelObserver.observe(find('.match-intro'));
    const resultObserver = new ResizeObserver(()=>{
      inputPanel.style.setProperty('--match-results-height',outputPanel.offsetHeight+'px');
    });
    resultObserver.observe(outputPanel);
    window.addEventListener('resize',measureCoursePanel);
    window.addEventListener('scroll',()=>{
      if (!fitFrame) fitFrame = requestAnimationFrame(fitCoursePanel);
    },{passive:true});
    measureCoursePanel();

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
        find('.match-status').textContent='先选一门课，或从下面的课程组合开始。';
        const presets=node('div',null,'match-presets'); presets.append(node('h4','常见课程组合'));
        for (const group of [['程序设计','数据结构','算法设计'],['线性代数','概率统计','Python程序设计'],['数字逻辑','计算机组成','嵌入式系统']]) {
          if (!group.every(name=>counts.has(name))) continue;
          const button=node('button',group.join(' + ')); button.type='button';
          button.addEventListener('click',event=>{for(const name of group)selected.add(name);changed();focusInputControl(chips.firstElementChild,event.detail===0);});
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
        ? `匹配 ${ranking.length} 项，按已学课程占该赛事关联课程的比例排序。`
        : '这个方向没有匹配赛事，试试换个方向或再选一门课。';
      for (const row of ranking) results.append(resultCard(row));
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
