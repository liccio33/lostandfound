const view = document.getElementById("view");
const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");

// ---------- 对焦环设置 ----------
const RING_BLOCK = 3;           // 1 块 = 3 个画布像素 = 页面上的 1 格，所以环的像素永远是整数倍

// 顺序是：[外层厚度, 内层厚度]，单位是像素块
const RING_THICKNESSES = [6, 6];
const RING_COUNT = RING_THICKNESSES.length;
const RING_GAP_BLOCKS = 1;

// 固定最内层的内缘位置
const INNERMOST_INSET_BLOCKS = 13;

const TICK_DEG = 6;
const TICK_LONG_EVERY = 5;
const FULL_TURN = Math.PI * 2;

// 计算每一层环的内外半径
function getRingBounds(radius, ringIndex, blockSize = RING_BLOCK) {
  const innerRingInner =
    radius - INNERMOST_INSET_BLOCKS * blockSize;

  // 内层环固定在最内侧
  if (ringIndex === RING_COUNT - 1) {
    const inner = innerRingInner;
    const outer =
      inner + RING_THICKNESSES[ringIndex] * blockSize;

    return { inner, outer };
  }

  // 外层环从内层环向外扩展
  let inner = innerRingInner;

  for (let i = RING_COUNT - 1; i > ringIndex; i--) {
    inner +=
      (RING_THICKNESSES[i] + RING_GAP_BLOCKS) * blockSize;
  }

  const outer =
    inner + RING_THICKNESSES[ringIndex] * blockSize;

  return { inner, outer };
}

function getInnermostRadius(radius) {
  return getRingBounds(radius, RING_COUNT - 1).inner;
}

// ================= 两层灰色胶圈（带刻度）=================
// 圈的位置、大小、转动逻辑都没变，只是画法换了：
//   灰色的圈面 + 一圈细细的高光线和阴影线（光从左上方来），和手机、八音盒的窗口是同一种画法
//   内层：完整的刻度；外层：只有少数长刻度，加一排细密的防滑小点
//   刻度是"刻进去"的：深色的槽，右下边有一条亮边
const LIGHT_X = -Math.SQRT1_2;   // 光的方向（指向左上）
const LIGHT_Y = -Math.SQRT1_2;
const GRIP_DEG = 3;              // 外层防滑小点的间距（度）

const ringN = Math.round(canvas.width / RING_BLOCK);
const ringCanvas = document.createElement("canvas");
ringCanvas.width = ringCanvas.height = ringN;
const ringCtx = ringCanvas.getContext("2d");
const ringImage = ringCtx.createImageData(ringN, ringN);

// 每个像素块只要算一次的信息
const ringCells = (() => {
  const n = ringN, center = n / 2, radius = n * 0.49;
  const bounds = Array.from({ length: RING_COUNT }, (_, i) => getRingBounds(radius, i, 1));
  const innerEdge = bounds[RING_COUNT - 1].inner, outerEdge = bounds[0].outer;
  const cells = new Array(n * n);

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - center, dy = y + 0.5 - center;
      const d = Math.hypot(dx, dy);
      const cell = {
        ring: -1, kind: 0, d, theta: Math.atan2(dy, dx),
        lit: (dx * LIGHT_X + dy * LIGHT_Y) / (d || 1), inner: 0, outer: 0
      };

      for (let i = 0; i < RING_COUNT; i++) {
        if (d >= bounds[i].inner && d <= bounds[i].outer) {
          cell.ring = i; cell.inner = bounds[i].inner; cell.outer = bounds[i].outer;
        }
      }

      if (cell.ring === -1) {
        if (d < innerEdge && d >= innerEdge - 1) cell.kind = 3;                              // 玻璃边上一圈黑
        else if (RING_COUNT > 1 && d > bounds[RING_COUNT - 1].outer && d < bounds[0].inner) cell.kind = 1;   // 缝
        else if (d > outerEdge && d <= outerEdge + 1) cell.kind = 2;                         // 外描边
      }
      cells[y * n + x] = cell;
    }
  }
  return cells;
})();

const mod30 = (k) => ((k % TICK_LONG_EVERY) + TICK_LONG_EVERY) % TICK_LONG_EVERY;
let ringKey = "";

