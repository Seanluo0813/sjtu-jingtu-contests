(() => {
  'use strict';
  const catalog = document.getElementById('contestList');
  const list = catalog.querySelector('.catalog-rows');
  const viewport = list.parentElement;
  const dialog = document.getElementById('compareDialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const before = document.createElement('div');
  before.className = 'contest-list catalog-copy';
  before.setAttribute('aria-hidden','true');
  const after = before.cloneNode(false);
  list.before(before);
  list.after(after);
  let period = 0, signature = '', pinnedId = '', ring = [], pendingTop;
  let exchanging = false, motion = null;
  let visible = false, touching = false, heldPointer = null, wakeTimer = 0, frame = 0;

  function stop() {
    clearTimeout(wakeTimer);
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function mayPlay() {
    const focus = document.activeElement;
    return period && visible && !motion && !exchanging && !reduced.matches && heldPointer === null && !touching &&
      !(viewport.contains(focus) && focus.matches(':focus-visible')) && !document.hidden && !dialog.open;
  }
  function playAfter(delay = 180) {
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
    // Scroll positions may be rounded even when the matching card bands have fractional heights.
    const first = Math.round(period);
    const span = Math.round(2 * period) - first;
    const offset = viewport.scrollTop - first;
    if (offset < 0 || offset >= span) {
      viewport.scrollTop = first + ((offset % span) + span) % span;
    }
  }
  function measure(top) {
    // A hidden feature page reports zero height and scrollTop. Leave the loop
    // intact so the browser can restore its position when the catalog returns.
    if (!viewport.clientWidth) {
      if (top !== undefined) pendingTop = top;
      stop();
      return;
    }
    top = pendingTop ?? top;
    pendingTop = undefined;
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
    playAfter();
  }
  function refresh() {
    if (!exchanging) motion?.finish(false);
    const rows = new Map([...list.children].filter(row => row.dataset.select).map(row => [row.dataset.select,row]));
    const next = catalog.querySelector('.catalog-pinned [data-select]')?.dataset.select || '';
    const key = [...rows.keys(),next].sort().join('|');
    const retain = key === signature && (next === pinnedId || exchanging);
    let top;
    if (!retain) top = 0;
    else if (period && viewport.clientWidth) top = viewport.scrollTop - period;
    if (retain && next) {
      // Exchange positions in the current circuit. This also preserves that
      // circuit when saving or comparing a contest causes another render.
      ring = ring.map(id => id === next ? pinnedId : id);
      list.replaceChildren(...ring.map(id => rows.get(id)));
    } else {
      ring = [...rows.keys()];
    }
    pinnedId = next;
    signature = key;
    if (period) copyRows();
    measure(top);
  }
  function rowsFor(id) {
    const key = CSS.escape(id);
    return [...catalog.querySelectorAll('[data-select="'+key+'"],[data-catalog-mirror-id="'+key+'"]')];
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
  const cardId = node => node.dataset.select || node.dataset.catalogMirrorId || node.dataset.flightId;
  function relativeBox(node, frame) {
    const r = node.getBoundingClientRect();
    return {x:r.left-frame.left, y:r.top-frame.top, w:r.width, h:r.height};
  }
  function capture(frame) {
    const clip = relativeBox(viewport,frame);
    const entries = [];
    const padding = 160;
    for (const node of catalog.querySelectorAll('[data-select],[data-catalog-mirror-id],[data-flight-id]')) {
      if (node.hasAttribute('data-flight-target')) continue;
      const box = relativeBox(node,frame);
      const inList = viewport.contains(node);
      if (inList && (box.y + box.h < clip.y-padding || box.y > clip.y+clip.h+padding)) continue;
      const tint = node.querySelector('.catalog-travel-tint');
      const warmth = tint ? Number(getComputedStyle(tint).opacity) : Number(node.classList.contains('active'));
      entries.push({node,id:cardId(node),box,warmth,clip:inList ? clip : null});
    }
    return entries;
  }
  function nearest(entries,id,y) {
    return entries.filter(e => e.id === id).reduce((best,e) =>
      !best || Math.abs(e.box.y-y) < Math.abs(best.box.y-y) ? e : best,null);
  }
  function clipped(box,clip) {
    const top = clip ? Math.max(0, clip.y-box.y) : 0;
    const bottom = clip ? Math.max(0, box.y+box.h-clip.y-clip.h) : 0;
    return 'inset('+top+'px 0 '+bottom+'px 0 round 9px)';
  }
  function select(source, update) {
    const next = cardId(source), old = pinnedId;
    const frame = catalog.getBoundingClientRect();
    const previous = capture(frame);
    const sourceY = relativeBox(source,frame).y;
    const from = nearest(previous,next,sourceY), outgoing = nearest(previous,old,0);
    const continuing = new Set(motion?.travellers || []);
    motion?.finish(false);
    stop();
    exchanging = true;
    try { update(); } finally { exchanging = false; }
    if (!from || !outgoing || next === old || pinnedId !== next || !catalog.isConnected) {
      playAfter(); return Promise.resolve(true);
    }

    // The former pin fills the tapped slot, including when the visible slot was
    // in a seam copy. Scroll only the inner list, before this frame is painted.
    const base = list.querySelector('[data-select="'+CSS.escape(old)+'"]');
    const newFrame = catalog.getBoundingClientRect();
    if (base) {
      viewport.scrollTop += relativeBox(base,newFrame).y - from.box.y;
      wrap();
    }
    if (reduced.matches || document.hidden || !Element.prototype.animate || !base) {
      playAfter(); return Promise.resolve(true);
    }
    const afterLayout = capture(newFrame);
    const landing = nearest(afterLayout,old,from.box.y);
    const pin = afterLayout.find(e => e.id === next && !e.clip);
    if (!landing || !pin) { playAfter(); return Promise.resolve(true); }

    const stage = document.createElement('div');
    stage.className = 'catalog-exchange'; stage.setAttribute('aria-hidden','true'); stage.inert = true;
    catalog.append(stage);
    const animations = [], hidden = [], travellers = new Set([old,next,...continuing]);
    const timing = {duration:410,easing:'cubic-bezier(.36,0,.22,1)',fill:'both'};
    let resolve;
    const completed = new Promise(done => { resolve = done; });
    const listeners = new AbortController();
    const exchange = {travellers,finish(done) {
      if (motion !== exchange) return;
      motion = null; listeners.abort(); stage.remove();
      for (const animation of animations) animation.cancel();
      for (const node of hidden) node.removeAttribute('data-flight-target');
      playAfter(400); resolve(done);
    }};
    motion = exchange;
    for (const id of travellers) {
      const start = id === next ? from : id === old ? outgoing : previous.find(e => e.id === id && e.node.dataset.flightId);
      if (!start) continue;
      const end = id === next ? pin : id === old ? landing : nearest(afterLayout,id,start.box.y);
      if (!end) continue;
      for (const node of rowsFor(id)) { node.setAttribute('data-flight-target',''); hidden.push(node); }
      const face = document.createElement('div');
      face.className = 'contest-item catalog-traveller'; face.dataset.flightId = id;
      for (const child of end.node.children) face.append(child.cloneNode(true));
      const a = start.box, b = end.box;
      Object.assign(face.style,{left:a.x+'px',top:a.y+'px',width:a.w+'px',height:a.h+'px',zIndex:id === next ? '2' : '1'});
      stage.append(face);
      const tint = document.createElement('i');
      tint.className = 'contest-item active catalog-travel-tint';
      face.prepend(tint);
      animations.push(tint.animate([{opacity:start.warmth},{opacity:id === next ? 1 : 0}],timing));
      const title = face.querySelector('.item-title');
      if (title) animations.push(title.animate([
        {color:id===old ? 'var(--red)' : 'var(--ink)'}, {color:id===next ? 'var(--red)' : 'var(--ink)'}
      ],timing));
      animations.push(face.animate([
        {transform:'translate(0,0)',height:a.h+'px',width:a.w+'px',clipPath:clipped(a,start.clip)},
        {transform:'translate('+(b.x-a.x)+'px,'+(b.y-a.y)+'px)',height:b.h+'px',width:b.w+'px',clipPath:clipped(b,end.clip)}
      ],timing));
    }
    // Neighbours only move by the difference between the two card heights.
    for (const end of afterLayout) {
      if (!end.clip || travellers.has(end.id)) continue;
      const start = nearest(previous,end.id,end.box.y);
      if (!start) continue;
      const dy = start.box.y-end.box.y;
      if (Math.abs(dy) > .5 && Math.abs(dy) < end.box.h*2)
        animations.push(end.node.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],timing));
    }
    const stopMotion = () => exchange.finish(false);
    viewport.addEventListener('wheel',stopMotion,{passive:true,signal:listeners.signal});
    viewport.addEventListener('touchmove',stopMotion,{passive:true,signal:listeners.signal});
    window.addEventListener('resize',stopMotion,{signal:listeners.signal});
    reduced.addEventListener('change',stopMotion,{signal:listeners.signal});
    document.addEventListener('visibilitychange',stopMotion,{signal:listeners.signal});
    Promise.all(animations.map(a => a.finished)).then(() => exchange.finish(true),stopMotion);
    return completed;
  }
  viewport.addEventListener('scroll',wrap,{passive:true});
  viewport.addEventListener('click', event => {
    const mirror = event.target.closest('[data-catalog-mirror-id]');
    if (!mirror || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const id = mirror.dataset.catalogMirrorId;
    window.JingtuRouter.go('#contest/' + encodeURIComponent(id),mirror);
  });
  viewport.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return;
    heldPointer = e.pointerId;
    stop();
  });
  function releasePointer(e) {
    if (heldPointer !== e.pointerId) return;
    heldPointer = null;
    playAfter();
  }
  window.addEventListener('pointerup',releasePointer,true);
  window.addEventListener('pointercancel',releasePointer,true);
  viewport.addEventListener('touchstart', () => {touching = true; stop();},{passive:true});
  function releaseTouch(e) {
    touching = e.touches.length > 0;
    if (!touching) playAfter(1100);
  }
  viewport.addEventListener('touchend',releaseTouch,{passive:true});
  viewport.addEventListener('touchcancel',releaseTouch,{passive:true});
  viewport.addEventListener('wheel',() => {
    if (getComputedStyle(viewport).overflowY === 'auto') playAfter(1100);
  },{passive:true});
  viewport.addEventListener('focusin',() => playAfter());
  viewport.addEventListener('focusout',() => queueMicrotask(() => playAfter()));
  window.addEventListener('blur',() => {
    if (heldPointer === null && !touching) return;
    heldPointer = null; touching = false;
    playAfter();
  });
  reduced.addEventListener('change', () => playAfter());
  document.addEventListener('visibilitychange', () => playAfter());
  document.addEventListener('close',() => playAfter(),true);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playAfter();
  }).observe(viewport);
  const resize = new ResizeObserver(() => measure());
  resize.observe(list);
  resize.observe(viewport);
  window.JingtuContestList = {refresh,reveal,offset,select};
})();
