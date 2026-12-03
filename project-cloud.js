(() => {
  // Follow the previous detail view through re-renders and viewport changes.
  let previousContest = '', previousScope = '', previousWords = [], backdrop = [];
  let sizeObserver, activeLayout, previousFocus = '';
  document.fonts?.addEventListener('loadingdone', () => activeLayout?.());
  window.mountProjectCloud = function(container, contest, catalogue, practice, source = catalogue) {
    if (!container) return;
    const courses = [...new Set(contest.courses)];
    const keywords = contest.searchKeywords?.length ? contest.searchKeywords : [{term:contest.name}];
    const terms = keywords.map(keyword => keyword.term);
    const scope = source.map(c => c.id).sort().join('|');
    const depth = window.JingtuCloudBackdrop;
    sizeObserver?.disconnect();
    activeLayout = null;
    if (depth && (scope !== previousScope || !previousContest)) {
      const parentCourses = [...new Set(source.flatMap(c => c.courses))];
      backdrop = depth.fromLabels(parentCourses);
    } else if (depth && contest.id !== previousContest) {
      backdrop = previousWords;
    }
    if (previousContest !== contest.id) previousFocus = '';
    previousScope = scope;
    previousContest = contest.id;
    let focused = keywords.find(keyword => keyword.term === previousFocus) || null;
    let layer = null;
    const buttons = new Map();
    const nodes = (tag, text, className) => {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    };
    const field = nodes('div', null, 'project-terms');
    field.setAttribute('role','group');
    field.setAttribute('aria-label', contest.name + '的赛事检索词');
    const foreground = nodes('div', null, 'project-foreground');
    field.append(foreground);
    const note = nodes('div', null, 'term-evidence');
    note.setAttribute('aria-live','polite');
    function externalLink(text, href) {
      const link = nodes('a',text);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      return link;
    }
    function showSearch(keyword) {
      const example = keyword.exampleUrl && new URL(keyword.exampleUrl);
      const query = encodeURIComponent(keyword.term);
      const onZhihu = example?.hostname.endsWith('.zhihu.com');
      const search = onZhihu ? 'https://www.zhihu.com/search?type=content&q=' : 'https://search.bilibili.com/all?keyword=';
      const action = externalLink(onZhihu ? '在知乎搜索' : '在哔哩哔哩搜索',search + query);
      action.setAttribute('aria-label',action.textContent + '：' + keyword.term);
      note.replaceChildren(nodes('strong',keyword.term),action);
      if (example) {
        const direct = externalLink('查看检索示例',example.href);
        direct.title = keyword.exampleTitle;
        direct.setAttribute('aria-label','查看检索示例：' + keyword.exampleTitle);
        note.append(direct);
      }
    }
    const back = nodes('button','返回总云图','project-cloud-back');
    back.type = 'button';
    back.addEventListener('click', () => {
      if (focused) switchLayer(null, buttons.get(focused.term));
    });
    note.classList.add('term-search-actions');

    function layout() {
      if (!depth || !field.isConnected || !field.clientWidth) return;
      const front = [...buttons.values()];
      if (layer) {
        const placed = depth.arrange(field, layer, front);
        if (!placed.length && !foreground.style.paddingBlock) {
          foreground.style.paddingBlock = '48px';
          depth.arrange(field, layer, front);
        }
      }
      previousWords = depth.capture(field, front);
    }
    function renderLayer(keyword, searchKeyword) {
      focused = keyword;
      previousFocus = keyword?.term || '';
      field.dataset.layer = keyword ? 'related' : 'root';
      field.setAttribute('aria-label', keyword ? keyword.term + '与同场赛事的其他检索词' : contest.name + '的赛事检索词');
      buttons.clear();
      foreground.replaceChildren();
      foreground.style.removeProperty('padding-block');
      const neighbors = keywords.filter(item => item !== keyword);
      for (const item of keyword ? [keyword, ...neighbors] : keywords) {
        const button = nodes('button',item.term,'term-tag');
        button.type = 'button';
        button.dataset.projectTerm = item.term;
        button.setAttribute('aria-pressed',String(item === keyword));
        if (item === keyword) {
          button.classList.add('project-focus');
        } else if (keyword) {
          button.classList.add(neighbors.indexOf(item) % 2 ? 'project-related-after' : 'project-related-before');
        }
        button.addEventListener('click',() => {
          if (item !== focused) switchLayer(item,button);
        });
        buttons.set(item.term,button);
        foreground.append(button);
      }
      showSearch(searchKeyword);
      back.hidden = !keyword;
      note.append(back);
      if (depth) {
        // The solid words belong to this contest. Its courses and the previous overview
        // supply context behind them, with duplicate labels removed by the backdrop.
        const context = keyword ? [...depth.fromLabels(courses), ...backdrop] : backdrop;
        depth.mount(field,context,terms);
        layer = field.querySelector(':scope > .cloud-depth-backdrop');
        layout();
      }
    }
    function switchLayer(keyword, trigger) {
      const searchKeyword = keyword || focused;
      const arrival = () => buttons.get(searchKeyword.term);
      const update = () => {
        renderLayer(keyword,searchKeyword);
        arrival()?.focus({preventScroll:true});
      };
      if (window.JingtuCloudTransition) {
        window.JingtuCloudTransition.run(field,trigger,update,arrival,{returning:!keyword});
      } else {
        update();
      }
    }
    const coursePanel = nodes('div',null,'project-courses');
    const courseBar = nodes('div',null,'project-course-options');
    courseBar.setAttribute('role','group');
    courseBar.setAttribute('aria-label','关联课程');
    courseBar.append(nodes('strong','关联课程'));
    const courseInfo = nodes('div',null,'term-evidence');
    courseInfo.hidden = true;
    courseInfo.setAttribute('aria-live','polite');
    for (const name of courses) {
      const button = nodes('button',name);
      button.type = 'button';
      button.setAttribute('aria-pressed','false');
      button.addEventListener('click',() => {
        const open = button.getAttribute('aria-pressed') !== 'true';
        for (const item of courseBar.querySelectorAll('button')) item.setAttribute('aria-pressed',String(open && item === button));
        courseInfo.hidden = !open;
        courseInfo.replaceChildren();
        if (!open) return;
        if (practice[name]) courseInfo.append(nodes('p','练习示例：' + practice[name]));
        const other = catalogue.filter(c => c.id !== contest.id && c.courses.includes(name));
        if (!other.length) return;
        const links = nodes('details',null,'related-contests');
        links.append(nodes('summary',`同样关联「${name}」的其他赛事（${other.length}）`));
        const list = nodes('ul');
        for (const c of other) {
          const li = nodes('li'), a = nodes('a',c.name);
          a.href = '#contest/' + encodeURIComponent(c.id);
          a.dataset.calendarContest = c.id;
          li.append(a); list.append(li);
        }
        links.append(list);courseInfo.append(links);
      });
      courseBar.append(button);
    }
    coursePanel.append(courseBar,courseInfo);
    container.replaceChildren(field,note,coursePanel);
    renderLayer(focused,focused || keywords[0]);
    if (depth) {
      activeLayout = layout;
      document.fonts?.ready.then(() => {
        if (activeLayout === layout) layout();
      });
      sizeObserver = new ResizeObserver(layout);
      sizeObserver.observe(field);
      sizeObserver.observe(foreground);
    }
  };
})();