// 按两个环当前的角度，把整个灰色双环画到 ringCanvas 上（角度没变就不重画）
function renderRings() {
  const key = ringAngles.map((a) => a.toFixed(4)).join();
  if (key === ringKey) return;
  ringKey = key;

  const n = ringN, data = ringImage.data;
  const tickRad = (TICK_DEG * Math.PI) / 180;

  // 第一步：哪些块是"刻进去的刻度"
  const tick = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const c = ringCells[i];
    if (c.ring === -1) continue;
    const isInner = c.ring === RING_COUNT - 1;
    const pos = (c.theta - ringAngles[c.ring] + Math.PI / 2) / tickRad;     // 0 号刻度在正上方
    const k = Math.round(pos);
    const arc = Math.abs(pos - k) * tickRad * c.d;                          // 离刻度中心几个块远
    const isLong = mod30(k) === 0;
    if (!isInner && !isLong) continue;                                      // 外层只刻长刻度
    const length = isLong ? (isInner ? 3 : 2) : 2;
    const from = isInner ? c.d - c.inner : c.outer - c.d;                   // 内层从里往外刻，外层从外往里刻
    if (arc <= 0.5 && from >= 1.1 && from <= length + 1.1) tick[i] = 1;
  }

  // 第二步：逐块上色
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x, c = ringCells[i], p = i * 4;
      let g = -1;                                                           // -1 表示透明

      if (c.ring !== -1) {
        const eOut = c.outer - c.d, eIn = c.d - c.inner;
        const bright = c.lit > 0.25, dark = c.lit < -0.25;
        if (eOut < 1) g = bright ? 255 : dark ? 128 : 223;                  // 外缘：朝光的一侧亮，背光的一侧暗
        else if (eIn < 1) g = bright ? 128 : dark ? 255 : 223;              // 内缘：和外缘相反
        else {
          g = 192;                                                          // 圈面
          if (c.ring === 0) {                                               // 外层：中间一排细密的小点
            const mid = (c.inner + c.outer) / 2;
            if (Math.abs(c.d - mid) < 1) {
              const kk = (((c.theta - ringAngles[0]) * 180) / Math.PI / GRIP_DEG);
              if (Math.abs(kk - Math.round(kk)) < 0.18) g = 150;
            }
          }
        }
        if (tick[i]) g = 96;
        else if (g === 192 || g === 150) {                                  // 刻度右下边的亮边
          const ux = x - 1, uy = y - 1;
          if (ux >= 0 && uy >= 0 && tick[uy * n + ux]) g = 255;
        }
      } else if (c.kind === 3) g = 6;
      else if (c.kind === 1) g = 8;
      else if (c.kind === 2) g = 10;

      if (g < 0) { data[p + 3] = 0; continue; }
      data[p] = data[p + 1] = data[p + 2] = g;
      data[p + 3] = 255;
    }
  }
  ringCtx.putImageData(ringImage, 0, 0);
}

// 两个刻度环可以连续旋转；zoomTarget 是当前倍率下的最佳对焦位置
let zoomTarget = 0.15;
const ringAngles = Array(RING_COUNT).fill(0);

let magnification = 1;
let lastFocus = 0;        // 最近一次画面的清晰度（0~100）
let lastReveal = 0;       // 最近一次画面里星图出现的程度（0~1）
let cameraX = 0;
let cameraY = 0;
let seed = 82931;

function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

/* ================= 有纵深的像素星空 ================= */

const telescopeStarLayers = [
  // 远处：小、密，缩放和移动幅度较小
  {
    depth: 0.22,
    zoomPower: 0.18,
    cell: 0.20,
    chance: 0.58,
    brightness: 0.40,
    pixel: 1.5,
    seed: 17
  },

  // 中间层
  {
    depth: 0.55,
    zoomPower: 0.48,
    cell: 0.29,
    chance: 0.55,
    brightness: 0.65,
    pixel: 2,
    seed: 53
  },

  // 近处：较亮，移动和缩放更明显
  {
    depth: 1,
    zoomPower: 0.85,
    cell: 0.44,
    chance: 0.42,
    brightness: 0.95,
    pixel: 3,
    seed: 97
  }
];

