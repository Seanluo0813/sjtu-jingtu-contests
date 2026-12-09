(() => {
  'use strict';

  function create(surface, reducedMotion) {
    let front = [], back = [], camera = null;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let hoverPower = 0, targetHover = 0;
    let tracking = 0, lastTime = 0, active = false;

    function reset() {
      cancelAnimationFrame(tracking);
      tracking = 0;
      hoverPower = 0;
      targetHover = 0;
      if (active) clearProjection();
      front = []; back = []; camera = null;
    }

    function clearProjection() {
      for (const item of [...front, ...back]) {
        item.el.style.removeProperty('translate');
        item.el.style.removeProperty('--lens-scale');
        item.el.style.removeProperty('--lens-focus');
        item.el.style.removeProperty('filter');
      }
      for (const property of ['--lens-glow', '--lens-x', '--lens-y', '--lens-radius']) {
        surface.style.removeProperty(property);
      }
      active = false;
    }

    function measure(words, background, hoverScale) {
      front = words.map(el => ({
        el,
        x: el.offsetLeft + el.offsetWidth / 2,
        y: el.offsetTop + el.offsetHeight / 2,
        w: el.offsetWidth * hoverScale,
        h: el.offsetHeight * hoverScale
      }));
      back = background.map(({word: el, x, y}) => ({
        el, x, y, w: el.offsetWidth, h: el.offsetHeight
      }));
    }

    // Strictly monotonic axis projection with soft C1 smoothstep falloff so
    // neighboring words breathe outward naturally without ever overlapping.
    function project(v, focus, size, radius, strength) {
      const delta = v - focus;
      const span = Math.min(radius, delta < 0 ? focus : size - focus);
      if (span <= 0 || Math.abs(delta) >= span) return v;
      const t = 1 - Math.abs(delta) / span;
      const smooth = t * t * (3 - 2 * t);
      return v + strength * delta * smooth * 0.52;
    }

    function draw() {
      if (!camera) return;
      const {width, height, scale, home, limit, ox, oy} = camera;
      const zoom = Math.max(0, scale / home.scale - 1);
      const zoomStrength = zoom < .0003
        ? 0
        : Math.min(.78, (zoom / Math.max(.04, Math.min(.52, limit / home.scale - 1))) * .78);
      const hoverStrength = reducedMotion.matches ? 0 : hoverPower * .54;
      const strength = Math.max(zoomStrength, hoverStrength);

      if (strength < .0015) {
        if (active) clearProjection();
        return;
      }

      const radius = Math.min(285, Math.max(150, Math.min(width, height) * .46));
      const fx = Math.min(width, Math.max(0, x));
      const fy = Math.min(height, Math.max(0, y));

      function place(item, cx, cy, factor, depth = false) {
        const hw = Math.max(.01, item.w * factor / 2);
        const hh = Math.max(.01, item.h * factor / 2);
        const l = project(cx - hw, fx, width, radius, strength);
        const r = project(cx + hw, fx, width, radius, strength);
        const t = project(cy - hh, fy, height, radius, strength);
        const b = project(cy + hh, fy, height, radius, strength);
        const dist2 = (cx - fx) ** 2 + (cy - fy) ** 2;
        const radial = Math.max(0, 1 - dist2 / (radius * radius));
        const bell = radial * radial * (3 - 2 * radial);
        const targetMag = 1 + strength * 0.86 * bell;
        const boxMag = Math.min((r - l) / (2 * hw), (b - t) / (2 * hh));
        const magnification = Math.max(0.95, Math.min(boxMag, targetMag));
        const centerX = (l + r) / 2;
        const centerY = (t + b) / 2;
        item.el.style.translate = ((centerX - cx) / factor).toFixed(3) + 'px ' + ((centerY - cy) / factor).toFixed(3) + 'px';
        item.el.style.setProperty('--lens-scale', magnification.toFixed(5));
        if (!depth) {
          item.el.style.setProperty('--lens-focus', Math.min(1, bell * hoverPower).toFixed(3));
        }
        if (depth) {
          const edge = Math.min(1, Math.hypot(2 * centerX / width - 1, 2 * centerY / height - 1));
          item.el.style.filter = 'blur(' + ((.7 + 2.2 * edge * edge) / (factor * magnification)).toFixed(2) + 'px)';
        }
      }

      for (const item of front) place(item, ox + item.x * scale, oy + item.y * scale, scale);
      const factor = scale / home.scale;
      for (const item of back) {
        place(item, ox + (item.x * width - home.x) * factor, oy + (item.y * height - home.y) * factor, factor, true);
      }

      surface.style.setProperty('--lens-x', fx.toFixed(2) + 'px');
      surface.style.setProperty('--lens-y', fy.toFixed(2) + 'px');
      surface.style.setProperty('--lens-radius', radius.toFixed(2) + 'px');
      surface.style.setProperty('--lens-glow', Math.min(.75, strength * .95).toFixed(3));
      active = true;
    }

    function follow(time) {
      const dt = Math.min(64, Math.max(1, time - lastTime));
      lastTime = time;
      const posStep = 1 - Math.exp(-dt / 68);
      const powStep = 1 - Math.exp(-dt / (targetHover ? 85 : 135));
      x += (targetX - x) * posStep;
      y += (targetY - y) * posStep;
      hoverPower += (targetHover - hoverPower) * powStep;

      const posDone = Math.hypot(targetX - x, targetY - y) < .2;
      const powDone = Math.abs(targetHover - hoverPower) < .004;

      if (reducedMotion.matches || (posDone && powDone)) {
        x = targetX;
        y = targetY;
        hoverPower = targetHover;
        tracking = 0;
      } else {
        tracking = requestAnimationFrame(follow);
      }
      draw();
    }

    function startTrack() {
      if (!tracking) {
        lastTime = performance.now();
        tracking = requestAnimationFrame(follow);
      }
    }

    function aim(px, py, immediate = false) {
      targetX = px;
      targetY = py;
      if (immediate) {
        cancelAnimationFrame(tracking);
        tracking = 0;
        x = px;
        y = py;
        draw();
        return;
      }
      targetHover = 1;
      if (!active && hoverPower < .01) {
        x = px;
        y = py;
      }
      if (reducedMotion.matches) {
        cancelAnimationFrame(tracking);
        tracking = 0;
        x = px;
        y = py;
        hoverPower = 0;
        draw();
      } else {
        startTrack();
      }
    }

    function leave() {
      targetHover = 0;
      if (reducedMotion.matches) {
        cancelAnimationFrame(tracking);
        tracking = 0;
        hoverPower = 0;
        draw();
      } else if (active || hoverPower > .004) {
        startTrack();
      }
    }

    function paint(next) { camera = next; draw(); }
    return {measure, paint, aim, leave, reset};
  }

  window.JingtuCourseLens = {create};
})();

