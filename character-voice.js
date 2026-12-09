(() => {
  "use strict";

  const VOLUME = 0.06;       // 音量：0～1
  const INTERVAL = 0.075;    // 音节间隔，越小越密
  const MANAGER_RATE = 1.05; // 越大越尖，1 为参考原音高
  const ALIEN_RATE = 0.84;
  const ALIEN_NAME = "ALIEN"; // 使用符号名字时改成那个名字

  const sampleURL = new URL(
    "assets/character-syllables.wav",
    document.currentScript.src
  ).href;

  let host = window;
  try {
    if (window.top.location.origin === location.origin) host = window.top;
  } catch (_) {}

  if (host.__LFCharacterVoice?.version !== "reference-samples-v1") {
    host.__LFCharacterVoice?.stop();

    let context = null;
    let master = null;
    let buffer = null;
    let decoding = null;
    let lastSound = -Infinity;
    let sequence = 0;
    const active = new Set();
    const lengths = [0.080, 0.070, 0.080, 0.085, 0.075,
                     0.080, 0.075, 0.085, 0.075, 0.085];

    const audioBytes = fetch(sampleURL).then(response => {
      if (!response.ok) throw new Error(`Audio HTTP ${response.status}`);
      return response.arrayBuffer();
    }).catch(error => {
      console.warn("角色音节加载失败，请检查 assets/character-syllables.wav", error);
      return null;
    });

    function unlock() {
      try {
        if (!context) {
          const AudioContext = host.AudioContext || host.webkitAudioContext;
          if (!AudioContext) return;
          context = new AudioContext();
          master = context.createGain();
          master.gain.value = VOLUME;
          master.connect(context.destination);
        }

        if (context.state === "suspended") context.resume().catch(() => {});

        if (!decoding) {
          decoding = audioBytes
            .then(bytes => bytes ? context.decodeAudioData(bytes) : null)
            .then(decoded => { buffer = decoded; })
            .catch(error => console.warn("角色音节解码失败", error));
        }
      } catch (_) {}
    }

    function stop() {
      const now = context?.currentTime || 0;
      for (const item of active) {
        item.gain.gain.cancelScheduledValues(now);
        item.gain.gain.setTargetAtTime(0, now, 0.003);
        try { item.source.stop(now + 0.012); } catch (_) {}
      }
      lastSound = -Infinity;
    }

    function speak(letter, alien) {
      if (!/[a-z0-9\u3400-\u9fff]/i.test(letter)) return;
      unlock();
      if (!buffer || context?.state !== "running") return;

      const now = context.currentTime;
      if (now - lastSound < INTERVAL) return;
      lastSound = now;

      const index = (letter.toLowerCase().charCodeAt(0) + sequence++ * 3)
        % lengths.length;
      const rate = (alien ? ALIEN_RATE : MANAGER_RATE)
        * (0.96 + Math.random() * 0.08);

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;

      const gain = context.createGain();
      gain.gain.value = 1;
      source.connect(gain);
      gain.connect(master);

      const item = { source, gain };
      active.add(item);
      source.onended = () => {
        active.delete(item);
        source.disconnect();
        gain.disconnect();
      };
      source.start(now, index * 0.16, lengths[index]);
    }

    host.__LFCharacterVoice = {
      version: "reference-samples-v1", unlock, speak, stop
    };
  }

  const voice = host.__LFCharacterVoice;
  document.addEventListener("pointerup", voice.unlock, true);
  document.addEventListener("click", voice.unlock, true);
  document.addEventListener("keydown", voice.unlock, true);
  window.addEventListener("pagehide", voice.stop);

  const text = document.getElementById("dialogue-text");
  if (!text || text.dataset.characterVoiceConnected) return;
  text.dataset.characterVoiceConnected = "true";

  let previous = text.textContent || "";

  new MutationObserver(() => {
    const current = text.textContent || "";
    if (current === previous) return;

    const appended = current.startsWith(previous)
      ? current.slice(previous.length)
      : "";
    previous = current;

    // 只有逐字出现时发声；清空、换句或点击补全文字时停止。
    if (Array.from(appended).length !== 1) {
      voice.stop();
      return;
    }

    const speaker = document.querySelector(".dialogue-speaker");
    const name = (speaker?.textContent || "").trim().toUpperCase();
    const alien = speaker?.dataset.voice === "alien"
      || name === ALIEN_NAME.toUpperCase();

    voice.speak(appended, alien);
  }).observe(text, { childList: true, characterData: true, subtree: true });
})();