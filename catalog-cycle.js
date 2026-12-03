(() => {
  'use strict';
  const list = document.getElementById('contestList');
  const viewport = list.parentElement;
  const toggle = document.getElementById('toggleCatalogMotion');
  const dialog = document.getElementById('compareDialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const before = document.createElement('div');
  before.className = 'contest-list catalog-copy';
  before.setAttribute('aria-hidden','true');
  const after = before.cloneNode(false);
  list.before(before);
  list.after(after);
  let period = 0, signature = '', paused = reduced.matches;
  let visible = false, hovered = false, touching = false, wakeTimer = 0, frame = 0;

  function stop() {
    clearTimeout(wakeTimer);
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function mayPlay() {
    return period && visible && !paused && !hovered && !touching &&
      !viewport.contains(document.activeElement) && !document.hidden && !dialog.open;
  }
  function playAfter(delay = 1600) {
    stop();
    if (!mayPlay()) return;
    wakeTimer = setTimeout(() => {
      let last = performance.now(), fraction = 0;
      function step(now) {
        if (!mayPlay()) { frame = 0; return; }
        const movement = Math.min(now-last,70) * .021 + fraction;
        const pixels = Math.floor(movement);
        fraction = movement - pixels;
        if (pixels) viewport.scrollTop += pixels;
        last = now;
        frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    },delay);
  }

  // Only the middle copy contains links. The bookends preserve card heights
  // at either seam and forward a tap to the corresponding real entry.
  function copyRows() {
    const fragment = document.createDocumentFragment();
    for (const row of list.querySelectorAll('[data-select]')) {
      const mirror = document.createElement('div');
      mirror.className = row.className;
      mirror.dataset.catalogMirrorId = row.dataset.select;
      for (const child of row.children) mirror.append(child.cloneNode(true));
      fragment.append(mirror);
    }
    before.replaceChildren(fragment.cloneNode(true));
    after.replaceChildren(fragment);
  }
  function wrap() {
    if (!period) return;
    const y = viewport.scrollTop;
    if (y < period - .5 || y >= 2 * period - .5) {
      const shift = Math.floor((y + .5) / period) - 1;
      viewport.scrollTop = y - shift * period;
    }
  }
  function showControl() {
    toggle.hidden = !period;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? '开始自动滚动' : '暂停自动滚动');
    toggle.textContent = paused ? '开始滚动' : '暂停滚动';
  }
  function measure(top) {
    const previous = period;
    // Use the measured band height so fractional row heights stay aligned at the seam.
    const height = list.getBoundingClientRect().height;
    period = list.querySelectorAll('[data-select]').length > 1 && height > viewport.clientHeight + 1 ? height : 0;
    if (period && (!previous || !before.childElementCount)) copyRows();
    if (!period) { before.replaceChildren(); after.replaceChildren(); }
    if (top !== undefined || previous !== period) {
      const offset = top ?? (previous ? viewport.scrollTop - previous : 0);
      viewport.scrollTop = period ? period + Math.max(0, Math.min(offset, period - 1)) : 0;
    }
    showControl();
    playAfter();
  }
  function refresh() {
    const key = [...list.querySelectorAll('[data-select]')].map(el => el.dataset.select).join('|');
    const top = signature === key && period ? viewport.scrollTop - period : 0;
    signature = key;
    if (period) copyRows();
    measure(top);
  }
  function rowsFor(id) {
    const key = CSS.escape(id);
    return [...viewport.querySelectorAll('[data-select="'+key+'"],[data-catalog-mirror-id="'+key+'"]')];
  }
  function offset(id) {
    const top = viewport.getBoundingClientRect().top + viewport.clientTop;
    const rects = rowsFor(id).map(el => el.getBoundingClientRect());
    rects.sort((a,b) => Math.abs(a.top + a.height/2 - top - viewport.clientHeight/2)
      - Math.abs(b.top + b.height/2 - top - viewport.clientHeight/2));
    return rects.length ? rects[0].top - top : undefined;
  }
  function reveal(id, pixelsFromTop) {
    const card = list.querySelector('[data-select="'+CSS.escape(id)+'"]');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const y = rect.top - viewport.getBoundingClientRect().top - viewport.clientTop;
    const dest = Number.isFinite(pixelsFromTop) ? pixelsFromTop :
      Math.max(0,Math.min(y, viewport.clientHeight - rect.height));
    viewport.scrollTop += y - dest;
    playAfter(4200);
  }
  viewport.addEventListener('scroll',wrap,{passive:true});
  viewport.addEventListener('click', event => {
    const mirror = event.target.closest('[data-catalog-mirror-id]');
    if (!mirror) return;
    const id = mirror.dataset.catalogMirrorId;
    list.querySelector('[data-select="'+CSS.escape(id)+'"]')?.click();
  });
  toggle.addEventListener('click', () => {
    paused = !paused;
    showControl();
    playAfter(0);
  });
  viewport.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'touch') { hovered = true; stop(); }
  });
  viewport.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch') { hovered = false; playAfter(); }
  });
  viewport.addEventListener('touchstart', () => {touching = true; stop();},{passive:true});
  function releaseTouch(e) {
    touching = e.touches.length > 0;
    if (!touching) playAfter(4200);
  }
  viewport.addEventListener('touchend',releaseTouch,{passive:true});
  viewport.addEventListener('touchcancel',releaseTouch,{passive:true});
  viewport.addEventListener('wheel',() => playAfter(4200),{passive:true});
  viewport.addEventListener('focusin',stop);
  viewport.addEventListener('focusout',() => queueMicrotask(() => playAfter(2500)));
  reduced.addEventListener('change', () => { paused = reduced.matches; showControl(); playAfter(); });
  document.addEventListener('visibilitychange', () => playAfter());
  document.addEventListener('close',() => playAfter(),true);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playAfter();
  }).observe(viewport);
  const resize = new ResizeObserver(() => measure());
  resize.observe(list);
  resize.observe(viewport);
  window.JingtuContestList = {refresh,reveal,offset};
})();
