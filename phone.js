(() => {
  "use strict";


// ================= 像素头像 =================

function makePixelAvatar(pattern) {
  const colors = {
    ".": "#111",
    "1": "#555",
    "2": "#aaa",
    "3": "#fff"
  };

  const pixels = pattern.map((row, y) =>
    [...row].map((color, x) =>
      `<rect x="${x}" y="${y}" width="1" height="1"
        fill="${colors[color] || colors["."]}"/>`
    ).join("")
  ).join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg"
      width="16" height="16"
      viewBox="0 0 16 16"
      shape-rendering="crispEdges">
      ${pixels}
    </svg>
  `;

  return "data:image/svg+xml;charset=utf-8,"
    + encodeURIComponent(svg);
}

const PHONE_AVATARS = {
  MOM: makePixelAvatar([
    "................",
    "................",
    "......333.......",
    ".....33333......",
    "......333.......",
    "...333222333....",
    "...333222333....",
    "...333222333....",
    "......333.......",
    ".....33333......",
    "......333.......",
    ".......1..22....",
    "....22.1222.....",
    ".....2212.......",
    ".......1........",
    "................"
  ]),

  ELAINE: makePixelAvatar([
    "................",
    "................",
    "...22......22...",
    "...232....232...",
    "...2332222332...",
    "...2222222222...",
    "..222222222222..",
    "..222222222222..",
    "..223322223322..",
    "..221122221122..",
    "..222221122222..",
    "...2222112222...",
    "....22222222....",
    ".....111111.....",
    "................",
    "................"
  ]),

  MANDY: makePixelAvatar([
    "................",
    "...........33...",
    "..........333...",
    "..........33....",
    "................",
    "......3.........",
    ".....333........",
    "....33233.......",
    "...2222222......",
    "..222222222.....",
    ".22222222222....",
    "1111111111111...",
    "11111111111111..",
    "111111111111111.",
    "................",
    "................"
  ]),

  DAD: makePixelAvatar([
    "................",
    "................",
    ".....1...1......",
    "....1...1.......",
    "................",
    "...22222222.....",
    "...2333332233...",
    "...23333322.3...",
    "...23333322.3...",
    "...2333332233...",
    "...22222222.....",
    "....222222......",
    "................",
    "..1111111111....",
    "................",
    "................"
  ]),

  SAM: makePixelAvatar([
    "................",
    "................",
    "....222.........",
    "....2332........",
    ".....232...22...",
    "......22..2332..",
    ".......2.2322...",
    "...222.2222.....",
    "...233222.......",
    "....22222.......",
    ".......2........",
    "....3333333.....",
    ".....22222......",
    ".....23222......",
    "......222.......",
    "................"
  ]),

  JULY: makePixelAvatar([
    "................",
    "................",
    ".......33.......",
    ".......33.......",
    "......2332......",
    "......2332......",
    "..333333333333..",
    "...3222222223...",
    "....32222223....",
    ".....222222.....",
    "....222..222....",
    "....23....32....",
    "...33......33...",
    "................",
    "................",
    "................"
  ])
};

// 创建头像元素，后面做聊天界面时直接调用。
function createPhoneAvatar(name) {
  const image = document.createElement("img");

  image.className = "phone-avatar";
  image.src = PHONE_AVATARS[name] || PHONE_AVATARS.Mandy;
  image.alt = name;
  image.width = 24;
  image.height = 24;
  image.draggable = false;

  return image;
}



  /* =====================================================
     一、让整个页面按整数倍缩放（所有像素点一样大，也不会出现滚动条）
     ===================================================== */
  const STAGE_W = 360, STAGE_H = 200;       // 页面是 360 × 200 个"像素格子"

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const s = Math.max(1, Math.floor(Math.min(
      (window.innerWidth * dpr) / STAGE_W,
      (window.innerHeight * dpr) / STAGE_H
    )));
    document.documentElement.style.setProperty("--px", s / dpr + "px");
  }
  fit();
  window.addEventListener("resize", fit);

  /* =====================================================
     二、可以自己改的内容（短信、联系人、通话结果……）
     ===================================================== */
  const SETTINGS = { sound: true };         // 按键声音，也可以在手机的 SETS 里开关

  // 想固定显示某个时间的话，把 null 换成 { hm: "11:57", ampm: "PM", date: "THU AUG 01" }
  const FIXED_CLOCK = null;

// ================= 短信 =================

const MESSAGES = [
  {
    from: "MOM",
    text: [
      "MOM: Did you get home?",
      "",
      "ME: Yeah, just got in.",
      "",
      "ME: I took the longer way.",
      "",
      "MOM: Good. Sleep well."
    ].join("\n")
  },

  {
    from: "MOM",
    text: [
      "MOM: How is the cat?",
      "",
      "ME: Still asleep. Sending proof.",
      "",
      "MOM: On your clean clothes again.",
      "",
      "ME: They belong to him now.",
      "",
      "MOM: And how are YOU?",
      "",
      "ME: Tired. I'm making dinner.",
      "",
      "MOM: Okay. Eat first. Call me after."
    ].join("\n")
  },

  {
    from: "MOM",
    text: [
      "ME: I still have your containers.",
      "",
      "MOM: Bring them on Sunday.",
      "",
      "ME: All four?",
      "",
      "MOM: FOUR?",
      "",
      "ME: I washed them.",
      "",
      "MOM: Good. I made soup."
    ].join("\n")
  },

  {
    from: "Elaine",
    text: [
      "Elaine: Same pizza place?",
      "",
      "ME: You said you were tired of it.",
      "",
      "Elaine: I am.",
      "",
      "ME: Seven?",
      "",
      "Elaine: Seven."
    ].join("\n")
  },

  {
    from: "Elaine",
    text: [
      "Elaine: Go look out your window.",
      "",
      "ME: Which way?",
      "",
      "Elaine: West. The clouds are pink.",
      "",
      "ME: All I can see is the next building.",
      "",
      "Elaine: Wait. Sending you a photo.",
      "",
      "ME: Oh.",
      "",
      "ME: Stay there. I'm coming down."
    ].join("\n")
  },

  {
    from: "Elaine",
    text: [
      "Elaine: Leaving at six. Don't be late.",
      "",
      "ME: Six in the morning?",
      "",
      "Elaine: I'll bring coffee.",
      "",
      "ME: The big one.",
      "",
      "Elaine: Already ordered."
    ].join("\n")
  },

  {
    from: "Elaine",
    text: [
      "ME: Your finger is in the photo.",
      "",
      "Elaine: That's how you know I took it.",
      "",
      "ME: We finally get everyone in one picture.",
      "",
      "Elaine: Including me. Technically.",
      "",
      "ME: Fine. I'm keeping it."
    ].join("\n")
  },

  {
    from: "Mandy",
    text: [
      "Mandy: First snow here.",
      "",
      "ME: You finally got your winter.",
      "",
      "Mandy: Took me ten minutes to find my gloves.",
      "",
      "ME: Where were they?",
      "",
      "Mandy: Still in the suitcase.",
      "",
      "ME: You moved two months ago.",
      "",
      "Mandy: I'm settling in slowly."
    ].join("\n")
  },

  {
    from: "Mandy",
    text: [
      "ME: Are you awake?",
      "",
      "Mandy: It's lunchtime here.",
      "",
      "ME: Right. I keep forgetting.",
      "",
      "Mandy: Can't sleep?",
      "",
      "ME: Not really.",
      "",
      "Mandy: Want to call? I'm making a sandwich.",
      "",
      "ME: You don't have to talk.",
      "",
      "Mandy: Good. My mouth is full."
    ].join("\n")
  },

  {
    from: "Mandy",
    text: [
      "ME: Found your book.",
      "",
      "Mandy: Keep it until I visit.",
      "",
      "ME: There's a train ticket inside.",
      "",
      "Mandy: Don't throw that out.",
      "",
      "ME: Bookmark?",
      "",
      "Mandy: Yeah. From when we missed our stop.",
      "",
      "ME: You said you knew where we were.",
      "",
      "Mandy: I was trying to sound calm."
    ].join("\n")
  },

  {
    from: "DAD",
    text: [
      "DAD: The internet is broken.",
      "",
      "ME: Did you restart the router?",
      "",
      "DAD: Which box is that?",
      "",
      "ME: The one with the blinking lights.",
      "",
      "DAD: Your mother fixed it.",
      "",
      "ME: What did she do?",
      "",
      "DAD: Plugged it in.",
      "",
      "DAD: Are you busy?",
      "",
      "ME: I can call."
    ].join("\n")
  },

  {
    from: "DAD",
    text: [
      "DAD: Found your old bike in the garage.",
      "",
      "ME: Does it still work?",
      "",
      "DAD: Tires need air.",
      "",
      "ME: I'll look at it next time.",
      "",
      "DAD: Already done.",
      "",
      "ME: Thanks. We could go out on Sunday.",
      "",
      "DAD: I'll check mine."
    ].join("\n")
  },

  {
    from: "SAM",
    text: [
      "SAM: Your plant has a new leaf.",
      "",
      "ME: The little one by the window?",
      "",
      "SAM: Yes. Do I turn the pot?",
      "",
      "ME: A little. It keeps leaning toward the light.",
      "",
      "SAM: Done.",
      "",
      "ME: Thank you. Back on Tuesday.",
      "",
      "SAM: No rush. It's good company."
    ].join("\n")
  },

  {
    from: "SAM",
    text: [
      "ME: Left some bread at your door.",
      "",
      "SAM: Did you bake it?",
      "",
      "ME: Yes. The bottom is a little burnt.",
      "",
      "SAM: I ate that part already.",
      "",
      "ME: And?",
      "",
      "SAM: Do you have any more?"
    ].join("\n")
  },

  {
    from: "July",
    text: [
      "July: Presentation in ten minutes.",
      "",
      "ME: You've got this.",
      "",
      "July: My hands are shaking.",
      "",
      "ME: Put the phone down. Get some water.",
      "",
      "July: Okay.",
      "",
      "July: Done.",
      "",
      "ME: The water or the presentation?",
      "",
      "July: Both. I think it went okay.",
      "",
      "ME: Tell me everything.",
      "",
      "July: First I need food."
    ].join("\n")
  },

  {
    from: "July",
    text: [
      "July: Free Saturday?",
      "",
      "ME: After two.",
      "",
      "July: Can you help me move a table?",
      "",
      "ME: How many stairs?",
      "",
      "July: Three floors.",
      "",
      "ME: July.",
      "",
      "July: There will be dumplings.",
      "",
      "ME: See you at two."
    ].join("\n")
  }
];

// ================= 联系人 =================

const CONTACTS = [
  {
    name: "MOM",
    number: "555 0101",
    type: "MOBILE",
    note: "Emergency contact"
  },
  {
    name: "DAD",
    number: "555 0105",
    type: "MOBILE",
    note: "Check texts less often. Better to call."
  },
  {
    name: "HOME",
    number: "555 0102",
    type: "LANDLINE",
    note: ""
  },
  {
    name: "ELAINE",
    number: "555 0103",
    type: "MOBILE",
    note: "Birthday: Oct 25"
  },
  {
    name: "MANDY",
    number: "555 0104",
    type: "MOBILE",
    note: "Check the time difference before calling."
  },
  {
    name: "SAM",
    number: "555 0106",
    type: "MOBILE",
    note: "Next door. Has the spare key."
  },
  {
    name: "JULY",
    number: "555 0107",
    type: "MOBILE",
    note: "Birthday: Jan 5"
  }
];

// ================= 通话记录 =================

const CALL_LOG = [
  {
    name: "MOM",
    number: "555 0101",
    note: [
      "MISSED",
      "AUG 01 20:42",
      "",
      "SAVED MESSAGE"
    ].join("\n")
  },

  {
    name: "ELAINE",
    number: "555 0103",
    note: [
      "RECEIVED",
      "AUG 01 18:16",
      "",
      "DURATION",
      "42 MIN 16 SEC"
    ].join("\n")
  },

  {
    name: "JULY",
    number: "555 0107",
    note: [
      "RECEIVED",
      "AUG 01 12:08",
      "",
      "DURATION",
      "08 MIN 34 SEC"
    ].join("\n")
  },

  {
    name: "DAD",
    number: "555 0105",
    note: [
      "DIALED",
      "JUL 31 19:30",
      "",
      "DURATION",
      "26 MIN 05 SEC"
    ].join("\n")
  },

  {
    name: "SAM",
    number: "555 0106",
    note: [
      "RECEIVED",
      "JUL 31 17:52",
      "",
      "DURATION",
      "00 MIN 48 SEC"
    ].join("\n")
  },

  {
    name: "MOM",
    number: "555 0101",
    note: [
      "RECEIVED",
      "JUL 30 18:17",
      "",
      "DURATION",
      "48 MIN 12 SEC"
    ].join("\n")
  },

  {
    name: "MANDY",
    number: "555 0104",
    note: [
      "DIALED",
      "JUL 30 02:14",
      "",
      "DURATION",
      "1 HR 02 MIN"
    ].join("\n")
  },

  {
    name: "HOME",
    number: "555 0102",
    note: [
      "DIALED",
      "JUL 29 18:06",
      "",
      "DURATION",
      "03 MIN 08 SEC"
    ].join("\n")
  },

  {
    name: "ELAINE",
    number: "555 0103",
    note: [
      "MISSED",
      "JUL 29 17:41",
      "",
      "SAVED MESSAGE"
    ].join("\n")
  },

  {
    name: "ELAINE",
    number: "555 0103",
    note: [
      "DIALED",
      "JUL 29 17:43",
      "",
      "DURATION",
      "00 MIN 12 SEC"
    ].join("\n")
  }
];

// ================= 照片 =================
// 保留你原来的全部图片路径，只增加简短标题。

const PICTURES = [
  { src: "assets/mount.jpg",    name: "WE MADE IT" },
  { src: "assets/cat.jpg",      name: "STILL ASLEEP" },
  { src: "assets/run.jpg",      name: "WAIT FOR ME" },
  { src: "assets/pizza.jpg",    name: "SAME PLACE" },
  { src: "assets/bird.jpg",     name: "LOOK AT THIS" },
  { src: "assets/lake.jpg",     name: "OUR WALK" },
  { src: "assets/snow.jpg",     name: "FROM Mandy" },
  { src: "assets/roadtrip.jpg", name: "SIX AM" },
  { src: "assets/daisy.jpg",    name: "FOR MOM" },
  { src: "assets/beach.jpg",    name: "NEXT SUMMER?" },
  { src: "assets/cloud.jpg",    name: "FROM Elaine" },
  { src: "assets/city.jpg",     name: "ON MY WAY" },
  { src: "assets/finger.jpg",   name: "KEEP THIS ONE" }
];

// ================= 备忘录 =================

const NOTES = [
  {
    title: "PASSWORDS",
    text: [
      "photo site",
      "smallhours",
      "bluecup27!",
      "",
      "or Bluecup27!",
      "",
      "library PIN",
      "0418"
    ].join("\n")
  },

  {
    title: "WIFI",
    text: [
      "wifi",
      "windowseat",
      "",
      "Mom's wifi",
      "on the bottom of the router",
      "",
      "photo somewhere in camera roll"
    ].join("\n")
  },

  {
    title: "GET",
    text: [
      "dish soap",
      "rice",
      "cat food",
      "light bulb - small one",
      "tomatoes"
    ].join("\n")
  },

  {
    title: "SUNDAY",
    text: [
      "containers x4",
      "Dad's book",
      "",
      "bus 10:40",
      "or 11:15"
    ].join("\n")
  },

  {
    title: "BIRTHDAYS",
    text: [
      "Mom - May 12",
      "gardening scissors?",
      "",
      "July - Jan 5",
      "Elaine - Oct 25"
    ].join("\n")
  },

  {
    title: "ELAINE",
    text: [
      "no mushrooms",
      "extra cheese",
      "",
      "train tickets",
      "owe her 24"
    ].join("\n")
  },

  {
    title: "DRAFT",
    text: [
      "Hey, sorry I've been quiet.",
      "",
      "Nothing happened. I kept thinking I'd reply when I had more to say.",
      "",
      "Then it felt weird that I'd waited so long."
    ].join("\n")
  },

  {
    title: "JUL 18",
    text: [
      "Went out for milk and ended up by the water.",
      "",
      "Sat there for a while. It was cooler than the apartment.",
      "",
      "Milk tomorrow."
    ].join("\n")
  },

  {
    title: "JUL 22",
    text: [
      "Dinner at home.",
      "",
      "Dad was looking for a photo of his old car. Found a whole box under the bed.",
      "",
      "Brought a few back with me."
    ].join("\n")
  },

{
  title: "UNTITLED",
  text: [
    "the light across the street",
    "stays on after mine",
    "",
    "someone else is still awake",
    "hanging something on the line",
    "",
    "line / time / mine",
    "",
    "too many rhymes",
    "",
    "maybe no second verse"
  ].join("\n")
},


  {
    title: "JUL 28",
    text: [
      "Talked to Mandy for an hour.",
      "",
      "She showed me the apartment but the connection kept freezing.",
      "",
      "Her kitchen is yellow."
    ].join("\n")
  },

  {
    title: "BREAD",
    text: [
      "200 degrees",
      "check at 25 min",
      "",
      "last time: 35 was too long",
      "",
      "Sam wants half"
    ].join("\n")
  },

  {
    title: "THE SONG",
    text: [
      "song in the shop",
      "",
      "something about a window",
      "woman singing",
      "slow drums",
      "",
      "Tuesday around 4"
    ].join("\n")
  },

  {
    title: "SOUP",
    text: [
      "Mom's soup",
      "",
      "tomatoes",
      "2 eggs",
      "spring onion",
      "",
      "She puts the tomatoes in first.",
      "",
      "Forgot to ask about the water."
    ].join("\n")
  },

  {
    title: "PHOTO SITE",
    text: [
      "subscription ends Aug 15",
      "",
      "old albums",
      "shared folder",
      "",
      "camping video might be on Elaine's account"
    ].join("\n")
  },

  {
    title: "AUG 01",
    text: [
      "Nothing much today.",
      "",
      "Work. Groceries. Long call with Elaine.",
      "",
      "She was waiting for her laundry. I was making rice."
    ].join("\n")
  }
];

// ================= 拨号结果 =================
// 显示保存的旧留言文字，不代表有人实时接听。
// 没写在这里的号码继续显示 NO ANSWER。

const CALLS = {
  "5550101": [
    "SAVED MESSAGE",
    "",
    "Got home?",
    "Call me when",
    "you can."
  ],

  "5550103": [
    "SAVED MESSAGE",
    "",
    "Hey, it's me.",
    "Nothing urgent.",
    "Call me back."
  ]
};

  /* =====================================================
     三、手机里的应用（菜单里的 9 个图标）
     ===================================================== */
  const APPS = [
    {
  id: "msg",
  label: "MSG",
  title: "MESSAGES",
  type: "list",

  items: () => {
    const conversations = new Map();

    for (const message of MESSAGES) {
      // 同时兼容 MOM 和之前的 MOM / HOME 写法。
      const sender = message.from.split("/")[0].trim();

      if (!conversations.has(sender)) {
        conversations.set(sender, []);
      }

      conversations.get(sender).push(message.text);
    }

    return Array.from(
      conversations,
      ([sender, records]) => ({
        label: sender,
        text: records.join("\n\n-------------\n\n")
      })
    );
  }
},
    {
  id: "name",
  label: "NAME",
  title: "CONTACTS",
  type: "list",

  items: () => CONTACTS.map(contact => ({
    label: contact.name,
    number: contact.number,

    text: [
      contact.type,
      contact.number,

      ...(contact.note
        ? ["", "NOTE", contact.note]
        : [])
    ].join("\n")
  }))
},
    {
  id: "log",
  label: "LOG",
  title: "CALLS",
  type: "list",

  items: () => CALL_LOG.map(call => ({
    label: call.name,
    number: call.number,
    text: [
      call.number,
      "",
      call.note
    ].join("\n")
  }))
},
    { id: "note", label: "NOTE", title: "NOTES", type: "list",
      items: () => NOTES.map((n) => ({ label: n.title, text: n.text })) },
    {
      id: "pics",
      label: "PICS",
      title: "PICTURES",
      type: "gallery"
    },
    { id: "clok", label: "CLOK", title: "CLOCK", type: "clock" },
    { id: "scop", label: "SCOP", title: "SCOPE", type: "text", text: "NO SIGNAL" },
    { id: "sets", label: "SETS", title: "SETTINGS", type: "list",
      items: () => [{ label: "SOUND " + (SETTINGS.sound ? "ON" : "OFF"), toggle: () => { SETTINGS.sound = !SETTINGS.sound; } }] },
    { id: "info", label: "INFO", title: "INFO", type: "text", text: "PIXEL PHONE\nVERSION 1.0" },
  ];
  const APP_BY_ID = Object.fromEntries(APPS.map((a) => [a.id, a]));

  /* =====================================================
     四、屏幕和按键逻辑
     ===================================================== */
  const COLS = 18;                          // 一行 13 个字
  let VISIBLE = 9;                       // 列表一屏能显示 9 行

  const viewEl = document.getElementById("view");
  const softL = document.getElementById("soft-l");
  const softR = document.getElementById("soft-r");

  let stack = [{ name: "home" }];
  let callTimer = 0;
  const current = () => stack[stack.length - 1];
  const isDigit = (k) => /^[0-9*#]$/.test(k);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // 把一段话按每行 13 个字折行
  function wrap(text, cols = COLS) {
    const out = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      for (let word of para.split(" ")) {
        while (word.length > cols) {
          if (line) { out.push(line); line = ""; }
          out.push(word.slice(0, cols));
          word = word.slice(cols);
        }
        if (!line) line = word;
        else if ((line + " " + word).length <= cols) line += " " + word;
        else { out.push(line); line = word; }
      }
      out.push(line);
    }
    return out;
  }

  const WEEK = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  function clock() {
    if (FIXED_CLOCK) return FIXED_CLOCK;
    const d = new Date();
    const h = d.getHours();
    return {
      hm: `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`,
      ampm: h >= 12 ? "PM" : "AM",
      date: `${WEEK[d.getDay()]} ${MONTH[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}`,
    };
  }

  const digitsOf = (s) => String(s).replace(/\D/g, "");
  const contactName = (num) => (CONTACTS.find((c) => digitsOf(c.number) === digitsOf(num)) || {}).name;

  // ---------- 跳转 ----------
  function leave(s) { if (s.name === "calling") clearTimeout(callTimer); }
  function go(screen) { stack.push(screen); draw(); }
  function back() { if (stack.length > 1) leave(stack.pop()); draw(); }
  function home() { stack.forEach(leave); stack = [{ name: "home" }]; draw(); }

function openApp(app) {
  if (app.type === "gallery") {
    go({
      name: "gallery",
      index: 0
    });
  } else if (app.type === "list") {
    go({
      name: "list",
      app,
      items: app.items(),
      sel: 0,
      top: 0
    });
  } else if (app.type === "clock") {
    go({ name: "clock" });
  } else {
    go({
      name: "text",
      title: app.title,
      lines: wrap(app.text),
      top: 0
    });
  }
}

  function startCall(number, name) {
    const digits = digitsOf(number);
    const s = { name: "calling", number, label: name || contactName(number) || number, phase: "dialing", lines: [] };
    go(s);
    callTimer = setTimeout(() => {
      if (current() !== s) return;
      s.phase = "result";
      s.lines = wrap(CALLS[digits] ? CALLS[digits].join("\n") : "NO ANSWER");
      draw();
    }, 2400);
  }

  // ---------- 每个画面：怎么画 + 按键怎么响应 ----------

// 手机主人自己的头像
PHONE_AVATARS.ME = makePixelAvatar([
  "................",
  "................",
  "......2222......",
  ".....222222.....",
  ".....233332.....",
  ".....233332.....",
  "......3333......",
  ".......33.......",
  ".....222222.....",
  "....22222222....",
  "...2222222222...",
  "...2222222222...",
  "...2222222222...",
  "................",
  "................",
  "................"
]);

// 把正文中的发言人标签转换成头像信息
function buildPhoneChatRows(rawText, contact) {
  const rows = [];
  let speaker = contact.split("/")[0].trim();

  for (const rawLine of rawText.split("\n")) {
    const line = rawLine.trim();

    if (!line || /^-+$/.test(line)) {
      if (rows.length && !rows[rows.length - 1].gap) {
        rows.push({ gap: true });
      }
      continue;
    }

    const match = line.match(/^([^:]+):\s*(.*)$/);

    if (match) {
      speaker = match[1].trim().toUpperCase();
    }

    const body = match ? match[2] : line;

    wrap(body, COLS - 2).forEach((text, i) => {
      rows.push({
        text,
        speaker,
        first: i === 0
      });
    });
  }

  return rows;
}

  const SCREENS = {
gallery: {
  view(s) {
    if (!PICTURES.length) {
      return {
        html: '<div class="empty">NO PICTURES</div>',
        soft: ["", "BACK"]
      };
    }

    const picture = PICTURES[s.index];

    return {
      html: `
        <div class="phone-gallery">
          <div class="title">
            <span>PICS</span>
            <span>${s.index + 1}/${PICTURES.length}</span>
          </div>

          <div class="phone-photo-area">
            <img
              class="phone-photo"
              src="${esc(picture.src)}"
              alt="${esc(picture.name)}"
            >
          </div>

          <div class="phone-photo-name">
            ${esc(picture.name)}
          </div>
        </div>
      `,
      soft: ["NEXT", "BACK"]
    };
  },

  key(s, k) {
    if (k === "soft-r" || k === "c") {
      return back();
    }

    if (k === "end") {
      return home();
    }

    if (!PICTURES.length) return;

    if (
      k === "right" ||
      k === "down" ||
      k === "soft-l" ||
      k === "ok"
    ) {
      s.index = (s.index + 1) % PICTURES.length;
    } else if (k === "left" || k === "up") {
      s.index =
        (s.index - 1 + PICTURES.length) % PICTURES.length;
    } else {
      return;
    }

    draw();
  }
},

    home: {
      view() {
        const t = clock();
        return {
          html: `<div class="face"><div class="clock">${t.hm}</div><div class="sub">${t.ampm}<br>${t.date}</div></div>`,
          soft: ["MENU", "NAMES"],
        };
      },
      key(s, k) {
        if (isDigit(k)) go({ name: "dial", number: k });
        else if (k === "ok" || k === "soft-l") go({ name: "menu", sel: 0 });
        else if (k === "soft-r") openApp(APP_BY_ID.name);
        else if (k === "call") openApp(APP_BY_ID.log);
      },
    },

    menu: {
      view(s) {
        const cells = APPS.map((a, i) =>
          `<div class="cell${i === s.sel ? " sel" : ""}"><i class="ico" style="--g: var(--ico-${a.id})"></i><span>${a.label}</span></div>`
        ).join("");
        return { html: `<div class="menu">${cells}</div>`, soft: ["SELECT", "BACK"] };
      },
      key(s, k) {
        const n = APPS.length;
        if (k === "left") s.sel = s.sel % 3 === 0 ? Math.min(s.sel + 2, n - 1) : s.sel - 1;
        else if (k === "right") s.sel = s.sel % 3 === 2 || s.sel === n - 1 ? s.sel - (s.sel % 3) : s.sel + 1;
        else if (k === "up") s.sel = (s.sel - 3 + n) % n;
        else if (k === "down") s.sel = (s.sel + 3) % n;
        else if (k === "ok" || k === "soft-l") return openApp(APPS[s.sel]);
        else if (/^[1-9]$/.test(k)) { if (APPS[+k - 1]) openApp(APPS[+k - 1]); return; }
        else if (k === "soft-r" || k === "c") return back();
        else if (k === "end") return home();
        draw();
      },
    },

    list: {
      view(s) {
        const n = s.items.length;
        const rows = s.items.slice(s.top, s.top + VISIBLE).map((it, i) =>
          `<div class="row${s.top + i === s.sel ? " sel" : ""}">${esc(it.label.slice(0, COLS - 1))}</div>`
        ).join("");
        return {
          html: `<div class="title"><span>${esc(s.app.title)}</span><span>${n ? s.sel + 1 + "/" + n : ""}</span></div>` +
                (rows || `<div class="empty">EMPTY</div>`),
          soft: [s.app.id === "sets" ? "TOGGLE" : "OPEN", "BACK"],
        };
      },
      key(s, k) {
        const n = s.items.length, it = s.items[s.sel];
        if (k === "up" || k === "down") {
          if (!n) return;
          s.sel = (s.sel + (k === "up" ? -1 : 1) + n) % n;
          if (s.sel < s.top) s.top = s.sel;
          if (s.sel >= s.top + VISIBLE) s.top = s.sel - VISIBLE + 1;
        } else if (k === "ok" || k === "soft-l") {
          if (!it) return;
          if (it.toggle) { it.toggle(); s.items = s.app.items(); }
          else return go({
  name: "text",
  title: it.label,

  lines: s.app.id === "msg"
    ? buildPhoneChatRows(it.text, it.label)
    : wrap(it.text),

  top: 0,
  isChat: s.app.id === "msg"
});
        } else if (k === "call") {
          if (it && it.number) return startCall(it.number, it.label);
          return;
        } else if (k === "soft-r" || k === "c") return back();
        else if (k === "end") return home();
        else return;
        draw();
      },
    },

    text: {
      view(s) {
  const visible = s.lines.slice(
    s.top,
    s.top + VISIBLE
  );

  let rows;

  if (s.isChat) {
    rows = visible.map((line, i) => {
  if (line.gap) return '<div class="row"></div>';

  const isMe = line.speaker.trim().toUpperCase() === "ME";
  const source = PHONE_AVATARS[line.speaker];

  const start = line.first || i === 0;
  const next = visible[i + 1];

  const end =
    !next ||
    next.gap ||
    next.first ||
    next.speaker !== line.speaker;

  const avatar = source && start
    ? `<img
         class="message-avatar"
         src="${esc(source)}"
         alt="${esc(line.speaker)}"
       >`
    : '<span class="message-avatar-space"></span>';

// 找到这条完整消息的起止位置
let messageStart = s.top + i;

while (
  messageStart > 0 &&
  !s.lines[messageStart].first &&
  !s.lines[messageStart - 1].gap
) {
  messageStart--;
}

let messageEnd = messageStart + 1;

while (
  messageEnd < s.lines.length &&
  !s.lines[messageEnd].gap &&
  !s.lines[messageEnd].first
) {
  messageEnd++;
}

// 用这条消息最长一行的长度计算气泡宽度
const bubbleChars = Math.max(
  1,
  ...s.lines
    .slice(messageStart, messageEnd)
    .map(row => [...(row.text || "")].length)
);

  const classes = [
    "message-line",
    isMe ? "is-me" : "",
    start ? "bubble-start" : "",
    end ? "bubble-end" : ""
  ].filter(Boolean).join(" ");

  return `
    <div class="${classes}">
      ${avatar}
      <span class="message-line-text" style="--bubble-chars: ${bubbleChars}">
        <span class="message-bubble-text">${esc(line.text)}</span>
      </span>
    </div>
  `;
}).join("");
  } else {
    rows = visible.map(line =>
      `<div class="row">${esc(line)}</div>`
    ).join("");
  }

  return {
    html: `
      <div class="title">
        <span>${esc(s.title.slice(0, COLS))}</span>
      </div>
      ${rows}
    `,
    soft: ["", "BACK"]
  };
},
      key(s, k) {
        const max = Math.max(0, s.lines.length - VISIBLE);
        if (k === "up") s.top = Math.max(0, s.top - 1);
        else if (k === "down") s.top = Math.min(max, s.top + 1);
        else if (k === "soft-r" || k === "c" || k === "ok") return back();
        else if (k === "end") return home();
        else return;
        draw();
      },
    },

    clock: {
      view() {
        const t = clock();
        return {
          html: `<div class="title"><span>CLOCK</span></div><div><div class="face" style="top: calc(var(--px) * 28)"><div class="clock">${t.hm}</div><div class="sub">${t.ampm}<br>${t.date}</div></div></div>`,
          soft: ["", "BACK"],
        };
      },
      key(s, k) {
        if (k === "soft-r" || k === "c" || k === "ok") back();
        else if (k === "end") home();
      },
    },

    dial: {
      view(s) {
        return {
          html: `<div class="title"><span>DIAL</span></div><div class="dial"><div class="num">${esc(s.number.slice(-COLS + 1))}</div></div>`,
          soft: ["CALL", "CLEAR"],
        };
      },
      key(s, k) {
        if (isDigit(k)) { if (s.number.length < 20) s.number += k; }
        else if (k === "c" || k === "soft-r") { s.number = s.number.slice(0, -1); if (!s.number) return back(); }
        else if (k === "call" || k === "soft-l" || k === "ok") { if (s.number) startCall(s.number); return; }
        else if (k === "end") return home();
        else return;
        draw();
      },
    },

    calling: {
      view(s) {
        const body = s.phase === "dialing"
          ? `<div class="state">CALLING<span class="dots"><i>.</i><i>.</i><i>.</i></span></div>`
          : `<div class="lines">${s.lines.map((l) => `<div>${esc(l)}</div>`).join("")}</div>`;
        return { html: `<div class="calling"><div class="who">${esc(s.label.slice(0, COLS))}</div>${body}</div>`, soft: ["", "END"] };
      },
      key(s, k) { if (k === "end" || k === "soft-r" || k === "c") home(); },
    },
  };

function applyPhotoFilter() {
  const CONTRAST = 1.8;   // 对比度：1 正常，越大黑白反差越强
const BRIGHTNESS = -10;   // 亮度：正数变亮，负数变暗，例如 20 / -20
const DITHER = 40;      // 点阵颗粒：0 关闭，越大越明显
const GRAY_LEVELS = 5;  // 灰阶数量：2 纯黑白，4 四级灰，8 更细腻
  const image = viewEl.querySelector("img.phone-photo");
  if (!image) return;

  function convert() {
    if (!image.naturalWidth || !image.isConnected) return;

    // 数值越小，像素块越大
    const resolution = 64;

    const scale =
      resolution /
      Math.max(image.naturalWidth, image.naturalHeight);

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(
      1,
      Math.round(image.naturalWidth * scale)
    );

    canvas.height = Math.max(
      1,
      Math.round(image.naturalHeight * scale)
    );

    canvas.className = "phone-photo";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", image.alt);

    const ctx = canvas.getContext("2d");

    // 透明区域铺黑底
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const pixels = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height
    );

    // 有序抖动，形成老式屏幕的像素颗粒
    const pattern = [
      0, 8, 2, 10,
      12, 4, 14, 6,
      3, 11, 1, 9,
      15, 7, 13, 5
    ];

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const i = (y * canvas.width + x) * 4;

        let gray =
          pixels.data[i] * 0.299 +
          pixels.data[i + 1] * 0.587 +
          pixels.data[i + 2] * 0.114;

        // 对比度
gray = (gray - 128) * CONTRAST + 128 + BRIGHTNESS;

const noise =
  (pattern[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * DITHER;

gray = Math.max(0, Math.min(255, gray + noise));

const step = 255 / (GRAY_LEVELS - 1);
gray = Math.round(gray / step) * step;

        pixels.data[i] = gray;
        pixels.data[i + 1] = gray;
        pixels.data[i + 2] = gray;
      }
    }

    ctx.putImageData(pixels, 0, 0);
    image.replaceWith(canvas);
  }

  image.addEventListener("load", convert, { once: true });

  if (image.complete && image.naturalWidth) {
    convert();
  }
}

function draw() {
  const s = current();

  // 每次进入一段聊天，第一次显示时定位到底部
  const openAtBottom =
    s.name === "text" &&
    s.isChat &&
    !s.chatOpened;

  viewEl.className = "view s-" + s.name;

  let v = SCREENS[s.name].view(s);
  viewEl.innerHTML = v.html;

  if (s.name === "text") {
    const title = viewEl.querySelector(".title");
    const row =
      viewEl.querySelector(".message-line") ||
      viewEl.querySelector(".row");

    const titleHeight = title
      ? title.getBoundingClientRect().height
      : 0;

    const rowHeight = row
      ? row.getBoundingClientRect().height
      : 0;

    if (rowHeight > 0) {
      VISIBLE = Math.max(
        1,
        Math.floor(
          (viewEl.clientHeight - titleHeight) / rowHeight
        )
      );
    }

    const maxTop = Math.max(0, s.lines.length - VISIBLE);

    if (openAtBottom) {
      s.top = maxTop;
      s.chatOpened = true;
    } else {
      s.top = Math.max(0, Math.min(s.top, maxTop));
    }

    v = SCREENS[s.name].view(s);
    viewEl.innerHTML = v.html;

    // 只有内容超过一屏时才显示滚动条
    if (s.isChat && maxTop > 0) {
      const trackHeight = Math.max(
        0,
        viewEl.clientHeight - titleHeight
      );

      const thumbHeight = Math.min(
        trackHeight,
        Math.max(6, trackHeight * VISIBLE / s.lines.length)
      );

      const thumbTop =
        (trackHeight - thumbHeight) * s.top / maxTop;

      const bar = document.createElement("div");
      bar.className = "chat-scrollbar";
      bar.setAttribute("aria-hidden", "true");
      bar.style.top = `${titleHeight}px`;

      const thumb = document.createElement("div");
      thumb.className = "chat-scrollbar-thumb";
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.top = `${thumbTop}px`;

      bar.appendChild(thumb);
      viewEl.appendChild(bar);
    }
  } else {
    VISIBLE = 9;
    v = SCREENS[s.name].view(s);
    viewEl.innerHTML = v.html;
  }

  if (s.name === "gallery") {
    applyPhotoFilter();
  }

// 底部提示与实际按键保持一致
const hints = {
  home: ["MENU", ""],
  gallery: ["", "BACK"],
  text: ["", "BACK"],
  clock: ["", "BACK"],
  calling: ["", "BACK"]
};

const soft = hints[s.name] || v.soft;

softL.textContent = soft[0];
softR.textContent = soft[1];

// 记录玩家真正打开过哪些内容
const inspectionParent = stack[stack.length - 2];

let inspectionSection = null;

if (s.name === "gallery") {
  inspectionSection = "photos";
} else if (s.name === "text" && s.isChat) {
  inspectionSection = "messages";
} else if (
  s.name === "text" &&
  inspectionParent?.app?.id === "note"
) {
  inspectionSection = "notes";
}

window.PhoneInspection?.visit(inspectionSection);

}

// 浏览器尺寸变化时也自动重新计算
window.addEventListener("resize", draw);
  // ---------- 按键声音 ----------
  let audio;
  function beep(k) {
    if (!SETTINGS.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      const i = "0123456789*#".indexOf(k);
      o.type = "square";
      o.frequency.value = i >= 0 ? 520 + i * 45 : 440;
      g.gain.value = 0.03;
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.045);
    } catch (e) { /* 浏览器不支持声音就算了 */ }
  }

function press(k) {
  const s = current();

  // 挂断键 / Esc：回到首页
  if (k === "end") {
    beep(k);
    return home();
  }

  // BACK / Backspace：返回上一层
  if (k === "c" || k === "soft-r") {
    if (s.name === "home") return;

    beep(k);

    // 输入号码时，先删除一位
    if (s.name === "dial") {
      return SCREENS.dial.key(s, k);
    }

    return back();
  }

  // 阅读页面：确认键不再退出
  if (
    (s.name === "text" || s.name === "clock") &&
    (k === "ok" || k === "soft-l")
  ) {
    return;
  }

  // 图片页面：只用左右键切换
  if (
    s.name === "gallery" &&
    k !== "left" &&
    k !== "right"
  ) {
    return;
  }

  beep(k);
  SCREENS[s.name].key(s, k);
}

  // ---------- 鼠标 / 触摸点键盘（右边那张斜着看的键盘特写）----------
  const pad = Keypad.init({ canvas: document.getElementById("keypad"), onPress: (k) => press(k) });

  // ---------- 电脑键盘也能按 ----------
  const KEYMAP = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    Enter: "ok", Backspace: "c", Escape: "end", " ": "call",
    z: "soft-l", Z: "soft-l", x: "soft-r", X: "soft-r",
  };
  const REPEATABLE = ["up", "down", "left", "right", "c"];

  const flash = (k) => pad.flash(k);

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = KEYMAP[e.key] || (isDigit(e.key) ? e.key : null);
    if (!k) return;
    e.preventDefault();
    if (e.repeat && !REPEATABLE.includes(k)) return;
    flash(k);
    press(k);
  });

  // 主屏幕和时钟每秒刷新一次
  setInterval(() => {
    const n = current().name;
    if (n === "home" || n === "clock") draw();
  }, 1000);

  draw();



let topZIndex = 10;

document.querySelectorAll(".win").forEach((win) => {
  const titleBar = win.querySelector(".win-title");
  if (!titleBar) return;

  let drag = null;

  titleBar.addEventListener("pointerdown", (event) => {
    // 点击标题栏按钮时不拖动窗口
    if (event.target.closest("button")) return;

    drag = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      left: win.offsetLeft,
      top: win.offsetTop
    };

    win.style.zIndex = ++topZIndex;
    titleBar.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  titleBar.addEventListener("pointermove", (event) => {
    if (!drag) return;

    const unit =
      parseFloat(getComputedStyle(win).getPropertyValue("--u")) || 1;

    const x = drag.left + event.clientX - drag.pointerX;
    const y = drag.top + event.clientY - drag.pointerY;

    win.style.left = `${Math.round(x / unit) * unit}px`;
    win.style.top = `${Math.round(y / unit) * unit}px`;
  });

  const stopDragging = () => {
    drag = null;
  };

  titleBar.addEventListener("pointerup", stopDragging);
  titleBar.addEventListener("pointercancel", stopDragging);
});

window.phone = { press, home, pad };
})();