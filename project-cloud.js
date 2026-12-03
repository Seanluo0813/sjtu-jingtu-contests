(() => {
  // Follow the previous detail view through re-renders and viewport changes.
  let previousContest = '', previousScope = '', previousWords = [], backdrop = [];
  let sizeObserver, activeLayout;
  document.fonts?.addEventListener('loadingdone', () => activeLayout?.());
  // Each word comes from this contest. Links below a word require an exact match
  // in the same catalogue field, independent of whichever contests are on screen.
  window.mountProjectCloud = function(container, contest, catalogue, practice, source = catalogue) {
    if (!container) return;
    const courses = [...new Set(contest.courses)];
    const tags = [...new Set(contest.tags || [])].filter(tag => !/^\d{4}$/.test(tag) && !courses.includes(tag));
    const terms = [...courses, ...tags];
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
    previousScope = scope;
    previousContest = contest.id;
    const buttons = new Map();
    const nodes = (tag, text, className) => {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      if (className) node.className = className;
      return node;
    };
    const field = nodes('div', null, 'project-terms');
    field.setAttribute('role','group');
    field.setAttribute('aria-label', contest.name + '的关联课程与标签');
    const foreground = nodes('div', null, 'project-foreground');
    field.append(foreground);
    const note = nodes('div', null, 'term-evidence');
    note.setAttribute('aria-live','polite');
    function select(name) {
      const isCourse = courses.includes(name);
      for (const [word,button] of buttons) button.setAttribute('aria-pressed', String(word === name));
      note.replaceChildren(nodes('strong', name + (isCourse ? ' · 关联课程' : ' · 赛事标签')));
      note.append(nodes('p',isCourse && practice[name] ? '练习示例：' + practice[name] : contest.summary));
      const other = catalogue.filter(c => c.id!==contest.id && (isCourse ? c.courses : c.tags || []).includes(name));
      if (other.length) {
        const links = nodes('details',null,'related-contests');
        links.append(nodes('summary',`同样关联「${name}」的其他赛事（${other.length}）`));
        const list = nodes('ul');
        for (const c of other) {
          const li = nodes('li'), a = nodes('a',c.name);
          a.href = '#contest/' + encodeURIComponent(c.id);
          a.dataset.calendarContest = c.id;
          li.append(a); list.append(li);
        }
        links.append(list);note.append(links);
      }
    }
    for (const name of terms) {
      const button = nodes('button',name,courses.includes(name) ? 'term-course' : 'term-tag');
      button.type = 'button';
      button.addEventListener('click',() => select(name));
      buttons.set(name,button);foreground.append(button);
    }
    container.replaceChildren(field,note);
    if (terms.length) select(terms[0]);
    if (depth) {
      depth.mount(field, backdrop, terms);
      const layer = field.querySelector(':scope > .cloud-depth-backdrop');
      const front = [...buttons.values()];
      const layout = () => {
        if (!field.isConnected || !field.clientWidth) return;
        if (layer) {
          const placed = depth.arrange(field, layer, front);
          if (!placed.length && !foreground.style.paddingBlock) {
            foreground.style.paddingBlock = '46px';
            depth.arrange(field, layer, front);
          }
        }
        previousWords = depth.capture(field, front);
      };
      activeLayout = layout;
      layout();
      document.fonts?.ready.then(() => {
        if (activeLayout === layout) layout();
      });
      sizeObserver = new ResizeObserver(layout);
      sizeObserver.observe(field);
      sizeObserver.observe(foreground);
    }
  };
})();
