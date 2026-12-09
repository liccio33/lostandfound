/* =====================================================
   镜头两边的两个小窗口
     左：星球 / 星系的图片（点左右小箭头换一张，键盘 [ 和 ] 也行）
     右：这个天体的数据，加上望远镜现在的读数（对焦、缩放、是否对准）
   全部用小画布一格一格画出来，所以和整个页面一样是整数倍的像素风格。
   这个文件只"读"望远镜的状态（telescope.js 里的 magnification、lastFocus、lastReveal），不会改它。
   ===================================================== */
(() => {
  "use strict";

  const PW = 66, PH = 128;                       // 两个小画布的大小（像素格子）

  /* ---------- 想放什么天体，改这里 ---------- */
const TARGETS = [
  {
    name: "SATURN",
    type: "GAS GIANT",
    dist: "9.6 AU",
    mag: "+0.7",
    temp: "134 K",
    ra: "22H 40M",
    dec: "-10 05",
    pic: drawSaturn
  },
  {
    name: "ANDROMEDA",
    type: "SPIRAL GALAXY",
    dist: "2.5 MLY",
    mag: "+3.4",
    temp: "---",
    ra: "00H 43M",
    dec: "+41 16",
    pic: drawGalaxy
  },
  {
    name: "MOON",
    type: "SATELLITE",
    dist: "384400 KM",
    mag: "-12.7",
    temp: "220 K",
    ra: "--",
    dec: "--",
    pic: drawMoon
  },
  {
    name: "EARTH",
    type: "TERRESTRIAL PLANET",
    dist: "---",
    mag: "---",
    temp: "---",
    ra: "--",
    dec: "--",
    pic: drawEarth
  }
];

TARGETS.push({
  name: "HOME",
  type: "PERSONAL STAR MAP",

  starMap: true,

  dist: "---",
  mag: "---",
  temp: "---",
  ra: "--",
  dec: "--",

  description:
    "No recognised constellation matches this drawing.",

  note:
    "The label was entered manually.",

  pic: drawPersonalStarMap
});

/* 侧边窗口中的完整星图 */
function drawPersonalStarMap(put) {
  const points = PERSONAL_STAR_MAP.points.map(([x, y]) => [
    Math.round(27 + x * 58),
    Math.round(30 + y * 58)
  ]);

  for (const [a, b] of PERSONAL_STAR_MAP.links) {
    const [ax, ay] = points[a];
    const [bx, by] = points[b];

    const steps = Math.max(
      1,
      Math.abs(bx - ax),
      Math.abs(by - ay)
    );

    for (let step = 0; step <= steps; step++) {
      const t = step / steps;

      put(
        Math.round(ax + (bx - ax) * t),
        Math.round(ay + (by - ay) * t),
        115
      );
    }
  }

  for (const [x, y] of points) {
    put(x, y, 255);
    put(x + 1, y, 255);
    put(x, y + 1, 255);
    put(x + 1, y + 1, 255);
  }
}


  /* ---------- 3×5 的小字 ---------- */
  const FONT = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111",
    F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010",
    K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "111101101101101", O: "010101101101010",
    P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
    Z: "111001010100111", 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111",
    4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001010010010", 8: "111101111101111",
    9: "111101111001111", "/": "001001010100100", "+": "000010111010000", "-": "000000111000000", "%": "101001010100101",
  };
  const NARROW = { ".": "00001", ":": "01010" };

 const PANEL_FONT = '4px "Press Start 2P", "Courier New", monospace';

const measureCtx = document
  .createElement("canvas")
  .getContext("2d");

function text(ctx, str, x, y, color) {
  ctx.save();

  ctx.font = PANEL_FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = color;

  ctx.fillText(String(str), x, y);

  ctx.restore();
}

function textWidth(str) {
  measureCtx.font = PANEL_FONT;

  return Math.ceil(
    measureCtx.measureText(String(str)).width
  );
}

  /* ---------- 灰阶、凸起/凹陷的小零件 ---------- */
  const gray = (v) => `rgb(${v},${v},${v})`;
  function bevel(ctx, x, y, w, h, raised, face = 192) {
    ctx.fillStyle = gray(face); ctx.fillRect(x, y, w, h);
    const tl = raised ? 255 : 128, br = raised ? 10 : 255, inner = raised ? 128 : face;
    ctx.fillStyle = gray(tl); ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
    ctx.fillStyle = gray(br); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
    if (raised) { ctx.fillStyle = gray(inner); ctx.fillRect(x + 1, y + h - 2, w - 2, 1); ctx.fillRect(x + w - 2, y + 1, 1, h - 2); }
  }
  function arrow(ctx, x, y, dir, color) {
    const L = [[2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [1, 3], [2, 3], [2, 4]];
    ctx.fillStyle = color;
    for (const [ox, oy] of L) ctx.fillRect(dir < 0 ? x + ox : x + 2 - ox, y + oy, 1, 1);
  }

  /* ---------- 三张图（程序画的 60×60 像素画）---------- */
  const PIC = 60;
  const hash = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const LX = -Math.SQRT1_2, LY = -Math.SQRT1_2;

  function stars(put, n, seed) {
    for (let i = 0; i < n; i++) put(Math.floor(hash(i, seed) * PIC), Math.floor(hash(i, seed, 1) * PIC), [90, 150, 230][Math.floor(hash(i, seed, 2) * 3)]);
  }

  function drawSaturn(put) {
    stars(put, 26, 3);
    const pcx = 30, pcy = 30, pr = 13, t = (-22 * Math.PI) / 180;
    for (let y = 0; y < PIC; y++) {
      for (let x = 0; x < PIC; x++) {
        const dx = x + 0.5 - pcx, dy = y + 0.5 - pcy;
        const rx = dx * Math.cos(t) + dy * Math.sin(t), ry = -dx * Math.sin(t) + dy * Math.cos(t);
        const e = Math.hypot(rx, ry / 0.3);
        const inRing = e >= 17 && e <= 28 && !(e >= 21.5 && e <= 22.7);
        const ringCol = e < 22 ? 223 : 160;
        const d = Math.hypot(dx, dy), inPlanet = d <= pr;
        if (inRing && ry < 0 && !inPlanet) put(x, y, ringCol);                        // 环的后半段（被星球挡住）
        if (inPlanet) {
          const nz = Math.sqrt(Math.max(0, 1 - (d / pr) ** 2));
          let v = Math.max(0, (dx / pr) * LX + (dy / pr) * LY + 0.55 * nz);
          v = Math.min(1, v * 0.9 + 0.1) * [1.0, 0.82, 0.92][Math.floor((dy + pr) / 3) % 3];   // 横向的云带
          put(x, y, [40, 90, 140, 190, 230][Math.min(4, Math.floor(v * 5))]);
        }
        if (inRing && ry >= 0) put(x, y, ringCol);                                    // 环的前半段（挡在星球前面）
      }
    }
  }

  function drawGalaxy(put) {
    stars(put, 30, 8);
    const cx = 30, cy = 30, tilt = 0.55, rot = 0.5;
    const levels = [0, 50, 90, 130, 170, 215, 255];
    for (let y = 0; y < PIC; y++) {
      for (let x = 0; x < PIC; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const rx = dx * Math.cos(rot) + dy * Math.sin(rot), ry = (-dx * Math.sin(rot) + dy * Math.cos(rot)) / tilt;
        const r = Math.hypot(rx, ry), th = Math.atan2(ry, rx);
        const arm = Math.pow(0.5 + 0.5 * Math.cos(2 * (th - 2.2 * Math.log(r + 1.5))), 3);
        const fall = Math.exp(-r / 15), core = Math.exp(-((r / 4.5) ** 2));
        let I = core + 0.85 * arm * fall + 0.1 * fall;
        I *= 0.85 + 0.3 * hash(x, y, 5);                                              // 星尘
        I += (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.1;                         // 有序抖动，像素的颗粒感
        const g = levels[Math.max(0, Math.min(6, Math.floor(I * 7)))];
        if (g > 0) put(x, y, g);
      }
    }
  }

  function drawMoon(put) {
    stars(put, 18, 5);
    const pcx = 30, pcy = 30, pr = 21;
    const mares = [[24, 24, 8, 6], [36, 34, 7, 8], [27, 38, 5, 4]];
    const craters = Array.from({ length: 10 }, (_, i) => [pcx - 14 + hash(i, 1) * 28, pcy - 14 + hash(i, 2) * 28, 1.6 + hash(i, 3) * 3]);
    for (let y = 0; y < PIC; y++) {
      for (let x = 0; x < PIC; x++) {
        const dx = x + 0.5 - pcx, dy = y + 0.5 - pcy, d = Math.hypot(dx, dy);
        if (d > pr) continue;
        const nz = Math.sqrt(Math.max(0, 1 - (d / pr) ** 2));
        let v = Math.min(1, Math.max(0, (dx / pr) * LX + (dy / pr) * LY + 0.6 * nz) * 0.9 + 0.08);
        for (const [mx, my, rx, ry] of mares) if (((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 < 1) v *= 0.72;   // 暗色的"海"
        for (const [qx, qy, qr] of craters) {                                                                // 陨石坑
          const dd = Math.hypot(x + 0.5 - qx, y + 0.5 - qy);
          if (dd < qr) v *= 0.8;
          else if (dd < qr + 0.9 && (x + 0.5 - qx) * LX + (y + 0.5 - qy) * LY > 0) v += 0.14;
        }
        put(x, y, [30, 70, 115, 160, 205, 240][Math.max(0, Math.min(5, Math.floor(v * 6)))]);
      }
    }
  }

function drawEarth(put) {
  stars(put, 22, 12);

  // 美洲朝向观察者的像素轮廓。
  const landShapes = [
    // 北美洲
    [
      [11,16],[14,12],[20,10],[27,10],
      [30,12],[29,16],[26,17],[25,21],
      [22,24],[19,23],[17,21],[13,21]
    ],

    // 中美洲
    [
      [21,22],[24,23],[25,25],[28,26],
      [29,28],[27,29],[25,27],[23,26]
    ],

    // 南美洲
    [
      [28,27],[33,25],[38,27],[42,30],
      [41,34],[38,37],[36,41],[35,45],
      [32,50],[30,49],[31,43],[30,39],
      [28,36],[27,31]
    ],

    // 格陵兰
    [
      [30,10],[34,8],[37,10],
      [36,14],[33,17],[31,15]
    ],

    // 右侧地平线附近的陆地
    [
      [49,20],[52,22],[53,27],
      [51,31],[49,28],[48,24]
    ]
  ];

  // 避开主要大陆轮廓的断续云带。
  const cloudPaths = [
    [[13,18],[12,22],[15,24],[19,23]],
    [[17,27],[20,29],[24,30],[28,29],[30,31]],
    [[12,36],[15,39],[18,40],[21,43]],
    [[25,17],[29,16],[33,18],[37,18],[39,20]],
    [[26,34],[27,36],[29,37]],
    [[37,38],[40,39],[44,38]],
    [[36,44],[39,46],[38,49]]
  ];

  function inside(x, y, polygon) {
    let hit = false;

    for (
      let i = 0, j = polygon.length - 1;
      i < polygon.length;
      j = i++
    ) {
      const [ax, ay] = polygon[i];
      const [bx, by] = polygon[j];

      if (
        (ay > y) !== (by > y) &&
        x < (bx - ax) * (y - ay) / (by - ay) + ax
      ) {
        hit = !hit;
      }
    }

    return hit;
  }

  function distanceToPath(x, y, path) {
    let nearest = Infinity;

    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1];
      const [bx, by] = path[i];

      const dx = bx - ax;
      const dy = by - ay;

      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - ax) * dx + (y - ay) * dy)
          / (dx * dx + dy * dy)
        )
      );

      nearest = Math.min(
        nearest,
        Math.hypot(
          x - ax - t * dx,
          y - ay - t * dy
        )
      );
    }

    return nearest;
  }

  const radius = 22;

  const levels = [
    24, 48, 72, 104, 136,
    168, 200, 224, 248
  ];

  for (let y = 0; y < PIC; y++) {
    for (let x = 0; x < PIC; x++) {
      const px = x + 0.5;
      const py = y + 0.5;

      const nx = (px - 30) / radius;
      const ny = (py - 30) / radius;

      const d2 = nx * nx + ny * ny;

      if (d2 > 1) continue;

      const nz = Math.sqrt(1 - d2);

      const land = landShapes.some(shape =>
        inside(px, py, shape)
      );

      const patch = hash(
        Math.floor(x / 3),
        Math.floor(y / 3),
        24
      );

      // 深色海洋、浅色大陆。
      let surface = land
        ? 172 + patch * 32
        : 55 + patch * 13;

      // 美洲西侧的山脉暗纹。
      if (
        land &&
        (
          (y < 23 && x < 21 && x > 17) ||
          (y > 31 && x > 30 && x < 33)
        )
      ) {
        surface -= 30;
      }

      const cloudDistance = Math.min(
        ...cloudPaths.map(path =>
          distanceToPath(px, py, path)
        )
      );

      const cloudWidth =
        0.85 + hash(
          Math.floor(x / 2),
          Math.floor(y / 2),
          31
        ) * 0.65;

      if (cloudDistance < cloudWidth) {
        surface = 235;
      }

      // 两极冰层。
      const iceEdge =
        Math.sin(x * 0.65) * 0.025;

      if (
        ny < -0.84 + iceEdge ||
        ny > 0.83 + iceEdge
      ) {
        surface = 231;
      }

      // 柔和的球面受光，保留下半球的细节。
      const light = Math.max(
        0,
        -0.40 * nx - 0.20 * ny + 0.90 * nz
      );

      let value =
        surface * (0.55 + 0.45 * light);

      value += (
        BAYER[(y & 3) * 4 + (x & 3)] / 16
        - 0.5
      ) * 5;

      const index = Math.max(
        0,
        Math.min(
          levels.length - 1,
          Math.round(
            value / 255 * (levels.length - 1)
          )
        )
      );

      put(x, y, levels[index]);
    }
  }
}
  const pictures = TARGETS.map((t) => {
    const c = document.createElement("canvas");
    c.width = c.height = PIC;
    const g = c.getContext("2d"), img = g.createImageData(PIC, PIC);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;                   // 底色黑
    t.pic((x, y, v) => { if (x >= 0 && y >= 0 && x < PIC && y < PIC) { const p = (y * PIC + x) * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = v; } });
    g.putImageData(img, 0, 0);
    return c;
  });

  /* ---------- 天体在星空中的位置 ---------- */

