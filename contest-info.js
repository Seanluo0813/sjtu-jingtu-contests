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
    const icon = new URL('/favicon.ico',item.url).href;
    const candidates = [...new Set([item.thumbnail,item.articleImage,item.imageSource,item.sourceIcon,icon].filter(Boolean))];
    let imageIndex = 0;
    image.src = candidates[imageIndex];
    image.addEventListener('error',() => {
      if (++imageIndex < candidates.length) image.src = candidates[imageIndex];
    });
    image.alt = '';
    image.width = 216;
    image.height = 140;
    image.style.top = '0';
    image.style.height = '100%';
    image.style.objectFit = 'cover';
    image.referrerPolicy = 'no-referrer';
    image.loading = 'lazy';
    image.decoding = 'async';
    thumbnail.append(image);

    const body = nodes('span',null,'media-card-body');
    const title = nodes('strong',item.title,'media-card-title');
    const byline = nodes('span',null,'media-card-byline');
    byline.append(nodes('span',item.platform || '资料','media-platform'));
    if (Number.isFinite(item.count)) byline.append(nodes('span',item.count.toLocaleString('zh-CN') + (item.metric ? ' ' + item.metric : ''),'media-count'));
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
    const disclosure = nodes('details',null,'media-disclosure');
    const expand = nodes('summary','展开其余 ' + (items.length - 3) + ' 条','media-toggle');
    const more = nodes('div',null,'media-card-list');
    more.append(...items.slice(3).map(card));
    const collapse = nodes('a','收起','media-toggle media-fold');
    collapse.href = '#' + container.id;
    let closedTop;
    expand.addEventListener('click',event => {
      event.preventDefault();
      closedTop = expand.getBoundingClientRect().top;
      disclosure.open = true;
      more.firstElementChild.focus({preventScroll:true});
      more.firstElementChild.scrollIntoView({block:'nearest',behavior:'instant'});
    });
    collapse.addEventListener('click',event => {
      event.preventDefault();
      disclosure.open = false;
      expand.focus({preventScroll:true});
      const headerBottom = document.querySelector('header').getBoundingClientRect().bottom;
      const rect = expand.getBoundingClientRect();
      const top = Math.max(headerBottom + 8,Math.min(closedTop ?? rect.top,innerHeight - rect.height - 8));
      window.scrollBy({top:rect.top-top,behavior:'instant'});
    });
    disclosure.append(expand,more,collapse);
    container.append(disclosure);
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
