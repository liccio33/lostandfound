(() => {
  "use strict";

  // 只由外层页面持有播放器，内部页面继续使用它。
  if (window.self !== window.top || window.LostAndFoundBGM) return;

  // 两段背景音乐的音量都在这里改。
  const BACKGROUND_VOLUME = 0.05;
  const ENDING_VOLUME = 0.03;

  // 结尾音乐：只在进入这首曲目时渐入。
  const ENDING_FADE_IN = 3000;     // 渐入时长（毫秒），0 为关闭
  const ENDING_SPEED = 0.9;          // 1 原速；0.9 稍慢；1.1 稍快
  const ENDING_PRESERVE_PITCH = true; // true：改变速度时保持原音高

  const baseURL = document.currentScript.src;
  const tracks = {
    background: {
      file: "assets/A Home for Flowers (Sunflower).mp3",
      key: "lf:bgm:sunflower:time",
      volume: BACKGROUND_VOLUME
    },
    ending: {
      file: "assets/M.A.D.E.S - Into The Sun (Original Mix).mp3",
      key: "lf:bgm:into-the-sun:time",
      volume: ENDING_VOLUME
    }
  };
  for (const track of Object.values(tracks)) {
    track.url = new URL(track.file, baseURL).href;
  }

  const audio = new Audio();
  audio.loop = true;
  audio.preload = "auto";
  let currentTrack = null;
  let pendingTime = null;
  let ready = false;
  let fadeFrame = null;
  let fadePending = false;
  let fading = false;
  let fadeVersion = 0;

  function setSpeed(name) {
    const speed = name === "ending" ? ENDING_SPEED : 1;
    audio.playbackRate = Math.max(0.5, Math.min(2,
      Number.isFinite(speed) ? speed : 1));
    audio.preservesPitch = name === "ending"
      ? ENDING_PRESERVE_PITCH : true;
  }

  function cancelFade() {
    fadeVersion += 1;
    if (fadeFrame !== null) cancelAnimationFrame(fadeFrame);
    fadeFrame = null;
    fadePending = false;
    fading = false;
  }

  function startFade() {
    if (!ready || !fadePending || currentTrack !== "ending") return;
    if (audio.currentSrc && audio.currentSrc !== tracks.ending.url) return;

    fadePending = false;
    fading = true;
    const version = fadeVersion;
    const startedAt = performance.now();
    const duration = Math.max(1, ENDING_FADE_IN);
    const target = tracks.ending.volume;

    function step(now) {
      if (version !== fadeVersion || currentTrack !== "ending") return;
      const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
      audio.volume = target * progress;
      if (progress < 1) {
        fadeFrame = requestAnimationFrame(step);
      } else {
        fadeFrame = null;
        fading = false;
      }
    }

    fadeFrame = requestAnimationFrame(step);
  }

  // 真正开始播放后才计时，不把加载、等待点击的时间算入渐入。
  audio.addEventListener("playing", startFade);

  function play() {
    audio.play().catch(error => {
      if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
        console.warn("背景音乐播放失败：", error);
      }
    });
  }

  function save() {
    if (!ready || !currentTrack || !Number.isFinite(audio.currentTime)) return;
    try {
      sessionStorage.setItem(tracks[currentTrack].key, String(audio.currentTime));
    } catch (_) {}
  }

  function readTime(name) {
    let value = 0;
    try {
      value = Number(sessionStorage.getItem(tracks[name].key)) || 0;
      // 普通整页跳转到 goodbye 时，优先使用 FILE 瞬间的进度。
      if (name === "ending" && /\/goodbye\.html$/i.test(location.pathname)) {
        const handoff = JSON.parse(
          sessionStorage.getItem("lf:ending:music-handoff") || "null"
        );
        if (handoff?.src === tracks.ending.url && Number.isFinite(handoff.time)) {
          value = handoff.time;
        }
      }
    } catch (_) {}
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function useTrack(name) {
    const track = tracks[name];
    if (!track) return;

    // 同一首歌只调整音量，不重新设置 src，也不归零。
    if (currentTrack === name) {
      setSpeed(name);
      // 跨页面沿用同一首曲目，不打断正在进行的渐入。
      if (!fadePending && !fading) audio.volume = track.volume;
      play();
      return;
    }

    save();
    cancelFade();
    audio.pause();
    ready = false;
    currentTrack = name;
    pendingTime = readTime(name);
    audio.dataset.progressKey = track.key;
    const resumingGoodbye = name === "ending"
      && /\/goodbye\.html$/i.test(location.pathname)
      && pendingTime > 0;
    fadePending = name === "ending" && ENDING_FADE_IN > 0
      && !resumingGoodbye;
    audio.volume = fadePending ? 0 : track.volume;
    audio.src = track.url;
    setSpeed(name);
    play();
  }

  audio.addEventListener("loadedmetadata", () => {
    if (!currentTrack) return;
    const track = tracks[currentTrack];
    if (audio.currentSrc && audio.currentSrc !== track.url) return;
    if (pendingTime !== null) {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = pendingTime % audio.duration;
      }
      pendingTime = null;
    }
    ready = true;
    setSpeed(currentTrack);
    play();
    // 如果 loadedmetadata 时已在播放，也能正确接上渐入。
    if (!audio.paused && audio.readyState >= 3) startFade();
  });

  audio.addEventListener("error", () => {
    console.warn("背景音乐加载失败：", audio.src, audio.error);
  });

  // 保持 Audio 对象兼容原来的 FILE 音乐交接代码。
  audio.useTrack = useTrack;
  audio.saveProgress = save;
  window.LostAndFoundBGM = audio;

  // 人物窗口和游戏 iframe 内的点击也能解锁播放。
  const documents = new WeakSet();
  const frames = new WeakSet();
  function connectFrame(frame) {
    if (frames.has(frame)) return;
    frames.add(frame);
    function connect() {
      try { if (frame.contentDocument) connectDocument(frame.contentDocument); }
      catch (_) {}
    }
    frame.addEventListener("load", connect);
    connect();
  }
  function connectDocument(doc) {
    if (documents.has(doc)) return;
    documents.add(doc);
    doc.addEventListener("click", play, true);
    doc.addEventListener("pointerup", play, true);
    doc.addEventListener("keydown", play, true);
    doc.querySelectorAll("iframe").forEach(connectFrame);
    const root = doc.documentElement;
    if (root) new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches("iframe")) connectFrame(node);
        node.querySelectorAll("iframe").forEach(connectFrame);
      }
    }).observe(root, {childList:true,subtree:true});
  }
  connectDocument(document);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
  });
  window.addEventListener("pagehide", save);
  window.addEventListener("pageshow", play);
  setInterval(save, 1000);

  // 单独打开结尾页面也会恢复结尾曲目，不先载入前半段音乐。
  useTrack(/\/(starfield4|goodbye)\.html$/i.test(location.pathname)
    ? "ending" : "background");
})();