/* 每个位置生成固定的星星，不会每帧随机闪换 */
function telescopeStarHash(x, y, seed) {
  let value =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(seed, 1442695041);

  value = Math.imul(value ^ (value >>> 13), 1274126177);

  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function drawTelescopeStarfield(center, radius, focus, time) {
  ctx.save();

  // 保持像素清晰，清晰度通过亮度表现
  ctx.filter = "none";
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#fff";

  for (const layer of telescopeStarLayers) {
    const layerScale =
      radius * 0.9 *
      Math.pow(magnification, layer.zoomPower);

    const viewX = cameraX * layer.depth;
    const viewY = cameraY * layer.depth;

    const reach = radius / layerScale + layer.cell;

    const minX = Math.floor((viewX - reach) / layer.cell);
    const maxX = Math.ceil((viewX + reach) / layer.cell);
    const minY = Math.floor((viewY - reach) / layer.cell);
    const maxY = Math.ceil((viewY + reach) / layer.cell);

    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const exists = telescopeStarHash(gx, gy, layer.seed);

        if (exists > layer.chance) continue;

        const offsetX =
          telescopeStarHash(gx, gy, layer.seed + 1);

        const offsetY =
          telescopeStarHash(gx, gy, layer.seed + 2);

        const worldX = (gx + offsetX) * layer.cell;
        const worldY = (gy + offsetY) * layer.cell;

        const x = center + (worldX - viewX) * layerScale;
        const y = center + (worldY - viewY) * layerScale;

        const variation =
          telescopeStarHash(gx, gy, layer.seed + 3);

        const phase =
          telescopeStarHash(gx, gy, layer.seed + 4) *
          Math.PI * 2;

        // 轻微呼吸，不做强烈闪烁
// 每颗星以不同速度闪烁
const speed =
  1.2 + telescopeStarHash(gx, gy, layer.seed + 5) * 1.8;

const wave =
  0.5 + 0.5 * Math.sin(time * speed + phase);

const twinkle =
  0.18 + 0.82 * wave * wave;

        ctx.globalAlpha =
          layer.brightness *
          (0.55 + variation * 0.45) *
          (0.65 + focus / 100 * 0.35) *
          twinkle;

        ctx.fillRect(
          Math.round(x),
          Math.round(y),
          layer.pixel,
          layer.pixel
        );
      }
    }
  }

  ctx.restore();
}

/* 私人星图：一个小房子 */
const PERSONAL_STAR_MAP = {
  x: 0,
  y: -0.8,

  points: [
    [-0.28, -0.04], // 0 左屋檐
    [0, -0.30],    // 1 屋顶
    [0.28, -0.04], // 2 右屋檐
    [0.22, 0.25],  // 3 右下角
    [-0.22, 0.25], // 4 左下角

    [-0.06, 0.25], // 5 门左下
    [-0.06, 0.08], // 6 门左上
    [0.06, 0.08],  // 7 门右上
    [0.06, 0.25],  // 8 门右下

    [0.43, -0.30]  // 9 房子旁的一颗星
  ],

  links: [
    [0, 1], [1, 2],
    [2, 3], [3, 4], [4, 0],
    [0, 2],
    [5, 6], [6, 7], [7, 8]
  ]
};

const constellation = PERSONAL_STAR_MAP.points.map(([x, y]) => [
  x + PERSONAL_STAR_MAP.x,
  y + PERSONAL_STAR_MAP.y
]);

const connections = PERSONAL_STAR_MAP.links;

let homeMapReveal = 0;
let homeMapLastTime = performance.now();

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

// 根据两个刻度环的位置计算当前清晰度
function getFocusLevel() {
  const totalAngle = ringAngles.reduce((sum, angle) => sum + angle, 0);
  const ringPosition = ((totalAngle / FULL_TURN) % 1 + 1) % 1;
  const phase = (ringPosition - zoomTarget) * FULL_TURN;

  // 整圈转动过程中，清晰度连续渐变
  return 22 + 78 * (1 + Math.cos(phase)) / 2;
}

// 固定在顶部的指示三角：左边亮、右边暗，指着当前读数
function drawIndicator(center, radius) {
  const { outer } = getRingBounds(radius, RING_COUNT - 1);       // 内层环的外缘
  const block = RING_BLOCK;
  const top = Math.floor((center - outer) / block) * block + 3 * block;

  const rows = [9, 7, 5, 3, 1];
  const outline = [11, 11, 9, 7, 5, 3];

  // 先画一圈深色描边
  ctx.fillStyle = "#0a0a0a";
  outline.forEach((width, index) => {
    ctx.fillRect(center - (width * block) / 2, top - block + index * block, width * block, block);
  });

  // 再画三角：左半边白、中线浅灰、右半边深灰
  rows.forEach((width, index) => {
    const half = Math.floor(width / 2);
    const y = top + index * block;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(center - half * block, y, half * block, block);
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(center, y, block, block);
    ctx.fillStyle = "#808080";
    ctx.fillRect(center + block, y, half * block, block);
  });
}

