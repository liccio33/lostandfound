(() => {
  "use strict";

  const script = document.currentScript;
  const object = script?.dataset.object;
  // 时间单位：毫秒。三份物品页共用这些设置。
  const TIMING = {
    introDelay: 800,     // 进入页面后，等多久出现开场教程
    hintDelay: 500,      // 操作触发提示后，等多久出现
    enterDuration: 280, // 对话框浮现的时间
    exitDuration: 280,  // 对话框淡出的时间
    groupGap: 450       // 两组对话之间的停顿
  };
  const reducedMotion = window.matchMedia?.(
    "(prefers-reduced-motion: reduce)"
  ).matches || false;

  const tutorials = {
    telescope: [
      "Oh, this one's a telescope.",
      "...",
      "You can drag the view to look around.",
      "Try zooming in if something looks small.",
      "And turn the rings until it comes into focus."
    ],
    phone: [
    "The screen still works!",
    "Try clicking the buttons!",
    "Click the middle round one to bring up the menu.",
    "Then use the arrow buttons to look through it.",
    "I think the upper-right one takes you back.",
    "...",
    "I'd start with the messages."
    ],
    musicbox: [
        "Try opening the lid.",
        "Then give the little key a turn.",
        "...",
        "There are some pieces of sheet music of mine under the CD icon.",
        "You could try one of those",
        "or make up your own tune."
    ]
  };

  if (!tutorials[object] || document.getElementById("dialogue-text")) return;

  const style = document.createElement("style");
  style.textContent = `
    #object-tutorial {
      --tutorial-cut: polygon(6px 0,calc(100% - 6px) 0,
        calc(100% - 6px) 3px,calc(100% - 3px) 3px,
        calc(100% - 3px) 6px,100% 6px,
        100% calc(100% - 6px),calc(100% - 3px) calc(100% - 6px),
        calc(100% - 3px) calc(100% - 3px),
        calc(100% - 6px) calc(100% - 3px),calc(100% - 6px) 100%,
        6px 100%,6px calc(100% - 3px),3px calc(100% - 3px),
        3px calc(100% - 6px),0 calc(100% - 6px),
        0 6px,3px 6px,3px 3px,6px 3px);
      position: fixed; inset: 0; z-index: 90;
      display: flex; align-items: flex-end; justify-content: center;
      padding: 0 34px 38px; box-sizing: border-box;
      pointer-events: none;
    }
    #object-tutorial[hidden] { display: none !important; }
    #object-tutorial * { box-sizing: border-box; }
    #object-tutorial #dialogue-box {
      position: relative; width: min(980px,100%); min-height: 150px;
      margin: 0; padding: 40px 42px 32px;
      background: #fff; color: #fff; border: 0; border-radius: 0;
      box-shadow: none; clip-path: var(--tutorial-cut);
      font-family: "Press Start 2P","Courier New",monospace;
      cursor: pointer; pointer-events: auto; user-select: none;
      isolation: isolate;
    }
    #object-tutorial #dialogue-box::before {
      content: ""; display: block; position: absolute; inset: 3px;
      background: #000; clip-path: var(--tutorial-cut); z-index: -1;
    }
    #object-tutorial .dialogue-speaker {
      position: static; display: block; min-width: 0;
      margin: 0 0 14px; padding: 0;
      background: transparent; border: 0; border-radius: 0;
      box-shadow: none; color: #fff;
      font: 12px/1.4 "Press Start 2P","Courier New",monospace;
      text-align: left;
    }
    #object-tutorial .dialogue-speaker.is-pixel-name {
      font-size: 0 !important; line-height: 0; letter-spacing: 0;
    }
    #object-tutorial .dialogue-speaker.is-pixel-name::after {
      content: ""; display: inline-block;
      width: var(--name-width); height: var(--name-height);
      background-image: var(--name-image);
      background-size: 100% 100%; background-repeat: no-repeat;
      image-rendering: pixelated;
    }
    #object-tutorial #dialogue-text {
      position: relative; min-height: 2em; margin: 0;
      font-size: clamp(11px,1.1vw,15px); line-height: 2;
      letter-spacing: .5px; overflow-wrap: anywhere;
    }
    #object-tutorial .tutorial-arrow {
      position: absolute; right: 22px; bottom: 17px;
      width: 0; height: 0;
      border-left: 5px solid transparent;
      border-right: 5px solid transparent;
      border-top: 7px solid #fff;
      animation: object-tutorial-arrow 900ms steps(2,end) infinite;
    }
    #object-tutorial .is-typing .tutorial-arrow { visibility: hidden; }
    @keyframes object-tutorial-arrow {
      0%,60% { transform: translateY(0); }
      61%,100% { transform: translateY(2px); }
    }
    @media(max-width:650px) {
      #object-tutorial { padding: 0 18px 24px; }
      #object-tutorial #dialogue-box { padding: 24px 24px 32px; }
      #object-tutorial #dialogue-text { font-size: 9px; line-height: 2.1; }
    }
    @media(prefers-reduced-motion:reduce) {
      #object-tutorial .tutorial-arrow { animation: none; }
    }
    /* 与 starfield 的文字位置统一 */
    #object-tutorial #dialogue-box {
      min-height: 150px;
      padding: 55px 48px 34px;
    }

    #object-tutorial .dialogue-speaker {
      position: absolute;
      left: 24px;
      top: 18px;
      margin: 0;
      padding: 0;
      z-index: 2;
    }

    #object-tutorial #dialogue-text {
      min-height: 58px;
      margin: 0;
    }

    @media (max-width: 650px) {
      #object-tutorial #dialogue-box {
        min-height: 178px;
        padding: 38px 24px 42px;
      }
    }
  `;
  // 与 starfield 对话框统一：280ms、4 阶段、24px 位移。
  // 仅改变出现过程，最终位置和文字样式沿用原设置。
  style.textContent += `
    #object-tutorial {
      opacity: 0;
      transform: translateY(24px);
      transition:
        opacity var(--tutorial-duration, 280ms) steps(4, end),
        transform var(--tutorial-duration, 280ms) steps(4, end);
    }
    #object-tutorial.is-visible {
      opacity: 1;
      transform: translateY(0);
    }
    #object-tutorial.is-transitioning #dialogue-box { pointer-events: none; }
    #object-tutorial.is-transitioning .tutorial-arrow { visibility: hidden; }
    @media (prefers-reduced-motion: reduce) {
      #object-tutorial { transition: none; transform: none; }
    }
  `;
  document.head.appendChild(style);

  const layer = document.createElement("div");
  layer.id = "object-tutorial";
  layer.hidden = true;
  layer.innerHTML = `
    <section id="dialogue-box" role="button" tabindex="0"
      aria-label="Continue tutorial dialogue">
      <div class="dialogue-speaker" data-voice="manager"></div>
      <p id="dialogue-text" aria-live="off"></p>
      <span class="tutorial-arrow" aria-hidden="true"></span>
    </section>
  `;
  document.body.appendChild(layer);
  layer.querySelector(".dialogue-speaker").textContent =
    script.dataset.speaker || "5+★r";


{
  const speaker = layer.querySelector(".dialogue-speaker");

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

  const box = layer.querySelector("#dialogue-box");
  const text = layer.querySelector("#dialogue-text");
  const queue = [];
  const shown = new Set();
  let lines = [];
  let lineIndex = 0;
  let currentLine = "";
  let timer = null;
  let typing = false;
  let active = false;
  let pendingNext = null;
  let revealTimer = null;
  let hideTimer = null;
  let phase = "hidden";
  let nextAllowedAt = 0;
  let disposed = false;

  function voiceStop() {
    try { window.top.__LFCharacterVoice?.stop(); } catch (_) {}
  }

  function finishLine() {
    clearInterval(timer);
    typing = false;
    text.textContent = currentLine;
    box.classList.remove("is-typing");
    voiceStop();
  }

  function showLine() {
    clearInterval(timer);
    voiceStop();
    currentLine = lines[lineIndex];
    text.textContent = "";
    phase = "speaking";
    typing = true;
    box.classList.add("is-typing");
    let index = 0;
    timer = setInterval(() => {
      text.textContent = currentLine.slice(0, ++index);
      if (index >= currentLine.length) {
        clearInterval(timer);
        typing = false;
        box.classList.remove("is-typing");
      }
    }, 34);
  }

  function nextGroup() {
    if (disposed || active || !queue.length) return;
    clearTimeout(pendingNext);
    const group = queue.shift();
    lines = group.lines;
    lineIndex = 0;
    active = true;
    phase = "waiting";

    const wait = Math.max(0, group.readyAt - performance.now(),
      nextAllowedAt - performance.now());
    pendingNext = setTimeout(() => {
      if (disposed) return;
      phase = "entering";
      group.onStart?.();
      text.textContent = "";
      box.classList.add("is-typing");
      layer.classList.add("is-transitioning");
      layer.style.setProperty("--tutorial-duration", `${TIMING.enterDuration}ms`);
      layer.hidden = false;
      // 先落实初始透明状态，再开始浮现。
      void layer.offsetWidth;
      layer.classList.add("is-visible");
      revealTimer = setTimeout(() => {
        if (disposed) return;
        layer.classList.remove("is-transitioning");
        showLine();
      }, reducedMotion ? 0 : TIMING.enterDuration);
    }, wait);
  }

  function enqueue(key, newLines, onStart) {
    if (disposed || shown.has(key)) return;
    shown.add(key);
    queue.push({
      lines: newLines,
      onStart,
      readyAt: performance.now() +
        (key === "intro" ? TIMING.introDelay : TIMING.hintDelay)
    });
    nextGroup();
  }

  function advance() {
    // 浮现和淡出时不接收继续操作，避免快点跳过第一句。
    if (disposed || !active || phase !== "speaking") return;
    if (typing) { finishLine(); return; }
    if (++lineIndex < lines.length) { showLine(); return; }

    clearInterval(timer);
    voiceStop();
    phase = "exiting";
    layer.classList.add("is-transitioning");
    layer.style.setProperty("--tutorial-duration", `${TIMING.exitDuration}ms`);
    layer.classList.remove("is-visible");
    hideTimer = setTimeout(() => {
      if (disposed) return;
      layer.hidden = true;
      layer.classList.remove("is-transitioning");
      text.textContent = "";
      active = false;
      phase = "hidden";
      nextAllowedAt = performance.now() + TIMING.groupGap;
      pendingNext = setTimeout(nextGroup, TIMING.groupGap);
    }, reducedMotion ? 0 : TIMING.exitDuration);
  }

  box.addEventListener("click", event => {
    event.stopPropagation();
    advance();
  });
  box.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    advance();
  });

  enqueue("intro", tutorials[object]);

  // 手机首次打开聊天时提示。包装原函数，保留报告的原行为。
  let originalVisit = null;
  let wrappedVisit = null;
  let phoneAPI = null;

  const monitor = setInterval(() => {
    if (object === "telescope") {
      const layout = document.querySelector(".object-layout");
      const name = layout?.querySelector(".object-name")?.textContent?.trim();
      if (layout && !layout.classList.contains("is-scanning")
        && !layout.classList.contains("is-focusing")
        && ["SATURN","MOON","ANDROMEDA","EARTH","HOME"].includes(name)) {
        enqueue("first-observation", [
          "There it is!",
          "I'll leave the details in those windows for you."
        ]);
      }

      // 报告说明只在望远镜出现，手机和音乐盒不重复。
      const finish = document.getElementById("ti-finish");
      let explained = false;
      try {
        explained = sessionStorage.getItem("lf:tutorial:report-explained") === "1";
      } catch (_) {}
      if (finish && !finish.hidden && !explained) {
        enqueue("report-ready", [
          "The report is ready whenever you are.",
          "You can keep looking. There's no hurry."
        ], () => {
          try { sessionStorage.setItem("lf:tutorial:report-explained", "1"); }
          catch (_) {}
        });
      }
    }

    if (object === "phone" && !wrappedVisit
      && typeof window.PhoneInspection?.visit === "function") {
      phoneAPI = window.PhoneInspection;
      originalVisit = phoneAPI.visit;
      wrappedVisit = function (...args) {
        const result = originalVisit.apply(this, args);
        if (args[0] === "messages") {
          enqueue("first-chat", [
            "There's more above.",
            "You can scroll back through the conversation."
          ]);
        }
        return result;
      };
      try { phoneAPI.visit = wrappedVisit; } catch (_) {}
    }

    if (object === "musicbox") {
      try {
        if (window.musicbox?.state?.().plucks > 0) {
          enqueue("first-note", ["Oh!", "It still plays."]);
        }
      } catch (_) {}
    }
  }, 250);

  window.addEventListener("pagehide", () => {
    disposed = true;
    clearTimeout(revealTimer);
    clearTimeout(hideTimer);
    clearInterval(timer);
    clearInterval(monitor);
    clearTimeout(pendingNext);
    voiceStop();
    if (phoneAPI && phoneAPI.visit === wrappedVisit) {
      phoneAPI.visit = originalVisit;
    }
  });
})();