// 可调参数
const PIXEL_CSS = 2;
const LOOP_SECONDS = 90;
const SEED = 20261031;
const SHOOTING_STARS = 3;

// 鼠标互动参数
const MOUSE_RADIUS = 23;
const MOUSE_STRENGTH = 10;
const RETURN_SPEED = 0.18;

const LAYERS = [
  { k: 1, size: 1, per: 320, twinkle: 0.30 },
  { k: 2, size: 1, per: 640, twinkle: 0.30 },
  { k: 4, size: 2, per: 3200, twinkle: 0.60, sparkle: true },
];

const canvas = document.querySelector("#sky");
const ctx = canvas.getContext("2d");
const windowFrame = document.querySelector("#window-frame");

let W;
let H;
let stars;
let hazeTile;
let shooters;

const pointer = { x: -1000, y: -1000 };

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;

    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function updatePointer(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();

  pointer.x = ((clientX - rect.left) / rect.width) * W;
  pointer.y = ((clientY - rect.top) / rect.height) * H;
}

function clearPointer() {
  pointer.x = -1000;
  pointer.y = -1000;
}

// 鼠标直接在星空页面上移动时
window.addEventListener("pointermove", (event) => {
  updatePointer(event.clientX, event.clientY);
});

window.addEventListener("pointerleave", clearPointer);

// 鼠标在全屏 window iframe 上移动时
window.addEventListener("message", (event) => {
  if (!windowFrame || event.source !== windowFrame.contentWindow) return;

  if (event.data?.type === "starfield-pointer") {
    updatePointer(event.data.x, event.data.y);
  }

  if (event.data?.type === "starfield-pointer-leave") {
    clearPointer();
  }
});

// 生成点阵银河
function makeHaze(random) {
  const haze = document.createElement("canvas");
  haze.width = W;
  haze.height = H;

  const hazeCtx = haze.getContext("2d");
  const image = hazeCtx.createImageData(W, H);
  const tau = Math.PI * 2;

  const waves = Array.from({ length: 6 }, () => ({
    fx: 1 + Math.floor(random() * 4),
    fy: 1 + Math.floor(random() * 5),
    phase: random() * tau,
    amplitude: 0.5 + random() * 0.5,
  }));

  const totalAmplitude = waves.reduce(
    (sum, wave) => sum + wave.amplitude,
    0
  );

  const bayer = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const v = y / H;

      const bandY = 0.5 + 0.22 * Math.sin(tau * (u + 0.1));
      const distanceFromBand = (v - bandY) / 0.15;
      const band = Math.exp(-distanceFromBand * distanceFromBand);

      let noise = 0;

      for (const wave of waves) {
        noise += wave.amplitude * Math.sin(
          tau * (wave.fx * u + wave.fy * v) + wave.phase
        );
      }

      noise = (noise / totalAmplitude) * 0.5 + 0.5;

      const density = band * (0.1 + 0.9 * noise * noise) * 0.26;
      const threshold = (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

      if (density > threshold) {
        const index = (y * W + x) * 4;

        image.data[index] = 255;
        image.data[index + 1] = 255;
        image.data[index + 2] = 255;
        image.data[index + 3] = 255;
      }
    }
  }

  hazeCtx.putImageData(image, 0, 0);
  return haze;
}

// 建立星星、银河和流星
function build() {
  const random = mulberry32(SEED);
  stars = [];

  for (const layer of LAYERS) {
    const count = Math.round((W * H) / layer.per);

    for (let i = 0; i < count; i++) {
      stars.push({
        layer,
        x: Math.floor(random() * W),
        y: Math.floor(random() * H),
        twinkle: random() < layer.twinkle,
        flashes: 2 + Math.floor(random() * 10),
        phase: random(),
        duty: 0.35 + random() * 0.4,
        cross: Boolean(layer.sparkle) && random() < 0.35,
        pushX: 10,
        pushY: 10,
      });
    }
  }

  hazeTile = makeHaze(random);

  shooters = Array.from({ length: SHOOTING_STARS }, (_, i) => ({
    start: (i + random() * 0.6) / SHOOTING_STARS,
    x: W * (0.5 + random() * 0.45),
    y: H * (0.05 + random() * 0.4),
    vx: -W * (0.22 + random() * 0.1),
    vy: H * (0.18 + random() * 0.12),
  }));
}