function draw() {
  const time = performance.now() / 1000;
  const size = canvas.width;
  const center = size / 2;
  const radius = size * 0.49;
  const innerRadius = getInnermostRadius(radius);
  const scale = radius * 0.9 * magnification;
  const focus = getFocusLevel();

  ctx.clearRect(0, 0, size, size);

  // 圆形镜头视野
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, innerRadius + 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = "#070808";
  ctx.fillRect(0, 0, size, size);

  // 星星随焦距逐渐变清晰
  drawTelescopeStarfield(center, radius, focus, time);

/* ================= 私人星图 ================= */

const mapX =
  center + (PERSONAL_STAR_MAP.x - cameraX) * scale;

const mapY =
  center + (PERSONAL_STAR_MAP.y - cameraY) * scale;

const mapDistance = Math.hypot(
  mapX - center,
  mapY - center
);

const now = performance.now();

const deltaSeconds = Math.min(
  0.1,
  Math.max(0, (now - homeMapLastTime) / 1000)
);

homeMapLastTime = now;

const lookingAtMap =
  mapDistance < innerRadius * 0.42 &&
  focus >= 75;

// 对准后慢慢显现；移开后逐渐消退
homeMapReveal = Math.max(
  0,
  Math.min(
    1,
    homeMapReveal +
      deltaSeconds * (lookingAtMap ? 0.7 : -1.2)
  )
);

lastFocus = focus;
lastReveal = homeMapReveal;

ctx.save();

ctx.filter = "none";
ctx.setLineDash([]);

/* 星星始终存在，尚未连线时只是普通星点 */
ctx.fillStyle = "#fff";

constellation.forEach(([x, y], i) => {
  const px = center + (x - cameraX) * scale;
  const py = center + (y - cameraY) * scale;

  const twinkle =
    0.68 + 0.32 * Math.sin(time * 1.5 + i * 2.3);

  ctx.globalAlpha =
    (0.45 + homeMapReveal * 0.55) * twinkle;

  ctx.fillRect(
    Math.round(px - 1),
    Math.round(py - 1),
    3,
    3
  );
});

/* 连线依次生长，用整数像素绘制 */
const lineProgress = homeMapReveal * connections.length;

connections.forEach(([a, b], i) => {
  const progress = Math.max(
    0,
    Math.min(1, lineProgress - i)
  );

  if (progress <= 0) return;

  const ax =
    center + (constellation[a][0] - cameraX) * scale;

  const ay =
    center + (constellation[a][1] - cameraY) * scale;

  const bx =
    center + (constellation[b][0] - cameraX) * scale;

  const by =
    center + (constellation[b][1] - cameraY) * scale;

  const steps = Math.max(
    1,
    Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))
  );

  ctx.globalAlpha = 0.48;
  ctx.fillStyle = "#fff";

  for (let step = 0; step <= steps * progress; step++) {
    const t = step / steps;

    ctx.fillRect(
      Math.round(ax + (bx - ax) * t),
      Math.round(ay + (by - ay) * t),
      1,
      1
    );
  }
});

ctx.restore();

ctx.filter = "none";
ctx.globalAlpha = 1;

  // 镜头边缘暗角
  const vignette = ctx.createRadialGradient(
    center,
    center,
    innerRadius * 0.62,
    center,
    center,
    innerRadius
  );

  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,.78)");

  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  // 玻璃上左上方的两道淡淡的弧形反光（一小块一小块地画，保持像素风格）
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  for (const [r, from, to] of [[0.9, -170, -110], [0.9, -100, -91], [0.8, -158, -134]]) {
    for (let deg = from; deg <= to; deg += 0.7) {
      const a = (deg * Math.PI) / 180;
      const gx = Math.round((center + innerRadius * r * Math.cos(a)) / RING_BLOCK) * RING_BLOCK;
      const gy = Math.round((center + innerRadius * r * Math.sin(a)) / RING_BLOCK) * RING_BLOCK;
      ctx.fillRect(gx, gy, RING_BLOCK, RING_BLOCK);
    }
  }
  ctx.restore();

  // 画两层灰色圆环（刻度、防滑小点都已经画在环上了）
  renderRings();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ringCanvas, 0, 0, canvas.width, canvas.height);

  // 固定指示三角形
  drawIndicator(center, radius);
}

// ---------- 放大缩小 ----------
function setMagnification(value) {
  const nextMagnification = Math.max(0.3, Math.min(3.5, value));
  const zoomChange = Math.log(nextMagnification / magnification);

  // 改变倍率会移动最佳对焦位置，需要再转动刻度环重新对焦
  zoomTarget = ((zoomTarget + zoomChange * 0.5) % 1 + 1) % 1;
  magnification = nextMagnification;




  draw();
}

