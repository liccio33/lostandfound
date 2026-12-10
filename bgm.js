(() => {
  "use strict";

  // 只由外层页面持有播放器，内部页面继续使用它。
  if (window.self !== window.top || window.LostAndFoundBGM) return;

  // 两段背景音乐的音量都在这里改。
  const BACKGROUND_VOLUME = 0.05;
  const ENDING_VOLUME = 0.02;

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
      audio.volume = track.volume;
      play();
      return;
    }

    save();
    audio.pause();
    ready = false;
    currentTrack = name;
    pendingTime = readTime(name);
    audio.dataset.progressKey = track.key;
    audio.volume = track.volume;
    audio.src = track.url;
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
    play();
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