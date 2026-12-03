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
    { name: "SATURN",    type: "GAS GIANT",     dist: "9.6 AU",    mag: "+0.7",  temp: "134 K", ra: "22H 40M", dec: "-10 05", pic: drawSaturn },
    { name: "ANDROMEDA", type: "SPIRAL GALAXY", dist: "2.5 MLY",   mag: "+3.4",  temp: "---",   ra: "00H 43M", dec: "+41 16", pic: drawGalaxy },
    { name: "MOON",      type: "SATELLITE",     dist: "384400 KM", mag: "-12.7", temp: "220 K", ra: "--",      dec: "--",     pic: drawMoon },
  ];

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

  function text(ctx, str, x, y, color) {
    ctx.fillStyle = color;
    for (const ch of String(str)) {
      if (ch === " ") { x += 3; continue; }
      if (NARROW[ch]) {
        [...NARROW[ch]].forEach((b, j) => { if (b === "1") ctx.fillRect(x, y + j, 1, 1); });
        x += 2; continue;
      }
      const g = FONT[ch] || FONT["-"];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === "1") ctx.fillRect(x + i, y + j, 1, 1);
      x += 4;
    }
    return x;
  }
  const textWidth = (str) => [...String(str)].reduce((w, ch) => w + (ch === " " ? 3 : NARROW[ch] ? 2 : 4), 0) - 1;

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

  const pictures = TARGETS.map((t) => {
    const c = document.createElement("canvas");
    c.width = c.height = PIC;
    const g = c.getContext("2d"), img = g.createImageData(PIC, PIC);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;                   // 底色黑
    t.pic((x, y, v) => { if (x >= 0 && y >= 0 && x < PIC && y < PIC) { const p = (y * PIC + x) * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = v; } });
    g.putImageData(img, 0, 0);
    return c;
  });

  /* ---------- 两个窗口 ---------- */
  const picEl = document.getElementById("picture"), dataEl = document.getElementById("data");
  const picCtx = picEl.getContext("2d"), dataCtx = dataEl.getContext("2d");
  let index = 0, pressed = null, last = "";

  const BTN_L = { x: 3, y: 88, w: 14, h: 9 }, BTN_R = { x: 49, y: 88, w: 14, h: 9 };

  function drawPicture() {
    const ctx = picCtx, t = TARGETS[index];
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, PW, PH);
    bevel(ctx, 2, 2, 62, 62, false, 0);                       // 图片的凹陷边框
    ctx.drawImage(pictures[index], 3, 3);
    text(ctx, t.name, 2, 68, gray(230));
    text(ctx, t.type, 2, 75, gray(150));
    ctx.fillStyle = gray(40); ctx.fillRect(2, 83, 62, 1);
    for (const [b, dir] of [[BTN_L, -1], [BTN_R, 1]]) {       // 上一张 / 下一张
      const down = pressed === (dir < 0 ? "L" : "R");
      bevel(ctx, b.x, b.y + (down ? 1 : 0), b.w, b.h, !down);
      arrow(ctx, dir < 0 ? b.x + 4 : b.x + b.w - 7, b.y + 2 + (down ? 1 : 0), dir, "#0a0a0a");
    }
    const n = `${index + 1}/${TARGETS.length}`;
    text(ctx, n, Math.round((PW - textWidth(n)) / 2), 90, gray(192));
    text(ctx, "ARCHIVE", 2, 112, gray(90));
  }

  function meter(ctx, label, value, frac, y) {
    text(ctx, label, 2, y, gray(150));
    text(ctx, value, 64 - textWidth(value), y, gray(230));
    bevel(ctx, 2, y + 6, 62, 6, false, 0);
    const fill = Math.round(60 * Math.max(0, Math.min(1, frac)));
    for (let i = 0; i < fill; i++) { ctx.fillStyle = gray(223); ctx.fillRect(3 + i, y + 7, 1, 3); ctx.fillStyle = gray(160); ctx.fillRect(3 + i, y + 10, 1, 1); }
  }

  function drawData(focus, mag, reveal) {
    const ctx = dataCtx, t = TARGETS[index];
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, PW, PH);
    let y = 3;
    for (const [k, v] of [["TARGET", t.name], ["TYPE", t.type], ["DIST", t.dist], ["MAG", t.mag], ["TEMP", t.temp]]) {
      text(ctx, k, 2, y, gray(150));
      text(ctx, v, 2, y + 6, gray(230));
      ctx.fillStyle = gray(40); ctx.fillRect(2, y + 12, 62, 1);
      y += 14;
    }
    text(ctx, "RA", 2, y, gray(150));  text(ctx, t.ra, 18, y, gray(230));
    text(ctx, "DEC", 2, y + 7, gray(150)); text(ctx, t.dec, 18, y + 7, gray(230));
    ctx.fillStyle = gray(40); ctx.fillRect(2, y + 14, 62, 1);

    meter(ctx, "FOCUS", `${Math.round(focus)}%`, focus / 100, 88);
    const zoomFrac = (Math.log(mag) - Math.log(0.6)) / (Math.log(2.5) - Math.log(0.6));
    meter(ctx, "ZOOM", `X${mag.toFixed(1)}`, zoomFrac, 104);
    const state = reveal > 0.6 ? "LOCKED" : reveal > 0.05 ? "ALIGNING" : "SEARCHING";
    text(ctx, "AIM", 2, 122, gray(150));
    text(ctx, state, 18, 122, gray(reveal > 0.6 ? 255 : 190));
  }

  /* ---------- 交互：点左右小箭头换天体 ---------- */
  const hit = (b, x, y) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h + 1;
  const toPx = (e) => { const r = picEl.getBoundingClientRect(); return [((e.clientX - r.left) * PW) / r.width, ((e.clientY - r.top) * PH) / r.height]; };

  function select(i) {
    index = (i + TARGETS.length) % TARGETS.length;
    picEl.setAttribute("aria-label", `${TARGETS[index].name}, ${TARGETS[index].type}`);
    last = "";
  }
  picEl.addEventListener("pointerdown", (e) => {
    const [x, y] = toPx(e);
    if (hit(BTN_L, x, y)) { pressed = "L"; select(index - 1); }
    else if (hit(BTN_R, x, y)) { pressed = "R"; select(index + 1); }
    else return;
    e.preventDefault();
    picEl.setPointerCapture(e.pointerId);
    last = "";
  });
  const release = () => { if (pressed) { pressed = null; last = ""; } };
  picEl.addEventListener("pointerup", release);
  picEl.addEventListener("pointercancel", release);
  document.addEventListener("keydown", (e) => {                 // 键盘：[ 和 ] 也能换
    if (e.key === "[") select(index - 1);
    if (e.key === "]") select(index + 1);
  });

  /* ---------- 每一帧看看读数有没有变，变了才重画 ---------- */
  function frame() {
    const focus = typeof lastFocus === "number" ? lastFocus : 0;
    const mag = typeof magnification === "number" ? magnification : 1;
    const reveal = typeof lastReveal === "number" ? lastReveal : 0;
    const key = [index, pressed, Math.round(focus), mag.toFixed(1), reveal > 0.6 ? 2 : reveal > 0.05 ? 1 : 0].join("|");
    if (key !== last) {
      last = key;
      drawPicture();
      drawData(focus, mag, reveal);
    }
    requestAnimationFrame(frame);
  }
  select(0);
  frame();

  window.panels = { select, count: TARGETS.length, current: () => index };
})();