// ---------- 无限旋转对焦环 ----------
function rotateRing(ringIndex, delta) {
  ringAngles[ringIndex] =
    ((ringAngles[ringIndex] + delta) % FULL_TURN + FULL_TURN) % FULL_TURN;

  draw();
}

// 判断鼠标位于哪一层对焦环上
function getRingIndex(event) {
  const rect = view.getBoundingClientRect();
  const dx = (event.clientX - rect.left) / rect.width - 0.5;
  const dy = (event.clientY - rect.top) / rect.height - 0.5;

  const distance = Math.hypot(
    dx * canvas.width,
    dy * canvas.height
  );

  for (let ringIndex = 0; ringIndex < RING_COUNT; ringIndex++) {
    const { inner, outer } = getRingBounds(
      canvas.width * 0.49,
      ringIndex
    );

    if (distance >= inner && distance <= outer) {
      return ringIndex;
    }
  }

  return -1;
}

// 鼠标相对镜头中心的角度
function pointerAngle(event) {
  const rect = view.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  return Math.atan2(
    event.clientY - centerY,
    event.clientX - centerX
  );
}

let ringDrag = null;
let panStart = null;

// ---------- 鼠标和触控操作 ----------
const pointers = new Map();
let pinchStart = null;

function pointerDistance() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

view.addEventListener("pointerdown", (event) => {
  const ringIndex = getRingIndex(event);

  // 拖动圆环：转动对应刻度环
  if (ringIndex !== -1) {
    ringDrag = {
      id: event.pointerId,
      index: ringIndex,
      last: pointerAngle(event)
    };

    view.setPointerCapture(event.pointerId);
    view.style.cursor = "grabbing";
    return;
  }

  pointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  });

  view.setPointerCapture(event.pointerId);

  // 单指或鼠标拖动：准备平移星空
  if (pointers.size === 1) {
    panStart = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      cameraX,
      cameraY
    };
  }

  // 双指：准备捏合缩放
  if (pointers.size === 2) {
    panStart = null;
    pinchStart = {
      dist: pointerDistance() || 1,
      mag: magnification
    };
  }
});

function releasePointer(event) {
  if (ringDrag && event.pointerId === ringDrag.id) {
    ringDrag = null;
    view.style.cursor =
      getRingIndex(event) !== -1 ? "grab" : "crosshair";
    return;
  }

  pointers.delete(event.pointerId);

  if (panStart && event.pointerId === panStart.id) {
    panStart = null;
  }

  pinchStart = null;

  if (pointers.size === 0) {
    view.style.cursor =
      getRingIndex(event) !== -1 ? "grab" : "crosshair";
  }

  // 双指缩放结束后，剩下的一根手指可以继续拖动
  if (pointers.size === 1) {
    const [id, pointer] = pointers.entries().next().value;

    panStart = {
      id,
      x: pointer.x,
      y: pointer.y,
      cameraX,
      cameraY
    };
  }
}

view.addEventListener("pointerup", releasePointer);
view.addEventListener("pointercancel", releasePointer);

view.addEventListener("pointermove", (event) => {
  // 拖动圆环：旋转对应的那一层
  if (ringDrag && event.pointerId === ringDrag.id) {
    const angle = pointerAngle(event);
    let difference = angle - ringDrag.last;

    if (difference > Math.PI) difference -= Math.PI * 2;
    if (difference < -Math.PI) difference += Math.PI * 2;

    ringDrag.last = angle;
    rotateRing(ringDrag.index, difference);
    return;
  }

  if (pointers.has(event.pointerId)) {
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });
  }

  // 双指捏合缩放
  if (pointers.size === 2 && pinchStart) {
    setMagnification(
      pinchStart.mag * pointerDistance() / pinchStart.dist
    );
    return;
  }

  // 只有按住拖动时才平移星空；单纯移动鼠标不改变视野
  if (panStart && event.pointerId === panStart.id && pointers.size === 1) {
    const rect = view.getBoundingClientRect();
    const pixelsPerUnit = canvas.width * 0.49 * 0.9 * magnification;
    const dx =
      (event.clientX - panStart.x) * (canvas.width / rect.width);
    const dy =
      (event.clientY - panStart.y) * (canvas.height / rect.height);

    cameraX = panStart.cameraX - dx / pixelsPerUnit;
    cameraY = panStart.cameraY - dy / pixelsPerUnit;

    view.style.cursor = "grabbing";
    draw();
    return;
  }

  view.style.cursor =
    getRingIndex(event) !== -1 ? "grab" : "crosshair";
});

