(() => {
  'use strict';

  function mount(panel, contests, courseNames, practice) {
    panel.innerHTML = `
      <div class="relation-toolbar">
        <div class="relation-modes" role="group" aria-label="关联图查询方向">
          <button type="button" data-relation-mode="course">从课程看赛事</button>
          <button type="button" data-relation-mode="contest">从赛事看课程</button>
        </div>
        <div class="relation-picker"><label for="relationFocus">查看对象</label><select id="relationFocus"></select></div>
      </div>
      <div class="relation-diagram">
        <svg class="relation-edges" aria-hidden="true" focusable="false"></svg>
        <div class="relation-origin" tabindex="-1" aria-labelledby="relationOriginName">
          <span class="relation-kind"></span><h4 class="relation-name" id="relationOriginName"></h4>
          <p class="relation-count" role="status"></p><a class="relation-detail">查看赛事详情 →</a>
          <span class="relation-port" aria-hidden="true"></span>
        </div>
        <ul class="relation-neighbors"></ul>
      </div>
      <p class="relation-note" hidden><strong>课程练习</strong> <span></span></p>`;
    const find = selector => panel.querySelector(selector);
    const diagram = find('.relation-diagram'), edges = find('.relation-edges');
    const origin = find('.relation-origin'), list = find('.relation-neighbors');
    const select = find('#relationFocus'), note = find('.relation-note');
    const contestsByCourse = new Map(courseNames.map(name => [name, contests.filter(c => c.courses.includes(name))]));
    const contestsById = new Map(contests.map(c => [c.id,c]));
    const courses = [...courseNames].sort((a,b) => contestsByCourse.get(b).length-contestsByCourse.get(a).length || a.localeCompare(b,'zh-CN'));
    let mode = 'course';
    const focus = {course:courses[0],contest:contests[0]?.id};

    function drawEdges() {
      const bounds = edges.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const center = el => {
        const box = el.getBoundingClientRect();
        return {x:box.left+box.width/2-bounds.left,y:box.top+box.height/2-bounds.top};
      };
      const start = center(origin.querySelector('.relation-port'));
      const stacked = getComputedStyle(diagram).gridTemplateColumns.trim().split(/\s+/).length===1;
      const paths = Array.from(list.querySelectorAll('button'), button => {
        const end = center(button.querySelector('.relation-port'));
        const middle = (start.x+end.x)/2;
        const elbow = Math.min(8,Math.max(0,(end.x-start.x)/2),(end.y-start.y)/2);
        const d = stacked
          ? `M ${start.x} ${start.y} V ${end.y-elbow} Q ${start.x} ${end.y} ${start.x+elbow} ${end.y} H ${end.x}`
          : `M ${start.x} ${start.y} C ${middle} ${start.y} ${middle} ${end.y} ${end.x} ${end.y}`;
        const path = document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d',d);
        path.dataset.relationEdge = button.dataset.relationTarget;
        return path;
      });
      edges.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
      edges.replaceChildren(...paths);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        paths.forEach((path, idx) => {
          const len = path.getTotalLength();
          path.style.strokeDasharray = `${len}`;
          path.style.strokeDashoffset = `${len}`;
          path.animate(
            [{strokeDashoffset: len}, {strokeDashoffset: 0}],
            {duration: 420, delay: Math.min(idx * 24, 160), easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards'}
          ).onfinish = () => {
            path.style.strokeDasharray = '';
            path.style.strokeDashoffset = '';
          };
        });
      }
    }

    function setActiveEdge(target) {
      diagram.classList.toggle('has-hover', Boolean(target));
      for (const path of edges.querySelectorAll('path')) {
        path.classList.toggle('is-active', Boolean(target) && path.dataset.relationEdge === target);
      }
    }

    function render() {
      const fromCourse = mode === 'course';
      const key = focus[mode];
      const contest = contestsById.get(key);
      const name = fromCourse ? key : contest.name;
      const peers = fromCourse
        ? contestsByCourse.get(key).map(c => ({value:c.id,name:c.name,meta:c.category}))
        : [...new Set(contest.courses)].map(course => ({value:course,name:course}));
      for (const button of panel.querySelectorAll('[data-relation-mode]')) {
        button.setAttribute('aria-pressed',String(button.dataset.relationMode===mode));
      }
      if (select.dataset.mode!==mode) {
        const options = fromCourse ? courses.map(n=>new Option(n,n)) : contests.map(c=>new Option(c.name,c.id));
        select.replaceChildren(...options);
        select.dataset.mode = mode;
      }
      select.value = key;
      window.JingtuSelects?.refresh();
      find('.relation-kind').textContent = fromCourse ? '课程' : contest.category+' · 赛事';
      find('.relation-name').textContent = name;
      find('.relation-count').textContent = fromCourse ? `关联 ${peers.length} 项赛事` : `关联 ${peers.length} 门课程`;
      const detail = find('.relation-detail');
      detail.hidden = fromCourse;
      if (fromCourse) detail.removeAttribute('href'); else detail.href = '#contest/'+encodeURIComponent(key);
      list.setAttribute('aria-label',name+(fromCourse?'关联的赛事':'关联的课程'));
      list.replaceChildren(...peers.map(peer => {
        const li = document.createElement('li'), button = document.createElement('button');
        button.type='button';
        button.className='relation-node';
        button.dataset.relationTarget=peer.value;
        button.setAttribute('aria-label',peer.name+(fromCourse?'，查看关联课程':'，查看关联赛事'));
        button.innerHTML='<span class="relation-port" aria-hidden="true"></span><span class="relation-node-name"></span>';
        button.lastElementChild.textContent=peer.name;
        if (peer.meta) {
          const meta=document.createElement('small');
          meta.className='relation-node-meta'; meta.textContent=peer.meta; button.append(meta);
        }
        li.append(button);
        return li;
      }));
      note.hidden = !fromCourse || !practice[key];
      note.lastElementChild.textContent = fromCourse ? practice[key] || '' : '';
      drawEdges();
    }

    panel.addEventListener('click',event => {
      const modeButton = event.target.closest('[data-relation-mode]');
      if (modeButton && mode!==modeButton.dataset.relationMode) {
        mode=modeButton.dataset.relationMode;
        render();
      }
      const node=event.target.closest('[data-relation-target]');
      if (node) {
        mode=mode==='course'?'contest':'course';
        focus[mode]=node.dataset.relationTarget;
        render();
        origin.focus({preventScroll:true});
        const box=origin.getBoundingClientRect();
        if (box.top<document.querySelector('header').getBoundingClientRect().bottom || box.bottom>innerHeight) {
          origin.scrollIntoView({block:'center',behavior:'instant'});
        }
      }
    });
    list.addEventListener('pointerover', event => {
      const node = event.target.closest('[data-relation-target]');
      if (node) setActiveEdge(node.dataset.relationTarget);
    });
    list.addEventListener('pointerleave', () => setActiveEdge(''));
    list.addEventListener('focusin', event => {
      const node = event.target.closest('[data-relation-target]');
      if (node) setActiveEdge(node.dataset.relationTarget);
    });
    list.addEventListener('focusout', () => setActiveEdge(''));
    select.addEventListener('change',() => { focus[mode]=select.value; render(); });
    const observer = new ResizeObserver(drawEdges);
    for (const el of [diagram,origin,list]) observer.observe(el);
    render();
  }
  window.JingtuCourseRelations = {mount};
})();