// 顺序对应：土星、仙女座、月球、地球
const positions = [
  { x: 1.65, y: -0.55, size: 34 }, // 土星：距离较远，显示小一些
  { x: -3.2, y: -1.5, size: 64 },  // 仙女座：范围较大
  { x: 0.45, y: 0.16, size: 14 },  // 月球：比地球小，放大观察
  { x: 0, y: 0, size: 52 },        // 地球
  {
  x: PERSONAL_STAR_MAP.x,
  y: PERSONAL_STAR_MAP.y,
  size: 60
}
];

  TARGETS.forEach((target, i) => {
    Object.assign(target, positions[i]);
  });

const descriptions = [
  {
    description:
      "A ringed planet in Earth's solar system.",
    note:
      "Humans could see its rings through small telescopes."
  },
  {
    description:
      "A neighbouring spiral galaxy containing billions of stars.",
    note:
      "Its light travelled for millions of years before reaching Earth."
  },
  {
    description:
      "Earth's only natural satellite.",
    note:
      "Humans watched its phases, imagined stories, and eventually walked on its surface."
  },
  {
    description:
      "The third planet from the Sun, with oceans, continents, and a thin atmosphere.",
    note:
      "Humans once called it home. Its light is still travelling."
  }
];

TARGETS.forEach((target, i) => {
  Object.assign(target, descriptions[i]);
});

  /* ---------- 两个信息窗口 ---------- */

  const picEl = document.getElementById("picture");
  const dataEl = document.getElementById("data");

  // 使用原版画布尺寸，保留原版像素效果
  picEl.width = dataEl.width = PW;
  picEl.height = dataEl.height = PH;

  const picCtx = picEl.getContext("2d");
  const dataCtx = dataEl.getContext("2d");

  let index = -1;
  let locked = false;

  let candidateIndex = -1;
  let candidateSince = 0;
  let last = "";

  // 提高文字清晰度，绘图坐标仍然保持原来的 66×128
