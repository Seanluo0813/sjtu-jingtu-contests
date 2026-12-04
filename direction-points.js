(() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const YAW = .41, SWING = .25, PITCH = .30;
  const sinPitch = Math.sin(PITCH), cosPitch = Math.cos(PITCH);
  const particleCount = 7400, stride = 7;
  const subtract = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const unit = a => a.map(v => v / Math.hypot(...a));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function camera([x,y,z], yaw = YAW) {
    const side = x*Math.sin(yaw) + z*Math.cos(yaw);
    return [x*Math.cos(yaw)-z*Math.sin(yaw), y*cosPitch-side*sinPitch, side*cosPitch+y*sinPitch];
  }

  // Exposed edges carry the shape. Sparse, lighter face samples give it volume.
  function sampleModel(build) {
    const points = [], triangles = [];
    let ink, seed = 991;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function material(hex) {
      const [r,g,b] = hex.match(/[a-f\d]{2}/gi).map(v => parseInt(v,16));
      const light = (.28*r+.56*g+.16*b)/255;
      if (g > r*1.23) ink = [42+light*28,85+light*20,83+light*22];
      else if (r > b*1.36 && g > b*1.22 && g > r*.72) ink = [124+light*30,83+light*23,48+light*25];
      else if (r > g*1.34) ink = [155+light*36,33+light*23,44+light*16];
      else ink = [84+light*53,46+light*39,54+light*36];
    }
    function point(p, weight) { points.push({p, ink, weight}); }
    function edge(a,b,w=1) {
      const n = Math.max(1, Math.ceil(Math.hypot(...subtract(a,b))/.014));
      for (let i=0;i<n;i++) point(mix(a,b,(i+.22*random())/n), w*(.78+.22*random()));
    }
    function face(a,b,c) {
      triangles.push([a,b,c]);
      const ab=subtract(b,a), ac=subtract(c,a);
      const n = Math.round(Math.hypot(...cross(ab,ac))*82);
      for (let i=0;i<n;i++) {
        let u=random(), v=random();
        if (u+v>1) { u=1-u; v=1-v; }
        point(a.map((x,j)=>x+u*ab[j]+v*ac[j]), .24+.18*random());
      }
    }
    function quad(a,b,c,d) { face(a,b,c); face(a,c,d); }
    function box(center,size,color,[rx,ry,rz]=[0,0,0]) {
      material(color);
      const v = [];
      for (let i=0;i<8;i++) {
        let x=((i&1) ? .5 : -.5)*size[0], y=((i&2) ? .5 : -.5)*size[1], z=((i&4) ? .5 : -.5)*size[2];
        [y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];
        [x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];
        [x,y]=[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz)];
        v.push([center[0]+x,center[1]+y,center[2]+z]);
      }
      for (let i=0;i<8;i++) for (const bit of [1,2,4]) if (!(i&bit)) edge(v[i],v[i|bit]);
      for (const f of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]]) quad(...f.map(i=>v[i]));
    }
    function cylinder(a,b,r,color,segments=16) {
      material(color);
      const axis=unit(subtract(b,a));
      const t=unit(cross(axis,Math.abs(axis[1])<.8 ? [0,1,0] : [1,0,0])), s=cross(axis,t);
      const ring=(p,i)=>p.map((v,j)=>v+r*(t[j]*Math.cos(i*TAU/segments)+s[j]*Math.sin(i*TAU/segments)));
      for (let i=0;i<segments;i++) {
        const p=ring(a,i), q=ring(a,i+1), u=ring(b,i), v=ring(b,i+1);
        edge(p,q); edge(u,v); quad(p,q,v,u); face(a,p,q); face(b,v,u);
        if (r>.025 && i%Math.max(1, Math.round(segments/6))===0) edge(p,u,.57);
      }
      if (r<=.025) edge(a,b);
    }
    function sphere(c,r,color,segments=12) {
      material(color);
      const rows=Math.max(4,Math.ceil(segments/2));
      const vertex=(row,i)=>{
        const lat=Math.PI*row/rows, lon=TAU*i/segments;
        return [c[0]+r[0]*Math.sin(lat)*Math.cos(lon),c[1]+r[1]*Math.cos(lat),c[2]+r[2]*Math.sin(lat)*Math.sin(lon)];
      };
      for (let j=0;j<rows;j++) for (let i=0;i<segments;i++) {
        const p=vertex(j,i), q=vertex(j,i+1), u=vertex(j+1,i), v=vertex(j+1,i+1);
        quad(p,q,v,u);
        if (j>0 && j%2===0) edge(p,q,.85);
        if (i%3===0) edge(p,u,.75);
      }
    }
    build({box,cylinder,sphere});

    // Three depth maps remove samples buried inside the model, including the laptop lid
    // behind its display. Keep points visible from either end of the camera's sweep.
    const resolution=264, span=78, tolerance=.018;
    function visibleFrom(yaw) {
      const depth=new Float32Array(resolution*resolution).fill(-Infinity);
      const project=p=>{
        const [x,y,z]=camera(p,yaw);
        return [resolution*.5+x*span, resolution*.68-y*span, z];
      };
      for (const tri of triangles) {
        const [a,b,c]=tri.map(project), dx=b[0]-a[0], dy=b[1]-a[1], ex=c[0]-a[0], ey=c[1]-a[1];
        const det=dx*ey-dy*ex;
        if (Math.abs(det)<.0001) continue;
        const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))), x1=Math.min(resolution-1,Math.ceil(Math.max(a[0],b[0],c[0])));
        const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))), y1=Math.min(resolution-1,Math.ceil(Math.max(a[1],b[1],c[1])));
        for (let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
          const u=((x+.5-a[0])*ey-(y+.5-a[1])*ex)/det, v=(dx*(y+.5-a[1])-dy*(x+.5-a[0]))/det;
          if (u<0 || v<0 || u+v>1) continue;
          const k=y*resolution+x;
          depth[k]=Math.max(depth[k],a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
        }
      }
      return p=>{
        const [x,y,z]=project(p);
        return z+tolerance >= depth[Math.floor(y)*resolution+Math.floor(x)];
      };
    }
    const views=[YAW, YAW-SWING,YAW+SWING].map(visibleFrom);
    const visible=points.filter(({p})=>views.some(test=>test(p)));
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for (const {p} of visible) for (const angle of [YAW-SWING,YAW,YAW+SWING]) {
      const [x,y]=camera(p,angle);
      left=Math.min(left,x); right=Math.max(right,x); bottom=Math.min(bottom,y); top=Math.max(top,y);
    }
    const scale=Math.min(1.65/(right-left),1/(top-bottom));
    const midX=(left+right)/2, midY=(bottom+top)/2;
    const center=[midX*Math.cos(YAW)-midY*Math.sin(YAW)*sinPitch,midY*cosPitch,-midX*Math.sin(YAW)-midY*Math.cos(YAW)*sinPitch];
    // Pair nearby regions across two subjects. This makes the transition readable
    // even when switching back before the previous transition finishes.
    visible.sort((a,b)=>{
      const band=p=>Math.floor((p[1]-bottom)*scale*20);
      return band(a.p)-band(b.p) || a.p[0]-b.p[0];
    });
    const out=new Float32Array(particleCount*stride);
    for (let i=0;i<particleCount;i++) {
      const {p,ink,weight}=visible[Math.floor((i+.5)*visible.length/particleCount)], k=i*stride;
      for(let j=0;j<3;j++) { out[k+j]=(p[j]-center[j])*scale; out[k+3+j]=ink[j]; }
      out[k+6]=weight*Math.min(1,visible.length/particleCount);
    }
    return out;
  }

  const subjects = {
    '算法编程': ['算法笔记本', () => window.JingtuSystemModels?.algorithm],
    '数据智能': ['三维数据点阵', () => window.JingtuDataModels?.data],
    '硬件系统': ['嵌入式开发板', () => window.JingtuSystemModels?.hardware],
    '工程开发': ['工业机械臂', () => window.JingtuSystemModels?.engineering],
    '网络安全': ['带锁的网络设备', () => window.JingtuDataModels?.security]
  };
  function mount(stage, directions) {
    const canvas=stage.querySelector('canvas'), link=stage.querySelector('#directionModelLink');
    const shortcuts=[...stage.querySelectorAll('.direction-shortcut')];
    const context=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const cache=new Map();
    let index=-1, current, target, start, startTime=0, moving=false;
    let width=0,height=0,dpr=1,pixels,inView=true,frame=0,lastPaint=-1000;
    const position=new Float32Array(particleCount*stride);
    const swayOrigin=performance.now();

    function geometry(name) {
      if (!cache.has(name)) {
        const build=subjects[name][1]();
        if (!build) return null;
        cache.set(name,sampleModel(build));
      }
      return cache.get(name);
    }
    function interpolate(now) {
      const t=Math.min(1,Math.max(0,(now-startTime)/760));
      if (!moving || t>=1 || reduced.matches) { current=target; moving=false; return; }
      const ease=t*t*(3-2*t), arch=Math.sin(ease*Math.PI);
      for (let i=0;i<particleCount;i++) {
        const k=i*stride;
        for(let j=0;j<stride;j++) position[k+j]=start[k+j]+(target[k+j]-start[k+j])*ease;
        position[k]+=(i%7-3)*.009*arch;
        position[k+1]+=(.06+(i%17)*.006)*arch;
      }
      current=position;
    }
    function resize() {
      const bounds=canvas.getBoundingClientRect();
      dpr=Math.min(window.devicePixelRatio||1,2);
      width=Math.round(bounds.width*dpr); height=Math.round(bounds.height*dpr);
      if (!width || !height || !context) return;
      canvas.width=width; canvas.height=height;
      pixels=context.createImageData(width,height);
      if (current) paint(performance.now());
    }
    function paint(now) {
      if (!context || !pixels || !target) return;
      interpolate(now);
      const angle=YAW+(reduced.matches?0:Math.sin((now-swayOrigin)*.00063)*SWING);
      const sin=Math.sin(angle), cos=Math.cos(angle), scale=Math.min(height*.91,width/1.79);
      const rgba=pixels.data; rgba.fill(0);
      const radius=dpr*(.70+.15*Math.min(1,width/(dpr*360)));
      for(let k=0;k<current.length;k+=stride) {
        const x=current[k],y=current[k+1],z=current[k+2], side=x*sin+z*cos;
        const depth=y*sinPitch+side*cosPitch;
        const u=width*.5+(x*cos-z*sin)*scale, v=height*.51-(y*cosPitch-side*sinPitch)*scale;
        const weight=current[k+6], opacity=Math.min(.98,(.67+depth*.38)*weight);
        const r=radius*(.72+.28*weight), reach=r+.48;
        const x0=Math.max(0,Math.ceil(u-reach)), x1=Math.min(width-1,Math.floor(u+reach));
        const y0=Math.max(0,Math.ceil(v-reach)), y1=Math.min(height-1,Math.floor(v+reach));
        for(let py=y0;py<=y1;py++) for(let px=x0;px<=x1;px++) {
          const alpha=Math.max(0,Math.min(1,reach-Math.sqrt((px-u)**2+(py-v)**2)))*opacity;
          if (alpha<.015) continue;
          const j=(py*width+px)*4, previous=rgba[j+3]/255*(1-alpha), total=previous+alpha;
          for(let ch=0;ch<3;ch++) rgba[j+ch]=(current[k+3+ch]*alpha+rgba[j+ch]*previous)/total;
          rgba[j+3]=total*255;
        }
      }
      context.putImageData(pixels,0,0);
    }
    function tick(now) {
      frame=0;
      if (!inView || document.hidden || !context || !pixels || !target) return;
      if (now-lastPaint>32 || reduced.matches) { paint(now); lastPaint=now; }
      if (!reduced.matches) frame=requestAnimationFrame(tick);
    }
    function wake() { if (!frame) frame=requestAnimationFrame(tick); }
    function select(next) {
      next=(next+directions.length)%directions.length;
      if (next===index) return;
      index=next;
      const item=directions[index];
      stage.querySelector('#directionName').textContent=item.name;
      stage.querySelector('#directionSpec').textContent=subjects[item.name][0]+' · '+item.count+' 项赛事';
      link.dataset.orbitCategory=item.name;
      link.setAttribute('aria-label','查看'+item.name+'方向的 '+item.count+' 项赛事');
      link.setAttribute('aria-pressed',shortcuts[index].getAttribute('aria-pressed') || 'false');
      shortcuts.forEach((button,i)=>button.dataset.previewActive=String(i===index));
      if (!context) return;
      const nextModel=geometry(item.name);
      if (!nextModel) {
        target=current=null; moving=false; context.clearRect(0,0,width,height); return;
      }
      if (moving) interpolate(performance.now());
      start=current ? current.slice() : null;
      target=nextModel;
      moving=!!start && !reduced.matches; startTime=performance.now();
      paint(startTime); wake();
    }
    stage.querySelectorAll('[data-model-step]').forEach(button=>{
      button.addEventListener('click',()=>select(index+Number(button.dataset.modelStep)));
    });
    shortcuts.forEach((button,i)=>{
      button.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') select(i); });
      button.addEventListener('focus',()=>select(i));
    });
    if (context) {
      new ResizeObserver(resize).observe(canvas);
      new IntersectionObserver(([entry])=>{inView=entry.isIntersecting; if(inView) wake();}).observe(stage);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden) wake();});
      reduced.addEventListener('change',()=>{paint(performance.now()); wake();});
      resize();
    }
    select(0);
  }
  window.JingtuDirectionPoints={mount};
})();
