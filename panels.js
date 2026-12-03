(() => {
  const pictureCanvas = document.getElementById("picture");
  const dataCanvas = document.getElementById("data");

  if (!pictureCanvas || !dataCanvas) return;

  // 提高文字画布分辨率，不改变窗口的 CSS 尺寸
  pictureCanvas.width = 198;
  pictureCanvas.height = 384;

  dataCanvas.width = 198;
  dataCanvas.height = 384;

  const pictureCtx = pictureCanvas.getContext("2d");
  const dataCtx = dataCanvas.getContext("2d");

  // 天体图像先画在低分辨率画布上，再放大成像素效果
  const iconCanvas = document.createElement("canvas");
  iconCanvas.width = 66;
  iconCanvas.height = 66;

  const iconCtx = iconCanvas.getContext("2d");

  const targets = [
    {
      id: "saturn",
      name: "SATURN",
      type: "GAS GIANT",
      x: 0,
      y: 0,
      size: 24,
      distance: "1.4 BILLION KM",
      description:
        "A ringed planet in Earth's solar system.",
      note:
        "Humans could see its rings through small telescopes.",
      seed: 17
    },
    {
      id: "nebula",
      name: "NEBULA",
      type: "GAS AND DUST",
      x: -1.65,
      y: 0.95,
      size: 32,
      distance: "1,300 LIGHT-YEARS",
      description:
        "An immense cloud of gas and dust.",
      note:
        "Inside clouds like this, new stars are born.",
      seed: 43
    },
    {
      id: "galaxy",
      name: "SPIRAL GALAXY",
      type: "STAR SYSTEM",
      x: 1.8,
      y: -1.1,
      size: 34,
      distance: "2.5M LIGHT-YEARS",
      description:
        "A distant galaxy containing billions of stars.",
      note:
        "Its light began travelling long before it reached Earth.",
      seed: 91
    }
  ];

  // 银河和星云是虚构的观察目标，距离为叙事显示值。
  // 修改 x、y 可以调整它们在星空中的位置。

  let currentTarget = null;
  let candidateId = null;
  let candidateSince = 0;
  let lastPanelUpdate = -Infinity;

  const discovered = new Set();

  function seededRandom(seedValue) {
    let value = seedValue;

    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  // ================= 天体像素图 =================

  function drawSaturn(g) {
    // 背面的行星环
    g.save();
    g.translate(33, 33);
    g.rotate(-0.35);

    g.strokeStyle = "#929292";
    g.lineWidth = 4;

    g.beginPath();
    g.ellipse(0, 0, 27, 8, 0, 0, Math.PI * 2);
    g.stroke();

    g.restore();

    // 球体，用一条条像素色带画出
    const radius = 14;

    for (let y = -radius; y <= radius; y++) {
      const halfWidth = Math.floor(
        Math.sqrt(radius * radius - y * y)
      );

      const shade =
        y < -6 ? "#dedede" :
        y < -2 ? "#a6a6a6" :
        y < 3 ? "#c9c9c9" :
        y < 8 ? "#929292" :
        "#6d6d6d";

      g.fillStyle = shade;
      g.fillRect(
        33 - halfWidth,
        33 + y,
        halfWidth * 2 + 1,
        1
      );
    }

    // 前面的行星环
    g.save();
    g.translate(33, 33);
    g.rotate(-0.35);

    g.strokeStyle = "#ededed";
    g.lineWidth = 3;

    g.beginPath();
    g.ellipse(0, 0, 27, 8, 0, 0, Math.PI);
    g.stroke();

    g.restore();
  }

  function drawNebula(g, target) {
    const random = seededRandom(target.seed);

    for (let i = 0; i < 750; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 25;

      const x = Math.round(
        33 + Math.cos(angle) * radius
      );

      const y = Math.round(
        33 +
        Math.sin(angle) * radius * 0.65 +
        Math.sin(x * 0.18) * 5
      );

      const brightness = Math.round(
        45 + (1 - radius / 25) * 145
      );

      g.fillStyle =
        `rgb(${brightness},${brightness},${brightness})`;

      g.fillRect(x, y, 1, 1);
    }

    g.fillStyle = "#fff";

    for (const [x, y] of [
      [27, 30],
      [39, 35],
      [35, 24]
    ]) {
      g.fillRect(x - 2, y, 5, 1);
      g.fillRect(x, y - 2, 1, 5);
    }
  }

  function drawGalaxy(g, target) {
    const random = seededRandom(target.seed);

    for (let arm = 0; arm < 3; arm++) {
      for (let i = 0; i < 430; i++) {
        const t = random();
        const radius = 3 + t * 27;

        const angle =
          t * 5.5 +
          arm * Math.PI * 2 / 3 +
          (random() - 0.5) * 0.6;

        const x = Math.round(
          33 +
          Math.cos(angle) * radius +
          (random() - 0.5) * 3
        );

        const y = Math.round(
          33 +
          Math.sin(angle) * radius * 0.52 +
          (random() - 0.5) * 3
        );

        const brightness = Math.round(
          80 + (1 - t) * 150
        );

        g.fillStyle =
          `rgb(${brightness},${brightness},${brightness})`;

        g.fillRect(x, y, 1, 1);
      }
    }

    g.fillStyle = "#fff";
    g.fillRect(30, 31, 7, 4);
    g.fillRect(32, 29, 3, 8);
  }

  // 提前生成图像，拖动时不重复生成
  for (const target of targets) {
    iconCtx.clearRect(0, 0, 66, 66);

    if (target.id === "saturn") {
      drawSaturn(iconCtx);
    } else if (target.id === "nebula") {
      drawNebula(iconCtx, target);
    } else {
      drawGalaxy(iconCtx, target);
    }

    target.image = document.createElement("canvas");
    target.image.width = 66;
    target.image.height = 66;

    target.image
      .getContext("2d")
      .drawImage(iconCanvas, 0, 0);
  }

  // ================= 窗口文字 =================

  function preparePanel(g) {
    g.clearRect(0, 0, 198, 384);

    g.fillStyle = "#000";
    g.fillRect(0, 0, 198, 384);

    g.fillStyle = "#fff";
    g.font = '12px "Courier New", monospace';
    g.textBaseline = "top";
  }

  function label(g, text, y, color = "#fff") {
    g.fillStyle = color;
    g.fillText(text, 12, y);
  }

  function divider(g, y) {
    g.fillStyle = "#555";
    g.fillRect(12, y, 174, 1);
  }

  function paragraph(g, text, y, color = "#ccc") {
    g.fillStyle = color;

    const words = text.split(" ");
    let line = "";

    for (const word of words) {
      const next = line ? `${line} ${word}` : word;

      if (g.measureText(next).width > 174 && line) {
        g.fillText(line, 12, y);
        y += 19;
        line = word;
      } else {
        line = next;
      }
    }

    if (line) {
      g.fillText(line, 12, y);
      y += 19;
    }

    return y;
  }

  // ================= 左右信息窗口 =================

  function updatePanels(state, target, time) {
    preparePanel(pictureCtx);
    preparePanel(dataCtx);

    label(pictureCtx, "OBSERVATION", 14);
    divider(pictureCtx, 38);

    if (state === "searching") {
      // 扫描点阵
      pictureCtx.fillStyle = "#333";

      for (let y = 65; y < 240; y += 12) {
        for (let x = 15; x < 185; x += 12) {
          pictureCtx.fillRect(x, y, 2, 2);
        }
      }

      const scanY = 65 + (time / 18) % 175;

      pictureCtx.fillStyle = "#aaa";
      pictureCtx.fillRect(15, Math.floor(scanY), 168, 2);

      label(pictureCtx, "NO TARGET", 265, "#aaa");

      label(dataCtx, "SEARCHING...", 14);
      divider(dataCtx, 38);

      let y = paragraph(
        dataCtx,
        "Move the telescope to find a celestial object.",
        58
      );

      y = paragraph(
        dataCtx,
        "DRAG: move view",
        y + 22
      );

      paragraph(
        dataCtx,
        "TURN RINGS: focus",
        y + 14
      );

      return;
    }

    const locked = state === "locked";

    // 未对焦时显示模糊轮廓
    pictureCtx.save();
    pictureCtx.imageSmoothingEnabled = false;
    pictureCtx.globalAlpha = locked ? 1 : 0.45;
    pictureCtx.filter = locked ? "none" : "blur(5px)";

    pictureCtx.drawImage(
      target.image,
      9, 65,
      180, 180
    );

    pictureCtx.restore();

    label(
      pictureCtx,
      locked ? "IDENTIFIED" : "UNRESOLVED",
      265,
      locked ? "#fff" : "#999"
    );

    if (!locked) {
      label(dataCtx, "SIGNAL DETECTED", 14);
      divider(dataCtx, 38);

      let y = paragraph(
        dataCtx,
        "Keep the object near the centre.",
        58
      );

      paragraph(
        dataCtx,
        "Turn either ring until the image is clear.",
        y + 22
      );

      return;
    }

    let y = paragraph(dataCtx, target.name, 14, "#fff");

    divider(dataCtx, y + 6);
    y += 25;

    label(dataCtx, "TYPE", y, "#888");
    y = paragraph(dataCtx, target.type, y + 19);

    label(dataCtx, "DISTANCE", y + 12, "#888");
    y = paragraph(dataCtx, target.distance, y + 31);

    divider(dataCtx, y + 8);

    y = paragraph(
      dataCtx,
      target.description,
      y + 24
    );

    paragraph(
      dataCtx,
      target.note,
      y + 15
    );
  }

  // ================= 镜头内显示天体 =================

  const originalDraw = draw;

  draw = function () {
    // 保留原来的星空、圆环、反光
    originalDraw();

    const now = performance.now();

    const centre = canvas.width / 2;
    const radius = canvas.width * 0.49;
    const innerRadius = getInnermostRadius(radius);
    const scale = radius * 0.9 * magnification;
    const focus = getFocusLevel();

    let nearest = null;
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

    for (const target of targets) {
      const x = centre + (target.x - cameraX) * scale;
      const y = centre + (target.y - cameraY) * scale;

      const distance = Math.hypot(
        x - centre,
        y - centre
      );

      const size = target.size * magnification;

      // 不在镜头附近就跳过
      if (distance > innerRadius + size) continue;

      ctx.save();

      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.55 + focus / 225;
      ctx.filter =
        `blur(${(1 - focus / 100) * 5}px)`;

      ctx.drawImage(
        target.image,
        Math.round(x - size / 2),
        Math.round(y - size / 2),
        size,
        size
      );

      ctx.restore();

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = target;
      }
    }

    ctx.restore();

    // 目标要靠近镜头中央才进入识别状态
    const centred =
      nearest &&
      nearestDistance < innerRadius * 0.42;

    currentTarget = centred ? nearest : null;

    let state = "searching";

    if (currentTarget) {
      state = "focusing";

      if (focus >= 75) {
        if (candidateId !== currentTarget.id) {
          candidateId = currentTarget.id;
          candidateSince = now;
        }

        // 保持清晰 350ms 后确认，避免一闪而过
        if (now - candidateSince >= 350) {
          state = "locked";

          if (!discovered.has(currentTarget.id)) {
            discovered.add(currentTarget.id);

            window.dispatchEvent(
              new CustomEvent("telescope:discovered", {
                detail: {
                  id: currentTarget.id,
                  name: currentTarget.name
                }
              })
            );
          }
        }
      } else {
        candidateId = null;
      }
    } else {
      candidateId = null;
    }

    // 信息窗口每 120ms 更新一次
    if (now - lastPanelUpdate >= 120) {
      updatePanels(state, currentTarget, now);
      lastPanelUpdate = now;
    }
  };

  updatePanels("searching", null, 0);
})();