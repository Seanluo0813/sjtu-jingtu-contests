(() => {
  'use strict';

  function data(m) {
    const deck = '#ece5d7', grid = '#aeb2a7', axis = '#485756';
    // A survey instrument base with a gridded plane and three calibrated axes.
    m.box([0, .055, 0], [1.94, .11, 1.39], '#414e4f');
    m.box([0, .14, 0], [2.00, .11, 1.45], deck);
    m.box([-.53, .14, .73], [.62, .032, .012], '#b62a35');
    const floor = .207, left = -.82, right = .82, near = .55, far = -.55;
    for (let i = 1; i < 6; i++) {
      const x = left + (right - left) * i / 6;
      m.cylinder([x, floor, far], [x, floor, near], .006, grid, 6);
      m.cylinder([x, floor, near], [x, floor, near + .05], .011, axis, 6);
    }
    for (let i = 1; i < 5; i++) {
      const z = near + (far - near) * i / 5;
      m.cylinder([left, floor, z], [right, floor, z], .006, grid, 6);
    }
    m.cylinder([left, floor, near], [right + .04, floor, near], .016, axis, 8);
    m.cylinder([left, floor, near], [left, floor, far], .016, axis, 8);
    m.cylinder([left, floor, far], [left, 1.52, far], .016, axis, 8);
    for (let i = 1; i <= 4; i++) {
      const y = floor + i * .29;
      m.cylinder([left - .045, y, far], [left + .045, y, far], .011, axis, 6);
    }

    // Use repeatable offsets so the same observations stay in place as the model turns.
    const offsets = [
      [-.23, -.06, .04], [-.17, .10, .16], [-.15, -.13, -.12],
      [-.11, .18, -.01], [-.09, .02, .22], [-.06, -.04, .01],
      [-.04, .09, -.15], [.01, .17, .11], [.04, -.14, .12],
      [.08, .02, -.21], [.13, -.03, .12], [.16, .10, .04],
      [.20, .06, -.09], [.24, -.09, -.01]
    ];
    const clusters = [
      {center: [-.36, .60, .16], colors: ['#25696d', '#287d7f', '#469397']},
      {center: [.41, 1.17, -.15], colors: ['#b52c38', '#cc4548', '#e56a59']}
    ];
    clusters.forEach(({center, colors}, group) => {
      offsets.forEach(([dx, dy, dz], i) => {
        const radius = i % 4 === 0 ? .070 : .054;
        const point = [center[0] + dx, center[1] + dy + .17 * dx, center[2] + (group ? -dz : dz)];
        m.sphere(point, [radius, radius, radius], colors[i % colors.length], 10);
      });
    });

    // Fitted trajectory: cut across the cloud so its depth is readable from the side.
    const fit = t => [-.73 + 1.51 * t, .35 + .76 * t + .38 * t * t, .31 - .58 * t];
    for (let i = 0; i < 8; i++) {
      m.cylinder(fit(i / 8), fit((i + 1) / 8), .020, '#ac7337', 8);
    }
    for (const end of [fit(0), fit(1)]) m.sphere(end, [.037, .037, .037], '#b17a3a', 8);
  }

  function security(m) {
    const metal = '#a7aca7', dark = '#303b40', face = '#485257', shadow = '#19262b';
    // A desktop security gateway with serviceable feet, a stepped lid and four recessed ports.
    for (const x of [-.71, .71]) {
      for (const z of [-.44, .26]) m.cylinder([x, 0, z], [x, .09, z], .10, shadow, 10);
    }
    m.box([0, .28, -.07], [1.84, .42, 1.04], dark);
    m.box([0, .16, .453], [1.78, .035, .028], metal);
    m.box([0, .325, .46], [1.80, .30, .035], face);
    m.box([0, .495, -.07], [1.90, .065, 1.09], '#7f8787');
    m.box([0, .536, -.07], [1.84, .035, 1.04], '#566166');
    for (const x of [-.68, -.35, -.02, .31]) {
      m.box([x, .314, .485], [.263, .211, .045], metal);
      m.box([x, .322, .512], [.211, .137, .016], shadow);
      m.box([x, .244, .513], [.116, .052, .018], shadow);
      for (let pin = 0; pin < 4; pin++) {
        m.box([x + (pin - 1.5) * .041, .356, .523], [.014, .047, .011], '#d2b46a');
      }
      m.box([x + .082, .405, .514], [.033, .027, .013], '#b8ca67');
    }
    for (let i = 0; i < 3; i++) {
      m.box([.58 + i * .085, .36, .486], [.042, .036, .022], i === 2 ? '#e8b857' : '#a9c875');
    }
    for (let i = 0; i < 6; i++) {
      m.box([.925, .34, -.44 + i * .121], [.013, .094, .045], shadow);
      m.box([-.64, .557, -.38 + i * .105], [.29, .012, .031], shadow);
    }

    // A cast metal lock with a rounded plan, inset keyway and a continuous bent shackle.
    const x = .12, z = -.05, halfWidth = .39, halfDepth = .20, radius = .065;
    m.box([x, .81, z], [2 * (halfWidth - radius), .47, 2 * halfDepth], '#b92735');
    m.box([x, .81, z], [2 * halfWidth, .47, 2 * (halfDepth - radius)], '#b92735');
    for (const side of [-1, 1]) {
      for (const depth of [-1, 1]) {
        const cx = x + side * (halfWidth - radius), cz = z + depth * (halfDepth - radius);
        m.cylinder([cx, .575, cz], [cx, 1.045, cz], radius, '#b92735', 12);
      }
    }
    m.box([x, .59, z], [.71, .054, .38], '#871f2c');
    m.cylinder([x, .858, z + halfDepth], [x, .858, z + halfDepth + .012], .070, '#e7bf75', 16);
    m.cylinder([x, .865, z + halfDepth + .012], [x, .865, z + halfDepth + .021], .034, shadow, 12);
    m.box([x, .808, z + halfDepth + .021], [.038, .085, .016], shadow);

    const arch = .224, rise = 1.28, gauge = .060, brass = '#dab373';
    for (const side of [-1, 1]) {
      const cx = x + side * arch;
      m.cylinder([cx, 1.032, z], [cx, 1.083, z], .087, '#703d3a', 12);
      m.cylinder([cx, 1.066, z], [cx, rise, z], gauge, brass, 14);
    }
    let previous = [x + arch, rise, z];
    for (let i = 1; i <= 10; i++) {
      const angle = i * Math.PI / 10;
      const point = [x + arch * Math.cos(angle), rise + arch * Math.sin(angle), z];
      m.cylinder(previous, point, gauge, brass, 14);
      m.sphere(point, [gauge, gauge, gauge], brass, 10);
      previous = point;
    }
  }

  window.JingtuDataModels = {data, security};
})();
