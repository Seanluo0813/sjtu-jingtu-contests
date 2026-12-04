(() => {
  'use strict';

  const pictures = {
    '算法编程': 'algorithm',
    '数据智能': 'data',
    '硬件系统': 'hardware',
    '工程开发': 'engineering',
    '网络安全': 'security'
  };

  function mount(root, categories, contests) {
    const cards = [];
    const choices = [];
    const stage = root.querySelector('.direction-cards');
    const controls = root.querySelector('.direction-choices');
    const compact = matchMedia('(max-width: 999px), (hover: none)');
    let current = 0;

    function show(index) {
      current = index;
      cards.forEach((card, i) => {
        const active = i === current;
        card.classList.toggle('is-preview', active);
        card.inert = compact.matches && !active;
        choices[i].setAttribute('aria-pressed', String(active));
      });
    }

    for (const [index, name] of categories.entries()) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'direction-card';
      card.dataset.orbitCategory = name;
      const count = contests.filter(c => c.category === name).length;
      card.setAttribute('aria-label', name + '，查看 ' + count + ' 项赛事');
      const photo = new Image();
      photo.src = 'assets/directions/' + pictures[name] + '.webp';
      photo.alt = '';
      photo.decoding = 'async';
      if (index === 0) photo.fetchPriority = 'high';

      const caption = document.createElement('span');
      caption.className = 'direction-caption';
      const heading = document.createElement('strong');
      heading.textContent = name;
      const total = document.createElement('small');
      total.textContent = count + ' 项赛事';
      caption.append(heading, total);
      const arrow = document.createElement('span');
      arrow.className = 'direction-open';
      arrow.setAttribute('aria-hidden', 'true');
      card.append(photo, caption, arrow);

      const choice = document.createElement('button');
      choice.className = 'direction-choice';
      choice.type = 'button';
      choice.dataset.previewCategory = name;
      choice.textContent = name;
      choice.addEventListener('click', () => show(index));
      card.addEventListener('pointerenter', event => {
        if (!compact.matches && event.pointerType !== 'touch') show(index);
      });
      card.addEventListener('focus', () => show(index));
      cards.push(card);
      choices.push(choice);
      stage.append(card);
      controls.append(choice);
    }
    compact.addEventListener('change', () => show(current));
    show(current);

    let start;
    let suppressClickUntil = 0;
    stage.addEventListener('touchstart', event => {
      suppressClickUntil = 0;
      start = compact.matches && event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    stage.addEventListener('touchcancel', () => { start = null; });
    stage.addEventListener('touchend', event => {
      if (!start) return;
      const touch = [...event.changedTouches].find(t => t.identifier === start.identifier);
      if (!touch) return;
      const dx = touch.clientX - start.clientX, dy = touch.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      show((current + (dx < 0 ? 1 : -1) + cards.length) % cards.length);
      suppressClickUntil = performance.now() + 450;
    }, {passive:true});
    stage.addEventListener('click', event => {
      if (event.detail && performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    return category => {
      const index = categories.indexOf(category);
      if (index !== -1) show(index);
      else show(0);
    };
  }
  window.JingtuDirectionGallery = {mount};
})();
