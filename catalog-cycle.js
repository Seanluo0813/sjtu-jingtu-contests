(() => {
  'use strict';
  function mount(catalog) {
  if (!catalog) return null;
  const list = catalog.querySelector('.catalog-rows');
  const viewport = list.parentElement;
  const dialog = document.getElementById('compareDialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const before = document.createElement('div');
  before.className = 'contest-list catalog-copy';
  before.setAttribute('aria-hidden', 'true');
  const after = before.cloneNode(false);
  list.before(before);
  list.after(after);

  let period = 0, signature = '', expandedId = '', collapsedManual = false, pendingCenter = false;
  let visible = false, touching = false, hovering = false, heldPointer = null;
  let wakeTimer = 0, syncFrame = 0, settleTimer = 0;
  let autoFocusHandler = null;

  // Arcade fan wheel (Version C · 拱廊扇面 — always auto-scroll by default)
  const bar = document.createElement('div');
  bar.className = 'catalog-wheel-bar';
  bar.innerHTML =
    '<div class="catalog-wheel-meta">' +
      '<span class="catalog-wheel-focus-tag"><i aria-hidden="true"></i>聚焦赛事</span>' +
      '<span class="catalog-wheel-count" aria-live="off"><b>01</b> / <span>01</span></span>' +
    '</div>';
  viewport.before(bar);

  const foot = document.createElement('div');
  foot.className = 'catalog-wheel-foot';
  foot.innerHTML = '<span>上下滚动自动展开 · <b class="wheel-foot-count">25</b> 项赛事</span>';
  viewport.after(foot);

  const countNow = bar.querySelector('.catalog-wheel-count b');
  const countAll = bar.querySelector('.catalog-wheel-count span');
  const footCount = foot.querySelector('.wheel-foot-count');

  let cards = [], fanFrame = 0, focusEl = null;
  let wheelRemain = 0, wheelFrame = 0, wheelLastTime = 0, wheelCarry = 0, wheelSettleTimer = 0;

  const cardId = node => node?.dataset?.select || node?.dataset?.catalogMirrorId || '';

  function stopSync() {
    if (syncFrame) { cancelAnimationFrame(syncFrame); syncFrame = 0; }
  }

  function stop() {
    clearTimeout(wakeTimer);
    wakeTimer = 0;
  }

  function mayPlay() {
    const focus = document.activeElement;
    return period && visible && !hovering && !wheelFrame && !syncFrame && !reduced.matches &&
      heldPointer === null && !touching &&
      !(viewport.contains(focus) && focus.matches(':focus-visible')) &&
      !document.hidden && !dialog.open;
  }

  function playAfter(delay = 3200) {
    stop();
    if (!mayPlay()) return;
    wakeTimer = setTimeout(() => {
      wakeTimer = 0;
      if (!mayPlay()) return;
      advanceNext();
    }, delay);
  }

  function copyRows() {
    const fragment = document.createDocumentFragment();
    for (const row of list.querySelectorAll('[data-select]')) {
      const mirror = document.createElement('div');
      mirror.className = row.className;
      mirror.classList.remove('is-wheel-focus');
      mirror.dataset.catalogMirrorId = row.dataset.select;
      if (row.dataset.index) mirror.dataset.index = row.dataset.index;
      if (row.style.getPropertyValue('--wf-media')) {
        mirror.style.setProperty('--wf-media', row.style.getPropertyValue('--wf-media'));
      }
      for (const child of row.children) mirror.append(child.cloneNode(true));
      fragment.append(mirror);
    }
    before.replaceChildren(fragment.cloneNode(true));
    after.replaceChildren(fragment);
  }

  function exactPeriod() {
    const a = before.firstElementChild, b = list.firstElementChild;
    if (a && b) {
      const d = b.getBoundingClientRect().top - a.getBoundingClientRect().top;
      if (d > 20) return d;
    }
    const h = list.getBoundingClientRect().height;
    return h > 20 ? h : period;
  }

  function wrap() {
    if (!period) return;
    period = exactPeriod();
    const span = Math.round(period);
    if (span <= 0) return;
    // Keep scrollTop cleanly inside the middle band [span * 0.5, span * 2.5)
    // so the infinite loop never hits either seam during upward or downward travel.
    const offset = viewport.scrollTop - span;
    if (offset < 0 || offset >= span) {
      viewport.scrollTop = span + ((offset % span) + span) % span;
    }
  }

  function collect() {
    const vRect = viewport.getBoundingClientRect();
    const sTop = viewport.scrollTop;
    cards = [...viewport.querySelectorAll('.contest-item')].map(el => {
      const r = el.getBoundingClientRect();
      return {
        el,
        top: r.top - vRect.top - viewport.clientTop + sTop,
        h: r.height
      };
    });
    scheduleFan();
  }

  function scheduleFan() {
    if (!fanFrame) fanFrame = requestAnimationFrame(fan);
  }

  function fan() {
    fanFrame = 0;
    const H = viewport.clientHeight, W = viewport.clientWidth;
    if (!H || !W) return;
    const scroll = viewport.scrollTop;
    const mid = scroll + H / 2;
    const k = Math.min(1, W / 340);
    let best = null, bestD = Infinity;

    for (const c of cards) {
      const center = c.top + c.h / 2;
      const d = center - mid;
      const absD = Math.abs(d);
      if (absD < bestD) { bestD = absD; best = c; }
      if (c.top + c.h < scroll - 140 || c.top > scroll + H + 140) continue;

      const isExpanded = c.el.classList.contains('is-expanded');
      if (isExpanded && absD < H * 0.34) {
        c.el.style.setProperty('--fold-angle', '0deg');
        c.el.style.translate = '0px 0px';
        c.el.style.rotate = '0deg';
        c.el.style.scale = '1';
        c.el.style.opacity = '1';
        continue;
      }

      const norm = Math.min(1, absD / (H * 0.56 + c.h * 0.4));
      const e = norm < 0.08 ? 0 : (norm - 0.08) / 0.92;
      const shiftX = 0;
      const rot = 0;
      c.el.style.setProperty('--fold-angle', (Math.sign(d) * (14 + e * 20)).toFixed(2) + 'deg');
      const scale = Math.max(0.78, 1 - 0.18 * Math.pow(e, 1.2));
      const opacity = Math.max(0.24, 1 - 0.64 * Math.pow(e, 1.45));

      c.el.style.translate = shiftX.toFixed(1) + 'px 0px';
      c.el.style.rotate = rot.toFixed(2) + 'deg';
      c.el.style.scale = scale.toFixed(4);
      c.el.style.opacity = opacity.toFixed(3);
    }

    const el = best?.el || null;
    if (el !== focusEl) {
      focusEl?.classList.remove('is-wheel-focus');
      el?.classList.add('is-wheel-focus');
      focusEl = el;
    }

    const total = list.querySelectorAll('[data-select]').length;
    const idx = el?.dataset?.index ? Number(el.dataset.index) : 1;
    countNow.textContent = String(Math.max(idx, 1)).padStart(2, '0');
    countAll.textContent = String(Math.max(total, 1)).padStart(2, '0');
    footCount.textContent = String(total);
  }

  function nearestNodeFor(id) {
    const key = CSS.escape(id);
    const nodes = [...viewport.querySelectorAll('[data-select="' + key + '"],[data-catalog-mirror-id="' + key + '"]')];
    if (!nodes.length) return null;
    const vRect = viewport.getBoundingClientRect();
    const mid = vRect.top + viewport.clientTop + viewport.clientHeight / 2;
    return nodes.reduce((best, n) => {
      const r = n.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      return !best || d < best.d ? {n, d} : best;
    }, null).n;
  }

  // Track the unfolding/folding CSS grid animation frame-by-frame while smoothly
  // gliding the target card to exact vertical center in one synchronized motion.
  // Re-resolves the nearest copy dynamically so wrapping across the loop seam is invisible.
  function runSyncTrack(targetId, center = true, duration = 600, onDone) {
    stopSync();
    const startTime = performance.now();
    let lastTime = startTime;
    function tick(now) {
      const dt = Math.min(40, now - lastTime);
      lastTime = now;
      if (center && targetId) {
        const node = nearestNodeFor(targetId);
        if (node) {
          const vRect = viewport.getBoundingClientRect();
          const r = node.getBoundingClientRect();
          const delta = (r.top + r.height / 2) - (vRect.top + viewport.clientTop + viewport.clientHeight / 2);
          const factor = reduced.matches ? 1 : 1 - Math.exp(-dt * 0.008);
          if (Math.abs(delta) > 0.35) {
            viewport.scrollTop += delta * factor;
          }
        }
      }
      wrap();
      collect();
      if (!reduced.matches && now - startTime < duration) {
        syncFrame = requestAnimationFrame(tick);
      } else {
        syncFrame = 0;
        if (center && targetId) {
          const node = nearestNodeFor(targetId);
          if (node) {
            const vRect = viewport.getBoundingClientRect();
            const r = node.getBoundingClientRect();
            const delta = (r.top + r.height / 2) - (vRect.top + viewport.clientTop + viewport.clientHeight / 2);
            if (Math.abs(delta) > 0.4) viewport.scrollTop += delta;
          }
        }
        wrap();
        collect();
        onDone?.();
      }
    }
    syncFrame = requestAnimationFrame(tick);
  }

  // Synchronously toggle .is-expanded in place (no DOM rebuild) and glide into center
  function expandId(id, { center = true, resume = true } = {}) {
    if (!id) return;
    if (id === expandedId && !collapsedManual) {
      if (center) {
        stop();
        runSyncTrack(id, true, 520, () => { if (resume) playAfter(3800); });
      }
      return;
    }

    expandedId = id;
    collapsedManual = false;
    autoFocusHandler?.(id, false);

    for (const n of viewport.querySelectorAll('.contest-item')) {
      n.classList.toggle('is-expanded', cardId(n) === id);
    }

    if (center) stop();
    runSyncTrack(id, center, 600, () => {
      if (resume) playAfter(3800);
    });
  }

  function centerSelected(smooth = false) {
    if (!viewport.clientHeight) { pendingCenter = true; return; }
    const active = list.querySelector('[data-select].is-expanded') ||
      list.querySelector('[data-select].active') ||
      list.querySelector('[data-select]');
    if (!active) return;
    if (smooth) {
      stop();
      runSyncTrack(cardId(active), true, 420, () => playAfter(3200));
    } else {
      stopSync();
      const vRect = viewport.getBoundingClientRect();
      const r = active.getBoundingClientRect();
      const delta = (r.top - vRect.top - viewport.clientTop + r.height / 2) - viewport.clientHeight / 2;
      viewport.scrollTop += delta;
      wrap();
      collect();
    }
  }

  // Auto-scroll: unfold the next card AND glide it into center simultaneously (seamless wrap 25 -> 01!)
  function advanceNext() {
    const rows = [...list.querySelectorAll('[data-select]')];
    if (rows.length <= 1) return;
    const curIdx = rows.findIndex(r => r.dataset.select === expandedId);
    const nextRow = rows[(curIdx + 1) % rows.length];
    if (!nextRow) return;
    expandId(nextRow.dataset.select, { center: true, resume: true });
  }

  function measure(shouldCenter = false) {
    if (!viewport.clientWidth) {
      if (shouldCenter) pendingCenter = true;
      stop();
      return;
    }
    const centerNow = pendingCenter || shouldCenter;
    pendingCenter = false;

    const rows = list.querySelectorAll('[data-select]');
    const height = list.getBoundingClientRect().height;
    const previous = period;
    period = rows.length > 2 && height > viewport.clientHeight + 20 ? height : 0;

    if (period && (!previous || !before.childElementCount)) copyRows();
    if (!period) { before.replaceChildren(); after.replaceChildren(); }

    bar.hidden = rows.length === 0;
    foot.hidden = rows.length <= 1;

    if (centerNow) {
      centerSelected(false);
    } else if (previous !== period) {
      viewport.scrollTop = period ? period : 0;
      collect();
    } else {
      collect();
    }
    playAfter(3000);
  }

  function refresh() {
    const rows = [...list.querySelectorAll('[data-select]')];
    const nextExpanded = list.querySelector('[data-select].is-expanded')?.dataset.select || '';
    const key = rows.map(r => r.dataset.select).join('|');
    const changedList = key !== signature;
    const changedExpanded = nextExpanded && nextExpanded !== expandedId;
    signature = key;
    if (nextExpanded) { expandedId = nextExpanded; collapsedManual = false; }
    if (period) copyRows();
    measure(changedList || changedExpanded);
  }

  function reveal(id) {
    expandId(id, { center: true, resume: true });
  }

  function offset(id) {
    const card = list.querySelector('[data-select="' + CSS.escape(id) + '"]');
    if (!card) return undefined;
    return card.getBoundingClientRect().top - viewport.getBoundingClientRect().top - viewport.clientTop;
  }

  function select(source, update) {
    stop();
    stopSync();
    cancelWheel();
    clearTimeout(settleTimer);
    update();
    if (catalog.isConnected) centerSelected(true);
    return Promise.resolve(true);
  }

  function cancelWheel() {
    if (wheelFrame) { cancelAnimationFrame(wheelFrame); wheelFrame = 0; }
    clearTimeout(wheelSettleTimer);
    wheelSettleTimer = 0;
    wheelRemain = 0;
    wheelCarry = 0;
  }

  function scheduleWheelSettle() {
    clearTimeout(wheelSettleTimer);
    wheelSettleTimer = setTimeout(() => {
      wheelSettleTimer = 0;
      if (wheelFrame || touching || heldPointer !== null) return;
      const settleId = cardId(focusEl);
      if (settleId) {
        expandId(settleId, { center: true, clickedEl: focusEl, resume: true });
      }
    }, 145);
  }

  function wheelStep(now) {
    const dt = Math.min(48, Math.max(4, now - wheelLastTime));
    wheelLastTime = now;
    const factor = 1 - Math.exp(-dt / 58);
    const rawMove = wheelRemain * factor;
    wheelRemain -= rawMove;
    wheelCarry += rawMove;
    const stepPx = Math.trunc(wheelCarry);
    if (stepPx !== 0) {
      viewport.scrollTop += stepPx;
      wheelCarry -= stepPx;
      wrap();
      collect();
    }

    if (Math.abs(wheelRemain) >= 0.45) {
      wheelFrame = requestAnimationFrame(wheelStep);
    } else {
      wheelFrame = 0;
      wheelRemain = 0;
      wheelCarry = 0;
      scheduleWheelSettle();
    }
  }

  viewport.addEventListener('scroll', () => {
    wrap();
    collect();
    if (!syncFrame && !wheelFrame) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        settleTimer = 0;
        if (touching || heldPointer !== null || wheelFrame || syncFrame) return;
        const settleId = cardId(focusEl);
        if (settleId && settleId !== expandedId) {
          expandId(settleId, { center: true, clickedEl: focusEl, resume: true });
        }
      }, 120);
    }
  }, {passive: true});

  viewport.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') { hovering = true; stop(); }
  });
  viewport.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') { hovering = false; playAfter(1200); }
  });
  viewport.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return;
    heldPointer = e.pointerId;
    stop();
    cancelWheel();
  });
  function releasePointer(e) {
    if (heldPointer !== e.pointerId) return;
    heldPointer = null;
    playAfter(1600);
  }
  window.addEventListener('pointerup', releasePointer, true);
  window.addEventListener('pointercancel', releasePointer, true);

  viewport.addEventListener('touchstart', () => {
    touching = true; stop(); stopSync(); cancelWheel(); clearTimeout(settleTimer);
  }, {passive: true});
  function releaseTouch(e) {
    touching = e.touches.length > 0;
    if (!touching) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        const settleId = cardId(focusEl);
        if (settleId) expandId(settleId, { center: true, clickedEl: focusEl, resume: true });
      }, 140);
    }
  }
  viewport.addEventListener('touchend', releaseTouch, {passive: true});
  viewport.addEventListener('touchcancel', releaseTouch, {passive: true});

  viewport.addEventListener('wheel', e => {
    if (!period || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    stopSync();
    clearTimeout(settleTimer);
    clearTimeout(wheelSettleTimer);
    wheelSettleTimer = 0;
    const unit = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? viewport.clientHeight * 0.85 : 1;
    const delta = e.deltaY * unit * 0.78;
    // Reverse direction immediately without fighting leftover opposite momentum
    if (wheelRemain !== 0 && Math.sign(delta) !== Math.sign(wheelRemain)) {
      wheelRemain = 0;
      wheelCarry = 0;
    }
    wheelRemain = Math.max(-420, Math.min(420, wheelRemain + delta));
    stop();
    if (reduced.matches) {
      viewport.scrollTop += wheelRemain;
      wheelRemain = 0;
      wrap();
      collect();
      scheduleWheelSettle();
      return;
    }
    if (!wheelFrame) {
      wheelLastTime = performance.now();
      wheelFrame = requestAnimationFrame(wheelStep);
    }
  }, {passive: false});

  viewport.addEventListener('focusin', () => stop());
  viewport.addEventListener('focusout', () => queueMicrotask(() => playAfter(1400)));
  window.addEventListener('blur', () => {
    if (heldPointer === null && !touching) return;
    heldPointer = null; touching = false;
    playAfter(1400);
  });
  reduced.addEventListener('change', () => { playAfter(800); });
  document.addEventListener('visibilitychange', () => playAfter(1000));
  document.addEventListener('close', () => playAfter(1000), true);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && pendingCenter) measure(true);
    else playAfter(2400);
  }).observe(viewport);

  const resize = new ResizeObserver(() => { if (!syncFrame) collect(); });
  resize.observe(viewport);

  const controller = {
    refresh, reveal, offset, select, centerSelected, expandId,
    setAutoFocus(fn) { autoFocusHandler = fn; }
  };
  return controller;
  }
  window.JingtuMountContestWheel = mount;
  window.JingtuContestList = mount(document.getElementById('contestList'));
})();