const PANEL_SCALE = 3;

picEl.width = PW * PANEL_SCALE;
picEl.height = PH * PANEL_SCALE;

dataEl.width = PW * PANEL_SCALE;
dataEl.height = PH * PANEL_SCALE;

picCtx.setTransform(
  PANEL_SCALE, 0, 0, PANEL_SCALE, 0, 0
);

dataCtx.setTransform(
  PANEL_SCALE, 0, 0, PANEL_SCALE, 0, 0
);

picCtx.imageSmoothingEnabled = false;
dataCtx.imageSmoothingEnabled = false;

// 字体加载完成后刷新窗口
document.fonts
  .load('12px "Press Start 2P"')
  .then(() => {
    last = "";
    draw();
  });

  /* 镜头里也使用原版图片。
     单独制作透明底副本，原版 panel 图片不变。 */

  const lensPictures = pictures.map((picture) => {
    const c = document.createElement("canvas");
    c.width = c.height = PIC;

    const g = c.getContext("2d");
    g.drawImage(picture, 0, 0);

    const image = g.getImageData(0, 0, PIC, PIC);

    for (let i = 0; i < image.data.length; i += 4) {
      if (image.data[i] === 0) {
        image.data[i + 3] = 0;
      }
    }

    g.putImageData(image, 0, 0);

    return c;
  });

  function clearPanel(ctx) {
    ctx.clearRect(0, 0, PW, PH);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, PW, PH);
  }

  function meter(ctx, label, value, fraction, y) {
    text(ctx, label, 2, y, gray(150));

    text(
      ctx,
      value,
      64 - textWidth(value),
      y,
      gray(230)
    );

    bevel(ctx, 2, y + 6, 62, 6, false, 0);

    const fill = Math.round(
      60 * Math.max(0, Math.min(1, fraction))
    );

    for (let i = 0; i < fill; i++) {
      ctx.fillStyle = gray(223);
      ctx.fillRect(3 + i, y + 7, 1, 3);

      ctx.fillStyle = gray(160);
      ctx.fillRect(3 + i, y + 10, 1, 1);
    }
  }

