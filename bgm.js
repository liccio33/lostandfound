(() => {
  "use strict";

  // 避免人物小窗口重复播放
  if (window.self !== window.top || window.LostAndFoundBGM) return;

  const audio = new Audio(
    new URL(
      "assets/A Home for Flowers (Sunflower).mp3",
      document.currentScript.src
    ).href
  );

  const STORAGE_KEY = "lf:bgm:sunflower:time";

  audio.loop = true;
  audio.volume = 0.5; // 音量：0～1
  audio.preload = "auto";

  let savedTime = 0;

  try {
    const value = Number(sessionStorage.getItem(STORAGE_KEY));

    if (Number.isFinite(value) && value > 0) {
      savedTime = value;
    }
  } catch (_) {}

  function play() {
    audio.play().catch(() => {
      // 浏览器禁止自动播放时，等待玩家点击
    });
  }

  function save() {
    if (
      audio.readyState < 1 ||
      !Number.isFinite(audio.currentTime)
    ) {
      return;
    }

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        String(audio.currentTime)
      );
    } catch (_) {}
  }

  audio.addEventListener(
    "loadedmetadata",
    () => {
      if (
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        audio.currentTime = savedTime % audio.duration;
      }

      play();
    },
    { once: true }
  );

  document.addEventListener("pointerdown", play, {
    capture: true
  });

  document.addEventListener("keydown", play, {
    capture: true
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
  });

  window.addEventListener("pagehide", save);
  window.addEventListener("pageshow", play);

  setInterval(save, 1000);

  window.LostAndFoundBGM = audio;
})();