function draw(p) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff";

  // 平移并循环银河点阵
  const hazeX = Math.floor(LAYERS[0].k * W * p) % W;

  ctx.drawImage(hazeTile, -hazeX, 0);
  ctx.drawImage(hazeTile, W - hazeX, 0);

  // 绘制星星和鼠标排斥效果
  for (const star of stars) {
    const shift = Math.floor(star.layer.k * W * p);
    const baseX = (((star.x - shift) % W) + W) % W;
    const baseY = star.y;

    let dx = baseX - pointer.x;
    let dy = baseY - pointer.y;
    let distance = Math.hypot(dx, dy);

    let targetX = 0;
    let targetY = 0;

    if (distance < MOUSE_RADIUS) {
      if (distance < 0.1) {
        dx = 1;
        distance = 1;
      }

      const push =
        (1 - distance / MOUSE_RADIUS) * MOUSE_STRENGTH;

      targetX = (dx / distance) * push;
      targetY = (dy / distance) * push;
    }

    // 平滑地移开，再平滑地回位
    star.pushX += (targetX - star.pushX) * RETURN_SPEED;
    star.pushY += (targetY - star.pushY) * RETURN_SPEED;

    if (
      star.twinkle &&
      ((star.flashes * p + star.phase) % 1) >= star.duty
    ) {
      continue;
    }

    const x = Math.round(baseX + star.pushX);
    const y = Math.round(baseY + star.pushY);

    ctx.fillRect(x, y, star.layer.size, star.layer.size);

    if (star.cross) {
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }
  }

  // 绘制流星
  const duration = 1.4 / LOOP_SECONDS;

  for (const meteor of shooters) {
    let progress = (p - meteor.start) % 1;

    if (progress < 0) {
      progress += 1;
    }

    if (progress >= duration) continue;

    const t = progress / duration;

    for (let i = 0; i < 10; i++) {
      const tailProgress = t - i * 0.035;

      if (tailProgress < 0) break;
      if (i > 2 && i % 2) continue;

      const size = i === 0 ? 2 : 1;

      ctx.fillRect(
        Math.round(meteor.x + meteor.vx * tailProgress),
        Math.round(meteor.y + meteor.vy * tailProgress),
        size,
        size
      );
    }
  }
}

