(() => {
  'use strict';

  function algorithm(m) {
    const bezel = '#2e3339', display = '#202c34', caseMetal = '#acafb2';
    m.box([0, .086, .12], [1.88, .102, 1.14], '#464b52');
    m.box([0, .145, .12], [1.90, .074, 1.16], caseMetal);
    m.box([0, .186, -.025], [1.66, .024, .54], '#676d74');
    m.cylinder([-.71, .21, -.412], [.71, .21, -.412], .054, '#64696f', 16);

    const keyWidths = [
      [.13, .13, .13, .13, .13, .13, .13, .13, .20],
      [.19, .13, .13, .13, .13, .13, .13, .13, .14],
      [.21, .13, .13, .13, .13, .13, .13, .21],
      [.14, .14, .14, .54, .14, .14, .14]
    ];
    keyWidths.forEach((row, r) => {
      const gap = .024;
      let x = -(row.reduce((sum, width) => sum + width, 0) + (row.length - 1) * gap) / 2;
      row.forEach((width, i) => {
        m.box([x + width / 2, .208, -.218 + r * .121], [width, .025, .091], r === 1 && i === 8 ? '#ad4a4c' : '#373e46');
        x += width + gap;
      });
    });
    m.box([0, .185, .420], [.60, .012, .283], '#898f94');
    m.box([0, .192, .420], [.575, .009, .258], '#b4b8ba');
    m.box([.95, .117, .28], [.008, .026, .112], '#40454b');

    // All screen details lie in the same local frame as the tilted lid.
    const angle = -.22;
    function onLid(x, y, z) {
      return [x, .2 + y * Math.cos(angle) - z * Math.sin(angle), -.417 + y * Math.sin(angle) + z * Math.cos(angle)];
    }
    function panel(x, y, z, width, height, depth, color) {
      m.box(onLid(x, y, z), [width, height, depth], color, [angle, 0, 0]);
    }
    panel(0, .566, 0, 1.89, 1.12, .070, caseMetal);
    panel(0, .566, .039, 1.855, 1.087, .025, bezel);
    panel(0, .572, .054, 1.74, .906, .012, display);
    panel(0, .957, .063, 1.73, .110, .010, '#39434b');
    ['#dd8178', '#cfa26e', '#9db5ad'].forEach((c, i) =>
      m.sphere(onLid(-.779 + i * .068, .958, .071), [.018, .018, .012], c, 8));
    panel(-.353, .523, .063, .010, .663, .008, '#63717a');
    [.297, .188, .240, .124, .214, .150].forEach((width, i) =>
      panel(-.774 + width / 2 + (i % 3 ? .055 : 0), .802 - i * .098, .065, width, .023, .011,
        ['#e4aca0', '#aabbb7', '#ccc3ae'][i % 3]));

    const nodes = [[-.18,.53],[.06,.73],[.07,.31],[.39,.75],[.40,.40],[.68,.57]];
    [[0,1],[0,2],[1,3],[1,4],[2,4],[3,5],[4,5]].forEach(([a,b]) =>
      m.cylinder(onLid(...nodes[a], .074), onLid(...nodes[b], .074), .012, '#a3b5b6', 8));
    nodes.forEach(([x,y], i) => {
      const color = [0,3,5].includes(i) ? '#ed806e' : '#dce5de';
      m.cylinder(onLid(x,y,.068), onLid(x,y,.090), .044, color, 12);
    });
    m.sphere(onLid(0, 1.076, .055), [.016,.016,.010], '#7e8f95', 8);
  }

  function hardware(m) {
    // The populated board stands on a small open easel, sloping toward the viewer.
    const tilt = .86, cs = Math.cos(tilt), sn = Math.sin(tilt);
    function board(x,y,z) { return [x,.764+y*cs-z*sn,y*sn+z*cs]; }
    function part(x,y,z,w,h,d,c) { m.box(board(x,y,z), [w,h,d], c, [tilt,0,0]); }
    function post(x,z,low,high,r,c) { m.cylinder(board(x,low,z),board(x,high,z),r,c,14); }
    const solder = '#c8c9bb', gold = '#cfae70', plastic = '#393e43';
    [-.56,.56].forEach(x => {
      m.cylinder([x,.035,-.49],board(x,-.052,-.60),.033,'#545651',12);
      m.cylinder([x,.035,-.49],board(x,-.055,.88),.025,'#555853',12);
    });
    part(0,0,0,1.53,.068,1.85,'#286753');
    part(0,.034,0,1.50,.016,1.82,'#397d65');
    for (const x of [-.653,.653]) for (const z of [-.817,.817]) {
      post(x,z,.040,.049,.060,gold);
      post(x,z,.049,.053,.030,'#344c45');
    }

    // A bent trace runs from each signal via towards its peripheral connector.
    for (const side of [-1,1]) for (let i=0;i<4;i++) {
      const path = [[side*(.19+i*.034), .048, .04],[side*(.19+i*.034), .048, .35+i*.024],
        [side*(.36+i*.040), .048, .48+i*.034],[side*(.36+i*.040), .048, .64+i*.020]];
      for (let j=1;j<path.length;j++) m.cylinder(board(...path[j-1]),board(...path[j]),.009,'#97aa77',6);
      post(path[3][0],path[3][2],.046,.054,.021,gold);
    }
    part(-.035,.114,-.009,.565,.116,.580,'#30383b');
    part(-.035,.178,-.009,.514,.016,.526,'#43494a');
    post(-.229,-.205,.186,.194,.029,'#acada0');
    for (let n=0;n<7;n++) {
      const off=-.19+n*.064;
      for (const side of [-1,1]) {
        part(-.035+side*.319,.072,off,.099,.047,.032,solder);
        part(off-.035,.071,-.009+side*.328,.032,.045,.106,solder);
      }
    }

    // Pair of socket headers, each with open pin wells.
    for (const x of [-.602,.602]) {
      part(x,.11,-.103,.120,.136,1.05,plastic);
      for(let n=0;n<9;n++) {
        const z=-.55+n*.112;
        part(x,.182,z,.059,.009,.059,'#202928');
        part(x,.190,z,.023,.010,.023,gold);
      }
    }
    // USB shell and recessed tongue at the lower edge.
    part(-.20,.137,.779,.442,.184,.275,'#bfc8c6');
    part(-.20,.141,.920,.346,.111,.013,'#282f33');
    part(-.20,.127,.930,.263,.026,.012,'#a6adb1');
    part(.27,.096,.694,.16,.065,.18,'#6c7070');
    part(.27,.139,.694,.095,.029,.107,'#bd514a');
    // Quartz can, boot switch, passives and power indicators.
    part(-.242,.083,-.576,.326,.067,.133,solder);
    part(-.242,.123,-.576,.273,.025,.108,'#aeb9bc');
    part(.205,.092,-.623,.187,.073,.195,'#a3aaa5');
    post(.205,-.623,.125,.179,.060,plastic);
    part(.444,.072,-.69,.100,.052,.063,'#d25d4f');
    part(.444,.072,-.58,.100,.052,.063,'#c5c381');
    for(const [x,z] of [[-.42,.29],[-.43,.42],[.39,-.33],[.39,-.45],[-.11,-.41],[.13,.39]]) {
      part(x,.067,z,.116,.045,.053,'#b39974');
      for(const side of [-1,1])part(x+side*.046,.068,z,.024,.048,.058,solder);
    }
  }

  function engineering(m) {
    const orange = '#cb553b', bright = '#df6b46', dark = '#343b40', alloy = '#b9bbb5';
    const baseX=-.30;
    function disk(yl,yh,r,color) { m.cylinder([baseX,yl,0],[baseX,yh,0],r,color,30); }
    disk(.015,.091,.47,'#47494a');
    disk(.092,.185,.45,'#c0c0b6');
    disk(.186,.29,.365,'#a43e31');
    disk(.29,.40,.285,orange);
    for(let i=0;i<6;i++) {
      const t=i*Math.PI/3;
      m.cylinder([baseX+.40*Math.cos(t),.182,.40*Math.sin(t)],
        [baseX+.40*Math.cos(t),.202,.40*Math.sin(t)],.026,dark,6);
    }
    function bar(a,b,w,d,z,color) {
      const dx=b[0]-a[0],dy=b[1]-a[1];
      m.box([(a[0]+b[0])/2,(a[1]+b[1])/2,z],[w,Math.hypot(dx,dy),d],color,[0,0,-Math.atan2(dx,dy)]);
    }
    function bearing(p,r,depth) {
      const [x,y]=p;
      m.cylinder([x,y,-depth/2],[x,y,depth/2],r,orange,24);
      for (const side of [-1,1]) {
        const z=side*depth/2;
        m.cylinder([x,y,z],[x,y,z+side*.027],r*.79,dark,20);
        m.cylinder([x,y,z+side*.027],[x,y,z+side*.040],r*.48,alloy,16);
        m.cylinder([x,y,z+side*.040],[x,y,z+side*.054],r*.20,'#555c5d',6);
      }
    }
    const shoulder=[-.30,.54], elbow=[-.67,1.43], wrist=[.40,1.37], tip=[.69,1.10];
    m.box([baseX,.40,0],[.36,.23,.34],dark);
    for (const z of [-.126,.126]) {
      bar(shoulder,elbow,.172,.10,z,orange);
      bar([-.34,.65],[-.62,1.32],.062,.016,z+Math.sign(z)*.055,bright);
    }
    // Exposed link between the shoulder yoke and the elbow counterweight.
    m.cylinder([-.17,.61,0],[-.42,1.16,0],.054,'#62696a',12);
    m.cylinder([-.42,1.16,0],[-.56,1.43,0],.031,alloy,12);
    bar(elbow,wrist,.182,.235,0,bright);
    bar([-.47,1.44],[.26,1.40],.060,.018,.123,'#ab4938');
    bar(wrist,tip,.137,.197,0,orange);
    bearing(shoulder,.214,.43);
    bearing(elbow,.164,.38);
    bearing(wrist,.126,.27);
    bearing(tip,.087,.203);

    // The dress pack follows the upper link; its bends stay outside the joint housings.
    const wire=[[-.48,.63,-.17],[-.80,1.22,-.17],[-.82,1.48,-.17],[-.61,1.61,-.17],
      [-.39,1.55,-.17],[.28,1.52,-.12],[.49,1.44,-.10]];
    for(let i=1;i<wire.length;i++)m.cylinder(wire[i-1],wire[i],.026,'#454748',10);

    // Opposed jaws are visibly open even in a small front-facing view.
    m.cylinder([.69,1.13,0],[.69,.98,0],.080,'#777d7e',16);
    m.box([.69,.946,0],[.320,.112,.180],dark);
    for (const side of [-1,1]) {
      const root=[.69+side*.112,.925], knuckle=[.69+side*.181,.774], jaw=[.69+side*.110,.674];
      bar(root,knuckle,.069,.104,0,alloy);
      bar(knuckle,jaw,.062,.095,0,alloy);
      m.box([jaw[0],jaw[1],0],[.054,.060,.100],dark);
    }
  }

  window.JingtuSystemModels = {algorithm,hardware,engineering};
})();
