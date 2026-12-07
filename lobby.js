'use strict';

function furnishLobby(box, quad) {
  const walnut = '624335', darkWood = '432e29', brass = 'c29b61';
  const furniture = [];

  // A pair of horizontal rings makes turned wood, lamp shades and table edges.
  function turned(x, y, z, lower, upper, height, color, stretch = 1) {
    const sides = 20;
    function point(i, radius, dy) {
      const t = i * Math.PI * 2 / sides;
      return [x + radius * Math.cos(t), y + dy, z + radius * stretch * Math.sin(t)];
    }
    for (let i = 0; i < sides; i++) {
      const a = point(i, lower, 0), b = point(i + 1, lower, 0);
      const c = point(i + 1, upper, height), d = point(i, upper, height);
      const t = (i + .5) * Math.PI * 2 / sides;
      const n = [Math.cos(t), (lower - upper) / height, Math.sin(t) / stretch];
      const length = Math.hypot(...n);
      quad(a, b, c, d, n.map(v => v / length), color);
      quad(d, c, [x, y + height, z], [x, y + height, z], [0, 1, 0], color);
    }
  }

  // Walnut reception counter with fluted panels and a pale stone top.
  const deskX = -3.32, deskZ = 7.55;
  function counter(dx, y, dz, w, h, d, color) {
    box(deskX + dx, y, deskZ + dz, w, h, d, color);
  }
  counter(0, .56, 0, 3.42, 1.12, .86, walnut);
  counter(0, .12, 0, 3.50, .19, .93, darkWood);
  for (const x of [-1.12, 0, 1.12]) {
    counter(x, .61, -.438, 1.01, .72, .025, darkWood);
    for (let i = -4; i <= 4; i++) counter(x + i * .1, .61, -.46, .06, .65, .04, '936948');
  }
  counter(0, 1.08, 0, 3.59, .08, 1, brass);
  counter(0, 1.16, 0, 3.65, .10, 1.04, 'd4c6a9');
  furniture.push({x:deskX, z:deskZ, w:3.65, d:1.04, h:1.21});

  // Green-shaded reading lamp, open guest register and service bell.
  const lampX = deskX - 1.16;
  turned(lampX, 1.21, deskZ, .18, .13, .045, brass);
  turned(lampX, 1.255, deskZ, .032, .032, .36, brass);
  turned(lampX, 1.615, deskZ, .29, .20, .14, '397a69', .56);
  turned(lampX, 1.755, deskZ, .20, .13, .035, '519887', .56);
  counter(.05, 1.231, .23, .58, .042, .36, '4c3630');
  for (const x of [-.09, .19]) {
    counter(x, 1.257, .23, .267, .024, .32, 'f2dec0');
    for (let i = 0; i < 4; i++) counter(x, 1.271, .13 + i * .055, .185, .002, .008, 'a49782');
  }
  const bellX = deskX + 1.15;
  turned(bellX, 1.21, deskZ - .2, .14, .14, .035, darkWood);
  turned(bellX, 1.245, deskZ - .2, .125, .095, .065, brass);
  turned(bellX, 1.31, deskZ - .2, .095, .025, .04, 'e2bf7b');
  turned(bellX, 1.35, deskZ - .2, .031, .031, .028, brass);

  // Brass hooks and room-key tags below the reception sign.
  box(-3.5, 1.83, 9.91, 2.18, 1.03, .15, walnut);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 6; i++) {
      const x = -4.37 + i * .35, y = 1.62 + row * .45;
      box(x, y, 9.824, .31, .38, .025, darkWood);
      box(x, y + .11, 9.80, .105, .055, .025, brass);
      if ((i + row) % 4 === 1) continue;
      turned(x, y - .005, 9.775, .021, .021, .085, brass);
      box(x, y - .075, 9.77, .077, .105, .026, 'a85643');
    }
  }

  function armchair(x, z, facingLeft) {
    function part(dx, y, dz, w, h, d, color) {
      if (facingLeft) box(x + dz, y, z - dx, d, h, w, color);
      else box(x + dx, y, z + dz, w, h, d, color);
    }
    for (const dx of [-.43, .43]) for (const dz of [-.34, .34]) {
      part(dx, .13, dz, .09, .26, .10, walnut);
      part(dx, .045, dz, .095, .065, .105, brass);
    }
    part(0, .33, .01, 1.10, .23, .9, '345d59');
    part(0, .49, -.08, .83, .20, .72, '66948a');
    part(0, .76, .35, 1.07, .78, .20, '3f7069');
    for (const dx of [-.26, 0, .26]) part(dx, .83, .23, .24, .52, .12, '5a8b80');
    for (const dx of [-.49, .49]) {
      part(dx, .56, -.03, .17, .35, .89, '42766e');
      part(dx, .74, -.03, .18, .06, .90, '698f7c');
    }
    furniture.push({x, z, w:facingLeft ? .95 : 1.15, d:facingLeft ? 1.15 : .95, h:1.15});
  }
  armchair(2.85, 8.18, false);
  armchair(4.4, 6.72, true);

  const tableX = 2.83, tableZ = 6.6;
  turned(tableX, 0, tableZ, .33, .26, .08, darkWood);
  turned(tableX, .08, tableZ, .14, .09, .43, walnut);
  turned(tableX, .51, tableZ, .51, .53, .05, brass);
  turned(tableX, .56, tableZ, .53, .53, .055, '946a50');
  furniture.push({x:tableX, z:tableZ, radius:.53, h:.615});
  box(tableX - .11, .636, tableZ - .02, .38, .042, .26, 'e7d8b8');
  box(tableX - .11, .663, tableZ - .02, .39, .012, .27, '325d65');
  box(tableX - .11, .671, tableZ - .07, .19, .004, .022, brass);

  // A potted palm beside the lounge chairs.
  const palmX = 4.77, palmZ = 8.96;
  turned(palmX, 0, palmZ, .24, .36, .51, '9a664a');
  turned(palmX, .51, palmZ, .38, .38, .065, brass);
  turned(palmX, .575, palmZ, .33, .33, .015, darkWood);
  turned(palmX, .59, palmZ, .048, .032, .67, '80734c');
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, tall = i % 2, length = tall ? .47 : .65;
    const dx = Math.cos(a), dz = Math.sin(a);
    function leafPoint(reach, lift, side) {
      return [palmX + reach * dx - side * dz, 1.23 + lift, palmZ + reach * dz + side * dx];
    }
    const root = leafPoint(0, 0, 0), ridge = leafPoint(length * .56, tall ? .61 : .32, 0);
    const tip = leafPoint(length, tall ? .49 : .13, 0);
    const lift = tall ? .52 : .25;
    quad(root, leafPoint(length * .55, lift, .10), tip, ridge, [0,1,0], '578366');
    quad(root, ridge, tip, leafPoint(length * .55, lift, -.10), [0,1,0], '346754');
  }
  furniture.push({x:palmX, z:palmZ, radius:.38, h:.59});
  return furniture;
}
