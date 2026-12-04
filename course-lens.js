(() => {
  'use strict';

  function create(surface, reducedMotion) {
    let front = [], back = [], camera = null;
    let x = 0, y = 0, targetX = 0, targetY = 0, tracking = 0, lastTime = 0, active = false;

    function reset() {
      cancelAnimationFrame(tracking);
      tracking = 0;
      if (active) clearProjection();
      front = []; back = []; camera = null;
    }
    function clearProjection() {
      for (const item of [...front,...back]) {
        item.el.style.removeProperty('translate');
        item.el.style.removeProperty('--lens-scale');
      }
      for (const property of ['--lens-glow','--lens-x','--lens-y','--lens-radius']) {
        surface.style.removeProperty(property);
      }
      active = false;
    }
    function measure(words, background, hoverScale) {
      front = words.map(el => ({
        el, x:el.offsetLeft + el.offsetWidth/2, y:el.offsetTop + el.offsetHeight/2,
        w:el.offsetWidth * hoverScale, h:el.offsetHeight * hoverScale
      }));
      back = background.map(({word:el,x,y}) => ({el,x,y,w:el.offsetWidth,h:el.offsetHeight}));
    }
    // This projection is strictly increasing on each axis. Disjoint horizontal
    // or vertical intervals stay disjoint, including in the compressed rim.
    function project(v, focus, size, radius, strength) {
      const delta = v - focus;
      const span = Math.min(radius, delta < 0 ? focus : size - focus);
      if (span <= 0 || Math.abs(delta) >= span) return v;
      const t = 1 - Math.abs(delta) / span;
      return v + strength * delta * t*t*t;
    }
    function draw() {
      if (!camera) return;
      const {width,height,scale,home,limit,ox,oy} = camera;
      const zoom = scale/home.scale - 1;
      if (zoom < .0003) {
        if (active) clearProjection();
        return;
      }
      const strength = Math.min(1.15, zoom / Math.max(.035,Math.min(.48,limit/home.scale-1)));
      const radius = Math.min(290, Math.max(100,Math.min(width,height)*.47));
      const fx = Math.min(width,Math.max(0,x)), fy = Math.min(height,Math.max(0,y));
      function place(item, cx, cy, factor, depth = false) {
        const hw = Math.max(.01,item.w*factor/2), hh = Math.max(.01,item.h*factor/2);
        const l = project(cx-hw,fx,width,radius,strength), r = project(cx+hw,fx,width,radius,strength);
        const t = project(cy-hh,fy,height,radius,strength), b = project(cy+hh,fy,height,radius,strength);
        const radial = Math.max(0,1 - ((cx-fx)**2+(cy-fy)**2)/(radius*radius));
        const magnification = Math.min((r-l)/(2*hw),(b-t)/(2*hh),1+strength*radial*radial);
        const centerX=(l+r)/2,centerY=(t+b)/2;
        item.el.style.translate = ((centerX-cx)/factor).toFixed(3)+'px '+((centerY-cy)/factor).toFixed(3)+'px';
        item.el.style.setProperty('--lens-scale',magnification.toFixed(5));
        if (depth) {
          const edge=Math.min(1, Math.hypot(2*centerX/width-1, 2*centerY/height-1));
          item.el.style.filter='blur('+((.7+2.4*edge*edge)/(factor*magnification)).toFixed(2)+'px)';
        }
      }
      for (const item of front) place(item,ox+item.x*scale,oy+item.y*scale,scale);
      const factor = scale/home.scale;
      for (const item of back) {
        place(item,ox+(item.x*width-home.x)*factor,oy+(item.y*height-home.y)*factor,factor,true);
      }
      surface.style.setProperty('--lens-x',fx.toFixed(2)+'px');
      surface.style.setProperty('--lens-y',fy.toFixed(2)+'px');
      surface.style.setProperty('--lens-radius',radius.toFixed(2)+'px');
      surface.style.setProperty('--lens-glow',Math.min(1,strength).toFixed(3));
      active = true;
    }
    function follow(time) {
      const fraction = 1-Math.exp(-Math.min(65,time-lastTime)/42);
      lastTime = time;
      x += (targetX-x)*fraction; y += (targetY-y)*fraction;
      if (Math.hypot(targetX-x,targetY-y)<.25 || reducedMotion.matches || !active) {
        x=targetX; y=targetY; tracking=0;
      } else tracking=requestAnimationFrame(follow);
      draw();
    }
    function aim(px, py, immediate = false) {
      targetX=px;targetY=py;
      if (immediate || reducedMotion.matches || !active) {
        cancelAnimationFrame(tracking);tracking=0;x=px;y=py;
        if (active) draw();
      } else if (!tracking) {
        lastTime=performance.now();tracking=requestAnimationFrame(follow);
      }
    }
    function paint(next) {camera=next;draw();}
    return {measure,paint,aim,reset};
  }
  window.JingtuCourseLens = {create};
})();
