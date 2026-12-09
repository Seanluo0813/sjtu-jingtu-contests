(() => {
  'use strict';
  const active = new WeakMap();
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = '.course-word, .project-foreground button, .project-foreground .project-focus, .cloud-depth-backdrop span';
  const typeRules = ['font-family','font-size','font-weight','font-style','line-height','letter-spacing',
    'color','text-decoration','white-space','word-break','overflow-wrap','text-align','text-shadow'];
  const faceRules = [...typeRules,'display','align-items','justify-content','gap','flex-wrap','padding',
    'border','border-radius','background-color','background-image','filter'];
  const smallRules = [...typeRules,'align-self','vertical-align','margin','padding'];
  function copyStyle(style, element, rules) {
    for (const key of rules) element.style.setProperty(key, style.getPropertyValue(key));
  }
  function field(surface) {
    return surface.matches('#courseCloudViewport,.project-terms') ? surface :
      surface.querySelector('#courseCloudViewport,.project-terms') || surface;
  }
  function snapshot(frame, extra) {
    const box = frame.getBoundingClientRect();
    const mask = frame.querySelector('.cloud-depth-backdrop');
    const maskStyle = mask && getComputedStyle(mask);
    const candidates = new Set(frame.querySelectorAll(labels));
    if (extra && frame.contains(extra)) candidates.add(extra);
    const pieces = [];
    for (const element of candidates) {
      const rect = element.getBoundingClientRect();
      const background = Boolean(mask && mask.contains(element));
      if (!rect.width || !rect.height || rect.right <= box.left || rect.left >= box.right ||
          rect.bottom <= box.top || rect.top >= box.bottom) continue;
      const style = getComputedStyle(element);
      if (style.visibility !== 'visible' || +style.opacity === 0 ||
          (background && (maskStyle.visibility !== 'visible' || +maskStyle.opacity === 0))) continue;
      const piece = document.createElement('span');
      piece.className = 'cloud-motion-piece';
      const x = rect.left - box.left - frame.clientLeft, y = rect.top - box.top - frame.clientTop;
      Object.assign(piece.style,{left:x+'px',top:y+'px',width:rect.width+'px',height:rect.height+'px'});
      const face = document.createElement('span');
      face.className = 'cloud-motion-face';
      copyStyle(style,face,faceRules);
      const unscaledW = element.offsetWidth || rect.width, unscaledH = element.offsetHeight || rect.height;
      face.style.width = unscaledW+'px'; face.style.height = unscaledH+'px';
      face.style.transform = 'scale('+ rect.width/unscaledW +','+ rect.height/unscaledH +')';
      // Copy text runs, including superscript contest counts. The copies have no
      // control attributes, duplicated IDs, event handlers or application selectors.
      for (const child of element.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) face.append(child.textContent);
        else if (child.nodeType === Node.ELEMENT_NODE) {
          const inline = document.createElement('span');
          inline.textContent = child.textContent;
          copyStyle(getComputedStyle(child),inline,smallRules);
          face.append(inline);
        }
      }
      piece.append(face);
      pieces.push({element,piece,background,x:x+rect.width/2,y:y+rect.height/2,
        w:rect.width,h:rect.height,font:parseFloat(style.fontSize)*rect.height/unscaledH,opacity:+style.opacity});
    }
    const depth = document.createElement('div');
    depth.className = 'cloud-motion-depth';
    if (maskStyle) {
      depth.style.opacity = maskStyle.opacity;
      depth.style.maskImage = maskStyle.maskImage;
    }
    return {pieces,depth};
  }
  function mount(stage, group, focus) {
    stage.append(group.depth);
    for (const item of group.pieces) {
      item.piece.style.zIndex = item === focus ? '3' : item.background ? '0' : '1';
      (item.background ? group.depth : stage).append(item.piece);
    }
  }
  // Move away from the entire path travelled by the retained label, so an
  // outgoing word near its destination does not travel backwards over it.
  function pathOffset(item, a, b) {
    const dx=b.x-a.x, dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((item.x-a.x)*dx+(item.y-a.y)*dy)/(dx*dx+dy*dy||1)));
    return {x:item.x-a.x-t*dx,y:item.y-a.y-t*dy};
  }
  function outward(item, offset, distance, frame) {
    let {x,y}=offset;
    if (Math.abs(x)+Math.abs(y)<1) {x=item.x<frame.clientWidth/2?-1:1; y=-.4;}
    const size=Math.hypot(x,y);
    x/=size; y/=size;
    if (!item.background) {
      const roomX=x<0 ? item.x-item.w/2 : frame.clientWidth-item.x-item.w/2;
      const roomY=y<0 ? item.y-item.h/2 : frame.clientHeight-item.y-item.h/2;
      distance=Math.max(0,Math.min(distance,roomX/(Math.abs(x)||1e-6),roomY/(Math.abs(y)||1e-6)));
    }
    return 'translate('+x*distance+'px,'+y*distance+'px)';
  }
  function cancel(surface) { active.get(surface)?.(); }

  function run(surface, triggerElement, update, getArrival, options={}) {
    cancel(surface);
    if (!surface?.isConnected || motionPreference.matches || !Element.prototype.animate ||
        document.hidden || !field(surface).getBoundingClientRect().width) return update();
    const before = snapshot(field(surface),triggerElement);
    if (!before.pieces.length) return update();
    const result = update();
    const frame=field(surface);
    if (!surface.isConnected || !frame.getBoundingClientRect().width) return result;
    const origin = before.pieces.find(item=>item.element===triggerElement || item.element.contains(triggerElement));
    const stage=document.createElement('div');
    stage.className='cloud-motion-stage'; stage.inert=true; stage.setAttribute('aria-hidden','true');
    frame.append(stage);
    mount(stage,before,origin);
    frame.setAttribute('data-cloud-motion-frame','');
    const listeners=new AbortController(), animations=[];
    let request=0, timer=0, arrival=null, finished=false;
    function finish() {
      if (finished) return;
      finished=true;
      listeners.abort();cancelAnimationFrame(request);clearTimeout(timer);
      frame.removeAttribute('data-cloud-motion-frame');
      arrival?.removeAttribute('data-cloud-motion-arrival');
      for(const animation of animations) animation.cancel();
      stage.remove();active.delete(surface);
    }
    active.set(surface,finish);
    const capture={capture:true,passive:true,signal:listeners.signal};
    for(const event of ['pointerdown','wheel','keydown']) document.addEventListener(event,finish,capture);
    window.addEventListener('resize',finish,capture);
    document.addEventListener('visibilitychange',finish,capture);
    motionPreference.addEventListener('change',finish,capture);
    function animate(item,keyframes,duration,delay=0) {
      animations.push(item.piece.animate(keyframes,{duration,delay,easing:'cubic-bezier(.25,.65,.32,1)',fill:'both'}));
    }
    // update may have scheduled its own rAF to measure and place the new words.
    request=requestAnimationFrame(()=>{
      try {
        if (!frame.isConnected || !stage.isConnected) { finish(); return; }
        arrival=getArrival?.() || null;
        frame.removeAttribute('data-cloud-motion-frame');
        const after=snapshot(frame,arrival);
        if (!after.pieces.length) {finish();return;}
        frame.setAttribute('data-cloud-motion-frame','');
        if (arrival && frame.contains(arrival)) arrival.setAttribute('data-cloud-motion-arrival','');
        const target=after.pieces.find(item=>item.element===arrival);
        const middle={x:frame.clientWidth/2,y:frame.clientHeight/2};
        const start=origin||middle,end=target||middle;
        const keep=Boolean(origin && target);
        const distance=Math.min(86,Math.max(36,frame.clientWidth*.11));
        const returning=Boolean(options.returning);
        function nearFocus(item, offset) {
          return keep && Math.abs(offset.x) < (item.w+Math.max(origin.w,target.w))/2 &&
            Math.abs(offset.y) < (item.h+Math.max(origin.h,target.h))/2;
        }
        mount(stage,after,target);
        for(const item of before.pieces) {
          if (keep && item===origin) {
            const travel='translate('+(end.x-start.x)+'px,'+(end.y-start.y)+'px) scale('+target.font/origin.font+')';
            animate(item,[{transform:'none',opacity:origin.opacity},
              {transform:travel,opacity:origin.opacity,offset:.81},{transform:travel,opacity:0}],440);
          } else {
            const offset=pathOffset(item,start,end);
            const duration=nearFocus(item,offset) ? 125 : (returning ? 205 : 250);
            animate(item,[{transform:'none',opacity:item.opacity},
              {transform:outward(item,offset,distance*(item.background ? 1.22 : 1),frame),opacity:0}],duration);
          }
        }
        for(const item of after.pieces) {
          if (keep && item===target) {
            animate(item,[{opacity:0},{opacity:target.opacity}],88,337);
          } else {
            const offset=pathOffset(item,start,end);
            const displacement=outward(item,offset,distance*(returning ? .62 : .32),frame);
            const delay=nearFocus(item,offset) ? 250 : 180;
            animate(item,[{transform:displacement,opacity:0},{transform:'none',opacity:item.opacity}],returning ? 290 : 250,delay);
          }
        }
        Promise.all(animations.map(animation=>animation.finished)).then(finish,finish);
        timer=setTimeout(finish,600);
      } catch (error) { finish(); throw error; }
    });
    return result;
  }
  window.JingtuCloudTransition={run,cancel};
})();