// ---------- WASD / 方向键移动视野 ----------
const KEY_STEP = 0.08;

const keyDirections = {
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1]
};

window.addEventListener("keydown", (event) => {
  const direction = keyDirections[event.code];
  if (!direction) return;

  event.preventDefault();

  cameraX += (direction[0] * KEY_STEP) / magnification;
  cameraY += (direction[1] * KEY_STEP) / magnification;

  draw();
});

// 滚轮缩放
view.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();

    const speed = event.ctrlKey ? 0.01 : 0.002;
    setMagnification(
      magnification * Math.exp(-event.deltaY * speed)
    );
  },
  { passive: false }
);



function animateStars() {
  draw();
  requestAnimationFrame(animateStars);
}

animateStars();

// ================= 拖动两侧窗口 =================

let telescopeWindowZ = 20;

document.querySelectorAll(".win").forEach(win => {
  const titleBar = win.querySelector(".win-title");
  if (!titleBar) return;

  let drag = null;

  titleBar.style.cursor = "grab";
  titleBar.style.touchAction = "none";

  titleBar.addEventListener("pointerdown", event => {
    // 点击标题栏按钮时不拖动
    if (event.target.closest("button")) return;
    if (event.button !== 0) return;

    const parentRect = win.offsetParent.getBoundingClientRect();
    const rect = win.getBoundingClientRect();

    drag = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      left: rect.left - parentRect.left,
      top: rect.top - parentRect.top
    };

    win.style.zIndex = String(++telescopeWindowZ);

    titleBar.style.cursor = "grabbing";
    titleBar.setPointerCapture(event.pointerId);

    event.preventDefault();
  });

  titleBar.addEventListener("pointermove", event => {
    if (!drag) return;

    win.style.left =
      `${drag.left + event.clientX - drag.pointerX}px`;

    win.style.top =
      `${drag.top + event.clientY - drag.pointerY}px`;
  });

  function stopDragging(event) {
    drag = null;
    titleBar.style.cursor = "grab";

    if (titleBar.hasPointerCapture(event.pointerId)) {
      titleBar.releasePointerCapture(event.pointerId);
    }
  }

  titleBar.addEventListener("pointerup", stopDragging);
  titleBar.addEventListener("pointercancel", stopDragging);
});

// ================= 图标打开 / 关闭窗口 =================

(() => {
  function initPanelIcons() {
    function connectPanel(buttonId, selector) {
      const button = document.getElementById(buttonId);
      const panel = document.querySelector(selector);

      if (!button || !panel) {
        console.error("找不到图标或窗口：", buttonId, selector);
        return;
      }

      const closeButton = panel.querySelector(".win-btn.close");

      // 初始显示图标，隐藏窗口
// 初始打开窗口，隐藏图标
panel.hidden = false;
panel.classList.add("is-open");
panel.style.display = "flex";

button.hidden = true;
button.setAttribute("aria-expanded", "true");

      button.addEventListener("click", () => {
        panel.hidden = false;
        panel.classList.add("is-open");
        panel.style.display = "flex";

        // 自动放到其他窗口前面，不依赖拖动代码的变量
        const highestZ = Math.max(
          20,
          ...Array.from(document.querySelectorAll(".win"), win =>
            Number.parseInt(getComputedStyle(win).zIndex, 10) || 0
          )
        );

        panel.style.zIndex = String(highestZ + 1);

        button.hidden = true;
        button.setAttribute("aria-expanded", "true");
      });

      closeButton?.addEventListener("click", () => {
        panel.style.display = "none";
        panel.classList.remove("is-open");

        button.hidden = false;
        button.setAttribute("aria-expanded", "false");
      });
    }

    connectPanel("picture-toggle", ".panel-left");
    connectPanel("data-toggle", ".panel-right");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPanelIcons);
  } else {
    initPanelIcons();
  }
})();

// 根据图片窗口内容区的宽高，切换排版。
{
  const pictureWindow = document.querySelector(".win.panel-left");
  const body = pictureWindow?.querySelector(".win-body");

  if (pictureWindow && body) {
    const observer = new ResizeObserver(() => {
      const { width, height } = body.getBoundingClientRect();

      // 窗口收起时不改变排版。
      if (width <= 0 || height <= 0) return;

      pictureWindow.classList.toggle(
        "is-landscape",
        width > height
      );
    });

    observer.observe(body);
  }
}