// ================= 创建可重新排版的内容区 =================

let pictureLayout = null;
let pictureImage = null;
let pictureName = null;
let pictureType = null;
let pictureState = "";

let infoLayout = null;

// 保留原版像素图
let pictureSources = null;

function prepareResponsivePanels() {
  if (pictureLayout) return;

  pictureSources = pictures.map(image => image.toDataURL());

  const pictureHost = picEl.parentElement;
  const dataHost = dataEl.parentElement;

  pictureHost.classList.add("responsive-panel");
  dataHost.classList.add("responsive-panel");

  // 左窗口：图片 + 名称
  pictureLayout = document.createElement("div");
  pictureLayout.className = "object-layout";

  const imageArea = document.createElement("div");
  imageArea.className = "object-image-area";

  pictureImage = document.createElement("img");
  pictureImage.className = "object-image";
  pictureImage.alt = "";

  imageArea.append(pictureImage);

  const caption = document.createElement("div");
  caption.className = "object-caption";

  pictureName = document.createElement("div");
  pictureName.className = "object-name";

  pictureType = document.createElement("div");
  pictureType.className = "object-type";

  caption.append(pictureName, pictureType);
  pictureLayout.append(imageArea, caption);

  // 右窗口：数字 + 简介
  infoLayout = document.createElement("div");
  infoLayout.className = "information-layout";

  // 替换内容区，保留外面的窗口和标题栏
  pictureHost.replaceChildren(pictureLayout);
  dataHost.replaceChildren(infoLayout);
}

