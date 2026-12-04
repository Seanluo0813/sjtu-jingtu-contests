(() => {
  'use strict';

  function nodes(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function mediaLink(item, contestId, coverCount) {
    const link = nodes('a',null,'media-card');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const thumbnail = nodes('span',null,'media-thumbnail');
    const image = nodes('img');
    image.src = 'assets/contest-media/' + encodeURIComponent(contestId) + '.webp?v=' + window.CONTEST_DATA.meta.socialChecked;
    image.alt = '';
    image.width = 216;
    image.height = 140 * coverCount;
    image.style.top = (-100 * item.coverIndex) + '%';
    image.style.height = (100 * coverCount) + '%';
    image.loading = 'lazy';
    image.decoding = 'async';
    thumbnail.append(image);

    const body = nodes('span',null,'media-card-body');
    const title = nodes('strong',item.title,'media-card-title');
    const byline = nodes('span',null,'media-card-byline');
    byline.append(nodes('span',item.platform,'media-platform'),
      nodes('span',item.count.toLocaleString('zh-CN') + ' ' + item.metric,'media-count'));
    body.append(title,byline);
    link.append(thumbnail,body);
    return link;
  }

  function renderMedia(container, contest) {
    const items = (contest.socialHighlights || []).slice(0,15);
    if (!items.length) {
      container.replaceChildren();
      container.closest('.contest-coverage').hidden = true;
      return;
    }
    const list = nodes('div',null,'media-card-list');
    const card = item => mediaLink(item,contest.id,items.length);
    list.append(...items.slice(0,3).map(card));
    container.replaceChildren(list);
    if (items.length <= 3) return;
    const more = nodes('div',null,'media-card-list');
    more.id = 'more-media-' + contest.id;
    more.hidden = true;
    more.append(...items.slice(3).map(card));
    const label = '展开其余 ' + (items.length - 3) + ' 条';
    const toggle = nodes('button',label,'media-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls',more.id);
    toggle.setAttribute('aria-expanded','false');
    toggle.addEventListener('click',() => {
      more.hidden = !more.hidden;
      toggle.setAttribute('aria-expanded',String(!more.hidden));
      toggle.textContent = more.hidden ? label : '收起';
    });
    container.append(toggle,more);
  }

  function mountCourses(container, contest, catalogue, practice) {
    const courses = [...new Set(contest.courses)];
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
        links.append(nodes('summary',`同样用到「${name}」的赛事（${other.length}）`));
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
    container.replaceChildren(coursePanel);
  }

  window.JingtuContestInfo = {renderMedia,mountCourses};
})();
