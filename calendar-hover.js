(() => {
  'use strict';
  const selector = '#calendarGantt .g-bar';
  const tip = document.createElement('div');
  tip.id = 'calendarTimeTooltip';
  tip.className = 'calendar-time-tooltip';
  tip.role = 'tooltip';
  tip.hidden = true;
  const name = document.createElement('strong');
  const stage = document.createElement('span');
  const date = document.createElement('b');
  tip.append(name, stage, date);
  document.body.append(tip);
  let anchor = null;
  function hide() {
    anchor?.removeAttribute('aria-describedby');
    anchor = null;
    tip.hidden = true;
  }
  function place(x, y) {
    const gap = 12;
    tip.style.left = Math.max(gap, Math.min(x + gap, innerWidth - tip.offsetWidth - gap)) + 'px';
    const below = y + 18;
    tip.style.top = Math.max(gap, below + tip.offsetHeight <= innerHeight - gap
      ? below : y - tip.offsetHeight - gap) + 'px';
  }
  function show(bar, event) {
    if (anchor !== bar) hide();
    anchor = bar;
    name.textContent = bar.dataset.ganttName;
    stage.textContent = bar.dataset.ganttLabel;
    date.textContent = bar.dataset.ganttDate;
    bar.setAttribute('aria-describedby', tip.id);
    tip.hidden = false;
    const rect = bar.getBoundingClientRect();
    place(event?.clientX ?? rect.left + rect.width / 2, event?.clientY ?? rect.bottom);
  }
  document.addEventListener('pointerover', event => {
    const bar = event.target.closest(selector);
    if (bar) show(bar, event);
  });
  document.addEventListener('pointermove', event => {
    if (anchor && event.target.closest(selector) === anchor) place(event.clientX, event.clientY);
  });
  document.addEventListener('pointerout', event => {
    if (event.target.closest(selector) === anchor && !event.relatedTarget?.closest?.(selector)) hide();
  });
  document.addEventListener('focusin', event => {
    const bar = event.target.closest(selector);
    if (bar) show(bar); else hide();
  });
  document.addEventListener('focusout', event => {
    if (event.target === anchor) hide();
  });
  document.addEventListener('pointerdown', event => {
    const bar = event.target.closest(selector);
    if (!bar) hide(); else if (event.pointerType !== 'mouse') show(bar, event);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  document.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
  window.addEventListener('hashchange', hide);
})();

