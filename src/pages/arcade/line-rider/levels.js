// The levels of Line Rider: four parts of six. A level is a picture of 640 x 400
// units; everything a player has to know is in it.
//
//   start, left   the lower end of the ramp; `left`: he sets off to the left
//   flag          the foot of the finish flag
//   ground        { top: [[x, y], …], smooth, deep } snow down to the edge of the
//                 picture, or `deep` units thick and floating; { rock: […] } a block,
//                 clockwise; thin: breaks once he has crossed it
//   warm          rectangles [x, y, w, h] in which no line can be drawn
//   spikes        ends the ride. { box, down } `down`: they hang
//   wind          { box, push: [x, y] } · movers { box, to, every, from }
//   bells, gates  a gate { box, bell } is shut until that bell has rung
//   holes         { from, to, out } in at one place, out at another
//   ink           length of the pencil, all lines together; none: no limit
//   lines         further lines: { fast, bounce, slow } with the length of each
//   show          one way to do it with all three stars, as somebody would draw it:
//                 [kind, points] each. scripts/test-line-rider.mjs rides them all.

export const PARTS = ['First snow', 'Icicle woods', 'The line works', 'The summit']

export const LEVELS = [
  /* ── First snow ─────────────────────────────── */
  {
    name: 'First slope',
    goal: 'Draw a line from the rider down to the flag.',
    start: [78, 92], flag: [566, 310],
    ground: [{ top: [[486, 310], [660, 310]] }],
    stars: [[190, 146], [300, 214], [410, 270]],
    show: [['snow', [[78, 92], [190, 162], [300, 232], [400, 286], [486, 310]]]],
  },
  {
    name: 'The missing piece',
    goal: 'A piece of the track is missing. Draw it.',
    start: [70, 82], flag: [588, 268],
    ground: [
      { top: [[70, 82], [120, 112], [180, 158], [232, 188]], smooth: true },
      { top: [[392, 196], [450, 222], [520, 256], [570, 268], [660, 268]], smooth: true },
    ],
    stars: [[146, 112], [312, 178], [470, 212]],
    show: [['snow', [[232, 188], [280, 198], [340, 194], [392, 196]]]],
  },
  {
    name: 'Let him fly',
    goal: 'Lines melt in the warm air. Let him jump across it.',
    start: [70, 84], flag: [580, 306],
    ground: [{ top: [[500, 306], [660, 306]] }],
    warm: [[268, 0, 84, 400]],
    stars: [[160, 134], [314, 176], [440, 252]],
    show: [
      ['snow', [[70, 84], [130, 138], [190, 180], [240, 196], [260, 196]]],
      ['snow', [[354, 220], [404, 252], [456, 288], [500, 306]]],
    ],
  },
  {
    name: 'With a run-up',
    goal: 'The flag is up on the hill. Get up speed first.',
    start: [66, 78], flag: [592, 172],
    ground: [{ top: [[508, 172], [660, 172]] }, { rock: [[352, 200], [258, 200], [246, -200], [364, -200]] }],
    stars: [[136, 156], [306, 270], [440, 212]],
    show: [['snow', [[66, 78], [108, 130], [156, 200], [222, 262], [304, 288], [380, 270], [440, 228], [476, 192], [508, 172]]]],
  },
  {
    name: 'Soft landing',
    goal: 'He falls a long way. Catch him softly, with a curve.',
    start: [96, 56], flag: [570, 362],
    ground: [{ top: [[500, 362], [660, 362]] }],
    warm: [[0, 74, 640, 146]],
    stars: [[172, 112], [232, 262], [380, 334]],
    show: [['snow', [[158, 212], [186, 252], [226, 296], [284, 328], [346, 346], [420, 356], [500, 362]]]],
  },
  {
    name: 'Turn back',
    goal: 'The flag is behind him. Turn him round.',
    start: [92, 66], flag: [70, 340],
    ground: [{ top: [[-20, 340], [170, 340]] }, { rock: [[-20, 196], [-20, 156], [150, 156], [150, 196]] }],
    stars: [[300, 92], [462, 156], [300, 256]],
    show: [
      ['snow', [[92, 66], [200, 94], [310, 108], [400, 112]]],
      ['snow', [[520, 92], [514, 134], [490, 176], [440, 210], [360, 246], [270, 292], [170, 340]]],
    ],
  },

  /* ── Icicle woods ───────────────────────────── */
  {
    name: 'Under and over',
    goal: 'Keep him away from the ice spikes.',
    start: [66, 84], flag: [588, 262],
    ground: [{ top: [[516, 262], [660, 262]] }],
    spikes: [{ box: [196, 0, 62, 176], down: true }, { box: [372, 254, 62, 146] }],
    stars: [[227, 214], [403, 212], [482, 240]],
    show: [['snow', [[66, 84], [110, 144], [160, 204], [226, 238], [300, 240], [403, 236], [470, 252], [516, 262]]]],
  },
  {
    name: 'The loop',
    goal: 'Three stars hang in a circle. Draw a loop around them.',
    start: [62, 58], flag: [590, 336],
    ground: [{ top: [[516, 336], [660, 336]] }],
    stars: [[363, 252], [327, 214], [291, 252]],
    show: [['snow', [[62, 58], [140, 150], [220, 238], [280, 286], [326, 300], [362, 288], [378, 252], [362, 216], [327, 201], [292, 216], [276, 252], [292, 290], [340, 308], [420, 322], [516, 336]]]],
  },
  {
    name: 'Short pencil',
    goal: 'The pencil is short today. Some gaps he can jump.',
    start: [66, 62], flag: [612, 326],
    ground: [
      { top: [[66, 62], [110, 92], [156, 124], [192, 140]], smooth: true },
      { top: [[246, 186], [290, 212], [330, 232]], smooth: true },
      { top: [[470, 258], [500, 266], [524, 280]], smooth: true },
      { top: [[566, 326], [660, 326]] },
    ],
    ink: 185,
    stars: [[222, 134], [400, 238], [548, 276]],
    show: [['snow', [[330, 232], [376, 250], [424, 256], [470, 258]]]],
  },
  {
    name: 'Zigzag',
    goal: 'Down to the flag, once to the right, once to the left.',
    start: [70, 56], flag: [580, 356],
    ground: [
      { rock: [[-20, 176], [-20, 146], [380, 146], [380, 176]] },
      { rock: [[260, 276], [260, 246], [660, 246], [660, 276]] },
      { top: [[500, 356], [660, 356]] },
    ],
    stars: [[250, 110], [530, 180], [164, 296]],
    show: [
      ['snow', [[70, 56], [160, 92], [270, 122], [380, 146]]],
      ['snow', [[584, 110], [580, 160], [556, 206], [510, 232], [440, 244], [400, 246]]],
      ['snow', [[40, 200], [48, 250], [80, 300], [140, 330], [240, 346], [380, 354], [500, 356]]],
    ],
  },
  {
    name: 'Thin ice',
    goal: 'The flag is under the ice. It breaks once he has crossed it.',
    start: [66, 74], flag: [236, 344],
    ground: [
      { top: [[-20, 176], [172, 176]] },
      { rock: [[172, 190], [172, 176], [452, 176], [452, 190]], thin: true, kind: 'thin' },
      { top: [[452, 176], [660, 176]] },
      { rock: [[172, 420], [172, 344], [452, 344], [452, 420]] },
    ],
    stars: [[312, 150], [596, 126], [330, 220]],
    show: [
      ['snow', [[66, 74], [100, 112], [136, 152], [172, 176]]],
      ['snow', [[480, 176], [540, 172], [586, 150], [606, 110], [610, 70]]],
      ['snow', [[400, 240], [350, 290], [300, 326], [250, 342]]],
    ],
  },
  {
    name: 'Over the tower',
    goal: 'A ramp throws him up. Get him over the tower.',
    start: [60, 48], flag: [612, 314],
    ground: [{ rock: [[372, 420], [324, 420], [324, 172], [372, 172]] }, { top: [[566, 314], [660, 314]] }],
    warm: [[258, 0, 150, 400]],
    stars: [[122, 122], [348, 84], [492, 166]],
    show: [
      ['snow', [[60, 48], [96, 90], [128, 150], [156, 206], [190, 236], [226, 218], [257, 178]]],
      ['snow', [[440, 132], [474, 178], [504, 228], [532, 276], [566, 314]]],
    ],
  },

  /* ── The line works ─────────────────────────── */
  {
    name: 'Red is fast',
    goal: 'The flag is higher than he is. The red line pushes him.',
    start: [66, 226], flag: [592, 124],
    ground: [{ top: [[512, 124], [660, 124]] }],
    lines: { fast: 170 },
    stars: [[140, 256], [300, 276], [436, 180]],
    show: [
      ['snow', [[66, 226], [100, 250], [136, 272], [172, 286]]],
      ['fast', [[172, 286], [250, 298], [330, 290]]],
      ['snow', [[330, 290], [380, 256], [420, 212], [456, 166], [484, 136], [512, 124]]],
    ],
  },
  {
    name: 'Violet bounces',
    goal: 'The violet line throws him back up. Over the wall with him.',
    start: [70, 74], flag: [606, 300],
    ground: [{ rock: [[392, 420], [346, 420], [346, 232], [392, 232]] }, { top: [[524, 300], [660, 300]] }],
    warm: [[116, 0, 346, 262]],
    lines: { bounce: 120 },
    stars: [[190, 146], [376, 114], [498, 190]],
    show: [
      ['snow', [[70, 74], [92, 82], [112, 86]]],
      ['bounce', [[180, 326], [230, 322], [284, 322]]],
      ['snow', [[466, 164], [486, 200], [506, 246], [524, 300]]],
    ],
  },
  {
    name: 'Green is slow',
    goal: 'He is too fast for the edge. The green line slows him down.',
    start: [66, 62], flag: [474, 330],
    ground: [
      { top: [[66, 62], [110, 100], [170, 170], [230, 220], [290, 240], [360, 244]], smooth: true },
      { top: [[384, 330], [660, 330]] },
    ],
    spikes: [{ box: [548, 226, 92, 104] }],
    warm: [[362, 0, 280, 330]],
    lines: { slow: 90 },
    stars: [[200, 182], [330, 222], [412, 272]],
    show: [['slow', [[268, 234], [310, 240], [352, 243]]]],
  },
  {
    name: 'Up with the wind',
    goal: 'The wind lifts him. Send him into it slowly enough.',
    start: [66, 176], flag: [592, 92],
    ground: [{ top: [[500, 92], [660, 92]] }],
    wind: [{ box: [270, 0, 110, 400], push: [0, -850] }],
    warm: [[270, 0, 110, 400]],
    stars: [[180, 206], [325, 214], [440, 108]],
    show: [['snow', [[66, 176], [130, 214], [200, 238], [269, 246]]]],
  },
  {
    name: 'The tunnel',
    goal: 'In at one hole, out at the other, and just as fast.',
    start: [66, 54], flag: [586, 356],
    ground: [{ rock: [[-20, 222], [-20, 188], [660, 188], [660, 222]] }, { top: [[510, 356], [660, 356]] }],
    holes: [{ from: [586, 106], to: [50, 256], out: [1, 0] }],
    stars: [[300, 160], [176, 290], [420, 336]],
    show: [
      ['snow', [[66, 54], [120, 100], [190, 152], [260, 180], [330, 188]]],
      ['snow', [[420, 188], [480, 176], [530, 150], [572, 116]]],
      ['snow', [[46, 276], [110, 290], [180, 316], [280, 342], [400, 354], [510, 356]]],
    ],
  },
  {
    name: 'Loop on the flat',
    goal: 'No hill, but a loop. The red line gives the speed.',
    start: [62, 268], flag: [592, 344],
    ground: [{ top: [[520, 344], [660, 344]] }],
    lines: { fast: 150 },
    stars: [[384, 250], [345, 208], [306, 250]],
    show: [
      ['fast', [[62, 268], [130, 292], [204, 304]]],
      ['snow', [[204, 304], [270, 308], [344, 302], [384, 288], [400, 250], [384, 212], [345, 195], [306, 212], [290, 250], [308, 292], [360, 312], [440, 328], [520, 344]]],
    ],
  },

  /* ── The summit ─────────────────────────────── */
  {
    name: 'The bell',
    goal: 'The gate is shut. Ring the bell on the way.',
    start: [66, 66], flag: [598, 262],
    ground: [{ rock: [[478, 176], [478, -200], [518, -200], [518, 176]] }, { top: [[478, 262], [660, 262]] }],
    bells: [{ at: [250, 318] }],
    gates: [{ box: [491, 176, 14, 86], bell: 0 }],
    stars: [[120, 140], [360, 306], [440, 256]],
    show: [['snow', [[66, 66], [104, 126], [142, 220], [186, 300], [250, 332], [330, 326], [400, 292], [440, 270], [478, 262]]]],
  },
  {
    name: 'The hammer',
    goal: 'The hammer goes up and down. Pass while it is up.',
    start: [66, 70], flag: [598, 268],
    ground: [{ top: [[66, 70], [120, 116], [190, 180], [260, 216], [330, 228]], smooth: true }, { top: [[404, 268], [660, 268]] }],
    movers: [{ box: [436, 60, 52, 120], to: [0, 88], every: 3.4, from: 0 }],
    lines: { slow: 100 },
    stars: [[210, 170], [368, 230], [540, 242]],
    show: [['slow', [[200, 186], [240, 208]]], ['snow', [[330, 228], [366, 248], [404, 268]]]],
  },
  {
    name: 'There and back',
    goal: 'First the bell on the left, then the gate on the right.',
    start: [290, 58], flag: [604, 352],
    ground: [
      { rock: [[176, 162], [176, 136], [452, 136], [452, 162]] },
      { rock: [[500, 266], [500, 236], [660, 236], [660, 266]] },
      { top: [[500, 352], [660, 352]] },
    ],
    bells: [{ at: [106, 262] }],
    gates: [{ box: [520, 266, 14, 86], bell: 0 }],
    stars: [[400, 100], [340, 220], [300, 320]],
    show: [
      ['snow', [[290, 58], [350, 90], [410, 118], [452, 136]]],
      ['snow', [[590, 90], [584, 140], [556, 180], [500, 204], [400, 228], [290, 250], [190, 266]]],
      ['snow', [[44, 190], [52, 246], [84, 296], [150, 326], [260, 342], [380, 350], [500, 352]]],
    ],
  },
  {
    name: 'Against the wind',
    goal: 'The wind blows him back. He needs all the speed he can get.',
    start: [66, 96], flag: [598, 300],
    ground: [{ top: [[500, 300], [660, 300]] }],
    wind: [{ box: [262, 0, 190, 400], push: [-380, 0] }],
    lines: { fast: 120 },
    stars: [[120, 160], [356, 296], [476, 272]],
    show: [
      ['snow', [[66, 96], [104, 158], [138, 222], [170, 262]]],
      ['fast', [[170, 262], [210, 292], [280, 308]]],
      ['snow', [[280, 308], [350, 310], [430, 304], [500, 300]]],
    ],
  },
  {
    name: 'A stub of a pencil',
    goal: 'Nearly nothing left to draw with. Use it well.',
    start: [66, 64], flag: [600, 262],
    ground: [
      { top: [[66, 64], [100, 82], [140, 92]], smooth: true },
      { top: [[250, 330], [360, 330]] },
      { top: [[500, 262], [660, 262]] },
    ],
    ink: 60, lines: { bounce: 60 },
    stars: [[200, 118], [378, 190], [488, 112]],
    show: [['bounce', [[276, 330], [330, 330]]]],
  },
  {
    name: 'The summit',
    goal: 'Bell, loop, wind and gate, all in one. Good luck.',
    start: [58, 44], flag: [608, 172],
    ground: [
      { rock: [[546, 74], [546, -200], [580, -200], [580, 74]] },
      { top: [[536, 172], [660, 172]] },
    ],
    bells: [{ at: [230, 190] }],
    gates: [{ box: [557, 74, 12, 98], bell: 0 }],
    wind: [{ box: [330, 0, 100, 400], push: [0, -1300] }],
    warm: [[330, 0, 100, 400]],
    stars: [[264, 222], [196, 222], [380, 236]],
    show: [['snow', [[58, 44], [100, 120], [136, 200], [176, 256], [228, 276], [264, 258], [280, 224], [264, 190], [230, 176], [196, 190], [180, 224], [198, 262], [256, 284], [300, 288], [329, 287]]]],
  },
]