function makePanelMessage(title, description) {
  const message = document.createElement("div");
  message.className = "panel-message";

  const heading = document.createElement("div");
  heading.className = "object-name";
  heading.textContent = title;

  const body = document.createElement("p");
  body.textContent = description;

  message.append(heading, body);

  return message;
}

// ================= 左边：图片与名称 =================

function drawPicture(time) {
  prepareResponsivePanels();
  pictureLayout.classList.toggle("is-scanning", !locked);

  const state = `${index}:${locked}`;

  if (state === pictureState) return;
  pictureState = state;

  if (index < 0) {
    pictureImage.hidden = true;
    pictureImage.removeAttribute("src");

    pictureName.textContent = "SEARCHING...";
    pictureType.textContent = "Move the telescope to find an object.";

    pictureLayout.classList.remove("is-focusing");
    return;
  }

  pictureImage.hidden = false;
  pictureImage.src = pictureSources[index];

  pictureLayout.classList.toggle("is-focusing", !locked);

  if (locked) {
    pictureImage.alt = TARGETS[index].name;
    pictureName.textContent = TARGETS[index].name;
    pictureType.textContent = TARGETS[index].type;
      // 已经对准并成功识别这个天体
  window.TelescopeInspection?.observe(TARGETS[index].name);
} else {
  pictureImage.hidden = true;
  pictureImage.alt = "Searching";
  pictureName.textContent = "SEARCHING...";
  pictureType.textContent = "Turn the rings to focus.";
}
}

// ================= 右边：数字与简介 =================