// 根据屏幕尺寸重建画布
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const blockSize = Math.max(1, Math.round(PIXEL_CSS * dpr));

  W = Math.ceil((window.innerWidth * dpr) / blockSize);
  H = Math.ceil((window.innerHeight * dpr) / blockSize);

  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${(W * blockSize) / dpr}px`;
  canvas.style.height = `${(H * blockSize) / dpr}px`;

  build();
}

function frame(now) {
  const progress = ((now / 1000) / LOOP_SECONDS) % 1;
  draw(progress);
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resize);

resize();
requestAnimationFrame(frame);


const INTRO_DIALOGUE = [
  {
    speaker: "MANAGER",
    text: "Oh—you finished the report."
  },
  {
    speaker: "MANAGER",
    text: "Thank you. I'll put it with the telescope."
  },

  // 播放到这里，门铃响，Alien 窗口出现
  {
    speaker: "MANAGER",
    text: "Oh! Hello. Come in.",
    arrival: true
  },
  {
    speaker: "ALIEN",
    text: "I found this near the old Earth route."
  },
  {
    speaker: "ALIEN",
    text: "I thought it might belong here."
  },
  {
    speaker: "MANAGER",
    text: "Yes. Thank you."
  },
  {
    speaker: "MANAGER",
    text: "We still accept human objects."
  },
  {
    speaker: "ALIEN",
    text: "Even with no humans left?"
  },
  {
    speaker: "MANAGER",
    text: "Yes. There isn't anyone to return them to, but..."
  },
  {
    speaker: "MANAGER",
    text: "Well, they should still go somewhere."
  },
  {
    speaker: "ALIEN",
    text: "This one keeps making noises."
  },
  {
    speaker: "ALIEN",
    text: "Is it alive?"
  },
  {
    speaker: "MANAGER",
    text: "Oh—no. It's a phone."
  },
  {
    speaker: "MANAGER",
    text: "Humans used them to speak across long distances."
  },
  {
    speaker: "ALIEN",
    text: "How far?"
  },
  {
    speaker: "MANAGER",
    text: "Sometimes to the other side of the planet."
  },
  {
    speaker: "MANAGER",
    text: "Sometimes just to the next room."
  },
  {
    speaker: "ALIEN",
    text: "And what did they say?"
  },
  {
    speaker: "MANAGER",
    text: "I don't know what's on this one yet."
  },
  {
    speaker: "MANAGER",
    text: "Could you take a look?"
  },
  {
    speaker: "MANAGER",
    text: "There might still be something saved inside."
  }
];

// 从第几句开始显示模型：0 是第一句
const MODEL_APPEAR_AT = 5;

const dialogueLayer =
  document.querySelector("#dialogue-layer");

const dialogueBox =
  document.querySelector("#dialogue-box");

const dialogueText =
  document.querySelector("#dialogue-text");

const speakerLabel =
  document.querySelector(".dialogue-speaker");

const telescopeView =
  document.querySelector("#telescope-view");

const characterFrame =
  document.querySelector("#window-frame");

// Manager 保留你在 HTML 里写的符号名字。
// Alien 的显示名字可以在这里修改。
const SPEAKER_NAMES = {
  MANAGER: speakerLabel?.textContent.trim() || "MANAGER",
  ALIEN: "α l ! 3 η"
};

let dialogueIndex = 0;
let typingTimer = null;
let isTyping = false;
let currentLine = "";
let currentSpeaker = "MANAGER";
let dialogueFinished = false;
let dialogueReady = false;
let alienHasArrived = false;

const dialogueHistory = [];
const recordedDialogueIndexes = new Set();

// 通知 window.html：Alien 是否出现、现在是谁说话
function sendCharacterState() {
  characterFrame?.contentWindow?.postMessage(
    {
      type: "scene-characters",
      showAlien: alienHasArrived,
      speaker: dialogueFinished ? null : currentSpeaker
    },
    "*"
  );
}

// 对话记录保留真实的说话人
function sendDialogueHistory() {
  characterFrame?.contentWindow?.postMessage(
    {
      type: "dialogue-history",
      entries: dialogueHistory
    },
    "*"
  );
}

// 轻声双音门铃，不需要额外的音频文件
function playEntranceBell() {
  try {
    const Audio =
      window.AudioContext || window.webkitAudioContext;

    if (!Audio) return;

    const audio = new Audio();

    const play = () => {
      const now = audio.currentTime;

      [880, 659.25].forEach((frequency, index) => {
        const tone = audio.createOscillator();
        const volume = audio.createGain();

        const start = now + index * 0.22;

        tone.type = "sine";
        tone.frequency.value = frequency;

        volume.gain.setValueAtTime(0, start);

        volume.gain.linearRampToValueAtTime(
          0.035,
          start + 0.01
        );

        volume.gain.exponentialRampToValueAtTime(
          0.0001,
          start + 0.55
        );

        tone.connect(volume);
        volume.connect(audio.destination);

        tone.start(start);
        tone.stop(start + 0.6);
      });

      setTimeout(() => {
        audio.close().catch(() => {});
      }, 1200);
    };

    audio.resume()
      .then(play)
      .catch(() => {
        audio.close().catch(() => {});
      });
  } catch {}
}

function finishTyping() {
  clearInterval(typingTimer);

  typingTimer = null;
  isTyping = false;

  dialogueText.textContent = currentLine;
  dialogueBox.classList.remove("is-typing");

  if (!recordedDialogueIndexes.has(dialogueIndex)) {
    recordedDialogueIndexes.add(dialogueIndex);

    dialogueHistory.push({
      speaker: currentSpeaker,
      text: currentLine
    });

    sendDialogueHistory();
  }
}

function showDialogueLine(line) {
    // 到指定台词时显示模型
  if (dialogueIndex >= MODEL_APPEAR_AT) {
    telescopeView?.classList.add("is-visible");
  }
  clearInterval(typingTimer);

  currentSpeaker = line.speaker;
  currentLine = line.text;

  // 只在第一次播放到 arrival 时触发
  if (line.arrival && !alienHasArrived) {
    alienHasArrived = true;
    playEntranceBell();
  }

  if (speakerLabel) {
    speakerLabel.textContent =
      SPEAKER_NAMES[currentSpeaker] || currentSpeaker;
  }

  sendCharacterState();

  dialogueText.textContent = "";
  isTyping = true;

  dialogueBox.classList.add("is-typing");

  let characterIndex = 0;

  typingTimer = setInterval(() => {
    characterIndex += 1;

    dialogueText.textContent =
      currentLine.slice(0, characterIndex);

    if (characterIndex >= currentLine.length) {
      finishTyping();
    }
  }, 34);
}

function finishIntroDialogue() {
  dialogueFinished = true;

  clearInterval(typingTimer);
  dialogueBox.classList.remove("is-typing");

  dialogueLayer.classList.add("is-finished");

  // 保留原来的模型容器 ID。
  // 手机模型仍然由 main2.js 加载。
  telescopeView?.classList.add("is-visible");

  sendCharacterState();
}

function advanceDialogue() {
  if (!dialogueReady || dialogueFinished) return;

  // 正在打字：先补全当前句
  if (isTyping) {
    finishTyping();
    return;
  }

  dialogueIndex += 1;

  if (dialogueIndex < INTRO_DIALOGUE.length) {
    showDialogueLine(INTRO_DIALOGUE[dialogueIndex]);
  } else {
    finishIntroDialogue();
  }
}

// iframe 准备好后，重新同步当前状态
window.addEventListener("message", event => {
  if (event.source !== characterFrame?.contentWindow) {
    return;
  }

  if (
    event.data?.type === "request-dialogue-history" ||
    event.data?.type === "request-character-state"
  ) {
    sendDialogueHistory();
    sendCharacterState();
  }
});

characterFrame?.addEventListener("load", () => {
  sendDialogueHistory();
  sendCharacterState();
});

dialogueBox.addEventListener("click", advanceDialogue);

window.addEventListener("keydown", event => {
  if (dialogueFinished || event.repeat) return;

  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  if (
    event.target?.closest?.(
      "input, textarea, select, button, [contenteditable='true']"
    )
  ) {
    return;
  }

  event.preventDefault();
  advanceDialogue();
});

// 时间单位：毫秒。
const STARFIELD_INTRO_DELAY = 800;
const STARFIELD_DIALOGUE_ENTER = 280;

const starfieldReducedMotion = window.matchMedia?.(
  "(prefers-reduced-motion: reduce)"
).matches || false;

let starfieldRevealTimer = null;

dialogueText.textContent = "";
dialogueLayer.classList.add("has-dialogue-motion");
dialogueLayer.classList.add("is-dialogue-entering");
dialogueLayer.setAttribute("aria-hidden", "true");

const starfieldIntroTimer = setTimeout(() => {
  dialogueLayer.removeAttribute("aria-hidden");
  dialogueLayer.classList.add("is-dialogue-visible");

  starfieldRevealTimer = setTimeout(() => {
    dialogueLayer.classList.remove("is-dialogue-entering");
    dialogueReady = true;

    showDialogueLine(INTRO_DIALOGUE[0]);
    dialogueBox.focus({ preventScroll: true });
  }, starfieldReducedMotion ? 0 : STARFIELD_DIALOGUE_ENTER);
}, STARFIELD_INTRO_DELAY);

window.addEventListener("pagehide", () => {
  clearTimeout(starfieldIntroTimer);
  clearTimeout(starfieldRevealTimer);
  clearInterval(typingTimer);
  try { window.top.__LFCharacterVoice?.stop(); } catch (_) {}
});



{
  const speaker = document.querySelector(".dialogue-speaker");

  if (speaker) {
    const PIXEL_SCALE = 2; // 每个像素放大几倍
    

    const nameCanvas = document.createElement("canvas");
    const ctx = nameCanvas.getContext("2d");

    function pixelateName() {
const name = speaker.textContent.trim();

speaker.classList.toggle("is-pixel-name", name.length > 0);

if (!name || !ctx) return;

      const font = '12px "Segoe UI Symbol", sans-serif';

      ctx.font = font;

      nameCanvas.width = Math.ceil(ctx.measureText(name).width) + 4;
      nameCanvas.height = 18;

      ctx.font = font;
      ctx.fillStyle = "#fff";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(name, 2, 13);

      // 去掉半透明的平滑边缘，只留下纯白像素。
      const image = ctx.getImageData(
        0, 0, nameCanvas.width, nameCanvas.height
      );

      for (let i = 0; i < image.data.length; i += 4) {
        const visible = image.data[i + 3] >= 90;

        image.data[i] = 255;
        image.data[i + 1] = 255;
        image.data[i + 2] = 255;
        image.data[i + 3] = visible ? 255 : 0;
      }

      ctx.putImageData(image, 0, 0);

      speaker.style.setProperty(
        "--name-image",
        `url("${nameCanvas.toDataURL()}")`
      );

      speaker.style.setProperty(
        "--name-width",
        `${nameCanvas.width * PIXEL_SCALE}px`
      );

      speaker.style.setProperty(
        "--name-height",
        `${nameCanvas.height * PIXEL_SCALE}px`
      );
    }

    new MutationObserver(pixelateName).observe(speaker, {
      childList: true,
      characterData: true,
      subtree: true
    });

    pixelateName();
  }
}