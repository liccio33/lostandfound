(() => {
  "use strict";

  const oldButton = document.getElementById("btn-demo");
  if (!oldButton || document.getElementById("mb-score-window")) return;

  // 仍使用原按钮的 ID 和样式，只移除自动填入 DEMO 的监听。
  const button = oldButton.cloneNode(true);
  button.className = "mb-score-icon";
  button.tabIndex = 0;
  button.title = "Music scores";
  button.setAttribute("aria-label", "Music scores");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "mb-score-window");

 button.innerHTML = `
<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
  <defs>
    <mask id="mb-cd-hole" maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">
      <rect width="36" height="36" fill="#fff"/>
      <rect x="19" y="18" width="4" height="4" fill="#000"/>
    </mask>
    <clipPath id="mb-cd-face">
      <path d="M-4-12H4V-11H7V-10H9V-8H10V-6H11V-3H12V3H11V6H10V8H9V10H7V11H4V12H-4V11H-7V10H-9V8H-10V6H-11V3H-12V-3H-11V-6H-10V-8H-9V-10H-7V-11H-4Z"/>
    </clipPath>
  </defs>
  <g mask="url(#mb-cd-hole)">
    <g transform="translate(21 20)">
      <path fill="#555" d="M-4-13H4V-12H7V-11H9V-9H11V-7H12V-4H13V4H12V7H11V9H9V11H7V12H4V13H-4V12H-7V11H-9V9H-11V7H-12V4H-13V-4H-12V-7H-11V-9H-9V-11H-7V-12H-4Z"/>
      <g clip-path="url(#mb-cd-face)">
  <rect
    x="-13" y="-13" width="26" height="26"
    fill="#bcbcbc"
  />

  <path
    fill="#cecece"
    d="M7-12H10L2 0H0Z"
  />

  <path
    fill="#adadad"
    d="M11-8H14V-5L2 1H0Z"
  />

  <path
    fill="#cecece"
    d="M-12 9L0 0L2 1L-7 14Z"
  />
</g>
      <path fill="#888" d="M-3-5H3V-4H4V-3H5V3H4V4H3V5H-3V4H-4V3H-5V-3H-4V-4H-3Z"/>
      <path fill="#393939" d="M-3-4H3V-3H4V3H3V4H-3V3H-4V-3H-3Z"/>
      <rect x="-2" y="-3" width="4" height="6" fill="#777"/>
      <rect x="-3" y="-2" width="6" height="4" fill="#777"/>
    </g>
  </g>
  <g transform="translate(1 0) scale(0.8)">
    <path fill="#535353" d="M8 2H9V3H11V4H13V5H15V7H16V18H15V20H11V19H10V17H11V16H14V9H12V8H10V7H9V15H8V17H4V16H3V13H4V12H7V3H8Z"/>
    <path fill="#777" d="M4 13H7V14H6V15H4Z"/>
    <path fill="#aaa" d="M4 13H5V14H4Z"/>
    <path fill="#777" d="M11 17H14V18H13V19H11Z"/>
    <path fill="#aaa" d="M11 17H12V18H11Z"/>
  </g>
</svg>
`;


  oldButton.replaceWith(button);
  document.body.appendChild(button);

  // 与原音乐盒相同：从上到下、从高音到低音。
  const NOTES = [
    ["D6",1174.66],["C6",1046.5],["A5",880],["G5",783.99],
    ["E5",659.25],["D5",587.33],["C5",523.25],["A4",440],
    ["G4",392],["E4",329.63],["D4",293.66],["C4",261.63]
  ];
  const COLS = 32;
  const STEP_SECONDS = 0.2; // 与原版每秒前进 5 列一致
  const ROW = Object.fromEntries(NOTES.map(([name], index) => [name,index]));

  // [列数（从0开始）, 音名]。这里只存参考谱，不向玩家的 grid 写入。
  const SCORES = [
    {
      title: "Mary Had a Little Lamb",
      notes: [
        [0,"E5"],[2,"D5"],[4,"C5"],[6,"D5"],
        [8,"E5"],[10,"E5"],[12,"E5"],
        [16,"D5"],[18,"D5"],[20,"D5"],
        [24,"E5"],[26,"G5"],[28,"G5"]
      ]
    },
    {
      title: "Amazing Grace",
      notes: [
        [0,"G4"],[2,"C5"],[6,"E5"],[7,"C5"],
        [8,"E5"],[12,"D5"],[14,"C5"],
        [18,"A4"],[20,"G4"]
      ]
    },
    {
      title: "Auld Lang Syne",
      notes: [
        [0,"G4"],[2,"C5"],[5,"C5"],[6,"C5"],
        [8,"E5"],[10,"D5"],[13,"C5"],[14,"D5"],
        [16,"E5"],[18,"D5"],[21,"C5"],[22,"C5"],
        [24,"E5"],[26,"G5"]
      ]
    }
  ];

  const style = document.createElement("style");
  style.textContent = `
    #mb-score-window {
      --u: 1px;
      position: fixed; left: 24px; top: 70px;
      width: min(600px,calc(100vw - 32px));
      height: auto; min-width: 0; min-height: 0;
      max-height: calc(100svh - 32px); z-index: 65;
      display: flex; flex-direction: column;
      padding: 2px; overflow: hidden; resize: none;
      color: #111; background: var(--face,#c0c0c0);
      border-radius: 0; box-sizing: border-box;
      font: 9px/1.8 var(--font,"Press Start 2P",monospace);
    }
    #mb-score-window[hidden] { display: none !important; }
    #mb-score-window * { box-sizing: border-box; }
    #mb-score-window > .win-title {
      height: 18px; min-height: 18px;
      display: flex; align-items: center; gap: 6px;
      padding: 2px 3px; background: #808080; color: #eee;
      font: 8px/1 var(--font,"Press Start 2P",monospace);
      cursor: grab; touch-action: none; user-select: none;
    }
    #mb-score-window .win-name { flex: 1; }
    #mb-score-close {
      width: 16px; height: 14px; min-height: 0; padding: 0;
      color: #111; background: var(--face,#c0c0c0);
      border: 0; box-shadow: var(--raised); cursor: pointer;
      font: 11px/1 monospace;
    }
    #mb-score-window .score-content {
      padding: 14px; overflow: auto; min-height: 0;
      background: #e2e2e2; margin-top: 2px;
      box-shadow: var(--sunken);
    }
    #mb-score-window .score-toolbar {
      display: flex; flex-wrap: wrap; align-items: center;
      gap: 10px; margin-bottom: 12px;
    }
    #mb-score-select {
      flex: 1; min-width: 0; max-width: 100%;
      padding: 8px 4px; color: #111; background: #fff;
      border: 1px solid #808080; border-radius: 0;
      font: inherit;
    }
    #mb-score-listen {
      padding: 8px; border: 0; border-radius: 0;
      background: var(--face,#c0c0c0); color: #111;
      box-shadow: var(--raised); font: inherit; cursor: pointer;
    }
    #mb-score-listen:active { box-shadow: var(--pressed); }
    #mb-score-window .score-subtitle { margin: 0 0 10px; color: #555; font-size: 8px; }
    #mb-score-grid {
      display: block; width: 100%; height: auto;
      background: #000; image-rendering: pixelated;
    }
    #mb-score-window .score-help { margin: 12px 0 0; font-size: 8px; }
    #mb-score-window .score-position { margin: 8px 0 0; color: #555; font-size: 8px; }
    @media(max-width:480px) {
      #mb-score-window { left: 16px; top: 64px; font-size: 8px; }
      #mb-score-window .score-content { padding: 10px; }
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "mb-score-window";
  panel.className = "win";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Music scores");
  panel.innerHTML = `
    <div class="win-title">
      <span class="win-icon" aria-hidden="true"></span>
      <span class="win-name">MUSIC SCORES</span>
      <button id="mb-score-close" type="button" aria-label="Close scores">×</button>
    </div>
    <div class="score-content">
      <div class="score-toolbar">
        <select id="mb-score-select" aria-label="Choose a song"></select>
        <button id="mb-score-listen" type="button">LISTEN</button>
      </div>
      <p class="score-subtitle">OPENING PHRASE / MUSIC BOX ARRANGEMENT</p>
      <canvas id="mb-score-grid" width="417" height="165"
        role="img" aria-label="Reference score"></canvas>
      <p class="score-help">ONE DOT = ONE PIN.<br>SAME ROW, SAME COLUMN.<br>PAUSE THE DRUM TO COPY.</p>
      <p class="score-position" aria-live="off"></p>
    </div>
  `;
  document.body.appendChild(panel);
  panel.addEventListener("keydown", event => {
    if (event.code === "Space") event.stopPropagation();
  });

  const select = panel.querySelector("select");
  const listen = panel.querySelector("#mb-score-listen");
  const close = panel.querySelector("#mb-score-close");
  const canvas = panel.querySelector("canvas");
  const position = panel.querySelector(".score-position");
  const ctx = canvas.getContext("2d");
  SCORES.forEach((score, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = score.title;
    select.appendChild(option);
  });

  let selected = 0;
  let audio = null;
  let master = null;
  let previewTimer = null;
  let previewGeneration = 0;
  const sounding = new Set();

  function drawScore() {
    if (!ctx) return;
    const left = 32, top = 20, cw = 12, rh = 12;
    ctx.fillStyle = "#000";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.font = '8px "Courier New", monospace';
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    NOTES.forEach(([name], row) => {
      ctx.fillStyle = "#ccc";
      ctx.fillText(name, 4, top + row * rh + rh / 2);
      ctx.fillStyle = "#292929";
      ctx.fillRect(left, top + row * rh, cw * COLS, 1);
    });
    for (let col = 0; col <= COLS; col++) {
      ctx.fillStyle = col % 4 === 0 ? "#666" : "#292929";
      ctx.fillRect(left + col * cw, top, 1, NOTES.length * rh);
      if (col < COLS && col % 4 === 0) {
        ctx.fillStyle = "#ccc";
        ctx.fillText(String(col + 1).padStart(2,"0"), left + col * cw + 1, 10);
      }
    }
    ctx.fillStyle = "#666";
    ctx.fillRect(left, top + NOTES.length * rh, cw * COLS, 1);
    ctx.fillStyle = "#fff";
    for (const [col, note] of SCORES[selected].notes) {
      const x = left + col * cw + 4;
      const y = top + ROW[note] * rh + 4;
      ctx.fillRect(x,y,5,5);
    }
    canvas.setAttribute("aria-label", `${SCORES[selected].title}, opening phrase. `
      + SCORES[selected].notes.map(([col,note]) => `Column ${col+1}: ${note}`).join("; "));
  }

  function stopPreview() {
    previewGeneration++;
    clearTimeout(previewTimer);
    for (const item of sounding) {
      try { item.oscillator.stop(); } catch (_) {}
      item.oscillator.disconnect();
      item.gain.disconnect();
    }
    sounding.clear();
    listen.textContent = "LISTEN";
  }

  // 仅供试听的音源，不调用 musicbox.pluck，不写入 grid 或检查进度。
  async function playPreview() {
    if (listen.textContent === "STOP") { stopPreview(); return; }
    stopPreview();
    const generation = previewGeneration;
    try {
      if (!audio) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audio = new AudioContext();
        master = audio.createGain();
        master.gain.value = 0.05;
        master.connect(audio.destination);
      }
      if (audio.state === "suspended") await audio.resume();
      if (generation !== previewGeneration || panel.hidden) return;
      const start = audio.currentTime + 0.05;
      const notes = SCORES[selected].notes;
      for (const [col,note] of notes) {
        const at = start + col * STEP_SECONDS;
        const frequency = NOTES[ROW[note]][1];
        for (const [multiple,volume,duration] of [[1,.5,1.7],[2.76,.18,.7],[5.4,.07,.35],[8.9,.03,.2]]) {
          const oscillator = audio.createOscillator();
          const gain = audio.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency * multiple;
          gain.gain.setValueAtTime(.0001,at);
          gain.gain.exponentialRampToValueAtTime(volume,at+.004);
          gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
          oscillator.connect(gain);
          gain.connect(master);
          const item = {oscillator,gain};
          sounding.add(item);
          oscillator.onended = () => {
            sounding.delete(item);
            oscillator.disconnect(); gain.disconnect();
          };
          oscillator.start(at);
          oscillator.stop(at+duration+.05);
        }
      }
      listen.textContent = "STOP";
      const last = Math.max(...notes.map(([col]) => col));
      previewTimer = setTimeout(stopPreview, (last * STEP_SECONDS + 1.9) * 1000);
    } catch (error) {
      stopPreview();
      console.warn("Score preview unavailable:",error);
    }
  }

  button.addEventListener("click", () => {
    panel.hidden = false;
    button.hidden = true;
    button.setAttribute("aria-expanded", "true");
    drawScore();
  });

  close.addEventListener("click", () => {
    panel.hidden = true;
    button.hidden = false;
    button.setAttribute("aria-expanded", "false");
    stopPreview();
    button.focus({ preventScroll: true });
  });
  select.addEventListener("change", () => {
    stopPreview(); selected = Number(select.value); drawScore();
  });
  listen.addEventListener("click",playPreview);

  // 标题栏可拖动，玩家可以把参考谱移到滚筒旁边。
  const bar = panel.querySelector(".win-title");
  let drag = null;
  bar.addEventListener("pointerdown", event => {
    if (event.target.closest("button") || event.button !== 0) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect();
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY, left:rect.left, top:rect.top };
    bar.setPointerCapture(event.pointerId);
  });
  bar.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    panel.style.left = Math.max(0,Math.min(innerWidth-panel.offsetWidth,drag.left+event.clientX-drag.x))+"px";
    panel.style.top = Math.max(0,Math.min(innerHeight-panel.offsetHeight,drag.top+event.clientY-drag.y))+"px";
  });
  function endDrag() { drag = null; }
  bar.addEventListener("pointerup",endDrag);
  bar.addEventListener("pointercancel",endDrag);

  const readingTimer = setInterval(() => {
    if (panel.hidden) return;
    const state = window.musicbox?.state?.();
    if (!state) return;
    const col = ((Math.floor(state.pos)%COLS)+COLS)%COLS;
    const value = `DRUM POSITION ${String(col+1).padStart(2,"0")} / 32`;
    if (position.textContent !== value) position.textContent = value;
  },150);

  window.addEventListener("pagehide", () => {
    stopPreview(); clearInterval(readingTimer);
  });
  drawScore();
})();