function drawData(focus, mag) {
  prepareResponsivePanels();

  infoLayout.replaceChildren();

  if (index < 0) {
    infoLayout.append(
      makePanelMessage(
        "SEARCHING...",
        "Move the telescope to find a celestial object."
      )
    );
    return;
  }

  if (!locked) {
    infoLayout.append(
      makePanelMessage(
        "SIGNAL DETECTED",
        "Keep the object near the centre. Turn the rings to focus."
      )
    );

    const reading = document.createElement("p");
    reading.className = "focus-reading";
    reading.textContent = `FOCUS ${Math.round(focus)}%`;

    infoLayout.append(reading);
    return;
  }

  const target = TARGETS[index];

  if (target.starMap) {
  infoLayout.append(
    makePanelMessage(
      "CATALOGUE MATCH",
      "No recognised constellation matches this drawing."
    ),
    makePanelMessage(
      "LABEL SOURCE",
      "The label was entered manually."
    )
  );

  return;
}

  // 模块一：数字信息
  const numbers = document.createElement("dl");
  numbers.className = "object-numbers";

  const fields = [
    ["DIST", target.dist],
    ["MAG", target.mag],
    ["TEMP", target.temp],
    ["RA", target.ra],
    ["DEC", target.dec]
  ];

  for (const [label, value] of fields) {
    const row = document.createElement("div");
    row.className = "number-row";

    const key = document.createElement("dt");
    key.textContent = label;

    const result = document.createElement("dd");
    result.textContent = value;

    row.append(key, result);
    numbers.append(row);
  }

  // 模块二：简介
  const description = document.createElement("div");
  description.className = "object-description";

  const intro = document.createElement("p");
  intro.textContent = target.description || "";

  const note = document.createElement("p");
  note.className = "object-note";
  note.textContent = target.note || "";

  description.append(intro, note);
  infoLayout.append(numbers, description);
}

  /* ---------- 将原版天体图放入镜头 ---------- */

  const originalDraw = draw;

  draw = function () {
    // 保留 telescope.js 原来的星空和对焦环
    originalDraw();

    const time = performance.now();
    const centre = canvas.width / 2;
    const radius = canvas.width * 0.49;
    const innerRadius = getInnermostRadius(radius);

    const scale = radius * 0.9 * magnification;
    const focus = getFocusLevel();

    let nearestIndex = -1;
    let nearestDistance = Infinity;

    ctx.save();

    ctx.beginPath();
    ctx.arc(
      centre,
      centre,
      innerRadius - 2,
      0,
      Math.PI * 2
    );
    ctx.clip();

    TARGETS.forEach((target, i) => {
      const x =
        centre + (target.x - cameraX) * scale;

      const y =
        centre + (target.y - cameraY) * scale;

      const size = target.size * magnification;

      const distance = Math.hypot(
        x - centre,
        y - centre
      );

      // 星图已经由 telescope.js 绘制，这里只参与识别
if (target.starMap) {
  if (distance < nearestDistance) {
    nearestDistance = distance;
    nearestIndex = i;
  }

  return;
}

      ctx.save();

      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.65 + focus * 0.003;
      ctx.filter =
        `blur(${(1 - focus / 100) * 5}px)`;

      ctx.drawImage(
        lensPictures[i],
        Math.round(x - size / 2),
        Math.round(y - size / 2),
        size,
        size
      );

      ctx.restore();

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    });

    ctx.restore();

    // 靠近镜头中心才算对准
    index =
      nearestDistance < innerRadius * 0.42
        ? nearestIndex
        : -1;

    locked = false;

    if (index >= 0 && focus >= 95) {
      if (candidateIndex !== index) {
        candidateIndex = index;
        candidateSince = time;
      }

      // 对准并保持清晰 350ms，自动识别
      const recognitionDelay =
  TARGETS[index].starMap ? 1500 : 350;

locked = time - candidateSince >= recognitionDelay;
    } else {
      candidateIndex = -1;
      candidateSince = time;
    }

    const key = [
      index,
      locked,
      Math.round(focus),
      magnification.toFixed(1),
      index < 0 ? Math.floor(time / 70) : 0
    ].join("|");

    if (key !== last) {
      last = key;

      drawPicture(time);
      drawData(focus, magnification);

      picEl.setAttribute(
        "aria-label",
        locked
          ? TARGETS[index].name
          : index >= 0
            ? "Unresolved object"
            : "Searching"
      );
    }
  };

  // 立即更新一次；之后由原来的镜头动画持续调用
  draw();

})();