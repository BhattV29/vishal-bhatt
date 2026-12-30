/* The pictures on the skill cards, drawn in code, one function per skill, on a sheet of 960 x 600.
   The key is the data-art of the card in index.html. js/skills.js puts them on the page and into the moving scenes. */
window.skillArt = (() => {
  const W = 960, H = 600, FONT = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
  let c;
  const ground = colour => { c.fillStyle = colour; c.fillRect(0, 0, W, H); };
  const text = (words, x, y, size, colour, align = "left", gap = .98) => {
    c.font = `500 ${size}px ${FONT}`; c.letterSpacing = `${-.035 * size}px`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = colour;
    String(words).split("\n").forEach((w, i) => c.fillText(w, x, y + i * size * gap));
  };
  const box = (x, y, w, h, r, fill, edge, thick = 6) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = thick; c.stroke(); } };
  const ball = (x, y, r, fill, edge, thick = 6) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = thick; c.stroke(); } };
  const line = (points, colour, thick = 6, dash = []) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = colour; c.lineWidth = thick; c.lineCap = c.lineJoin = "round"; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
  const arrow = (points, colour, thick = 6, head = 18) => {
    line(points, colour, thick); const [a, b] = points.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    line([-1, 1].map(s => [b[0] - Math.cos(t + s * .6) * head, b[1] - Math.sin(t + s * .6) * head]).toSpliced(1, 0, b), colour, thick);
  };
  const tick = (x, y, s, colour, thick = 10) => line([[x - s, y], [x - s * .25, y + s * .7], [x + s, y - s * .75]], colour, thick);
  const turned = (x, y, angle, paint) => { c.save(); c.translate(x, y); c.rotate(angle); paint(); c.restore(); };
  const arc = (x, y, r, from, to, colour, thick) => { c.beginPath(); c.arc(x, y, r, from, to); c.strokeStyle = colour; c.lineWidth = thick; c.lineCap = "butt"; c.stroke(); };

  const cards = {
    usecase() {
      ground("#1f3fff"); text("Use Case", 48, 160, 150, "#fff"); text("UML", 912, 100, 44, "#b9c5ff", "right");
      ball(150, 318, 38, null, "#fff", 9); line([[150, 356], [150, 462]], "#fff", 9); line([[88, 398], [212, 398]], "#fff", 9); line([[96, 544], [150, 462], [204, 544]], "#fff", 9);
      box(372, 226, 540, 330, 18, "#1631d6");
      [[300, "Log in"], [391, "Send payment"], [482, "See history"]].forEach(([y, w], i) => {
        line([[232, 398], [450, y]], "#b9c5ff", 5); c.beginPath(); c.ellipse(642, y, 192, 37, 0, 0, 7); c.fillStyle = i === 1 ? "#ffd23c" : "#fff"; c.fill(); text(w, 642, y + 12, 34, "#0b1238", "center");
      });
    },
    documents() {
      ground("#efece3");
      [["BRD", "#e8421f", "#fff", -.07], ["FRD", "#1f3fff", "#fff", -.02], ["FSD", "#ffc22e", "#141414", .03], ["SRS", "#141414", "#fff", .08]].forEach(([w, back, ink, a], i) => turned(156 + i * 216, 316 + [16, -14, 12, -8][i], a, () => {
        c.shadowColor = "#0003"; c.shadowBlur = 26; c.shadowOffsetY = 10; box(-122, -220, 244, 440, 14, back); c.shadowColor = "transparent"; text(w, -96, -104, 104, ink);
        [0, 1, 2, 3, 4, 5].forEach(k => { c.globalAlpha = .55; line([[-94, -30 + k * 40], [[84, 60, 92, 34, 78, 10][(k + i) % 6], -30 + k * 40]], ink, 9); }); c.globalAlpha = 1;
      }));
    },
    epics() {
      ground("#5626d3"); text("Epics", 40, 246, 270, "#e4d8ff");
      box(48, 308, 864, 84, 16, "#ffd23c"); [[48, 270], [334, 370], [720, 192]].forEach(([x, w]) => box(x, 408, w, 66, 14, "#ff8a5c"));
      let x = 48; [120, 134, 108, 124, 106, 92, 84].forEach(w => { box(x, 490, w, 54, 12, "#e4d8ff"); x += w + 16; });
    },
    elicitation() {
      ground("#a8c653"); text("Requirement\nElicitation\n& Gathering", 48, 122, 86, "#14200a");
      const bubble = (x, y, w, h, colour, tail) => { box(x, y, w, h, 44, colour); c.beginPath(); c.moveTo(x + tail, y + h - 8); c.lineTo(x + tail - 8, y + h + 44); c.lineTo(x + tail + 58, y + h - 8); c.fillStyle = colour; c.fill(); };
      bubble(560, 72, 340, 214, "#14200a", 230); text("?", 730, 240, 190, "#a8c653", "center");
      bubble(382, 334, 316, 158, "#fff", 60); [0, 1, 2].forEach(i => ball(472 + i * 68, 413, 17, "#14200a"));
      bubble(734, 350, 178, 124, "#e8421f", 96); tick(823, 412, 28, "#fff", 13);
    },
    testing() {
      ground("#ff5a1f"); text("Manual\nTesting", 48, 158, 142, "#fff"); text("UAT", 48, 552, 92, "#ffd7c4");
      turned(708, 306, .05, () => {
        c.shadowColor = "#0004"; c.shadowBlur = 34; c.shadowOffsetY = 14; box(-188, -238, 376, 476, 22, "#fff"); c.shadowColor = "transparent";
        [0, 1, 2, 3].forEach(i => { const y = -168 + i * 110; box(-150, y - 32, 64, 64, 14, i < 3 ? "#0f8f5f" : null, i < 3 ? null : "#141414", 6); if (i < 3) tick(-118, y, 18, "#fff", 9); line([[-56, y - 12], [[136, 104, 142, 90][i], y - 12]], "#141414", 10); line([[-56, y + 16], [[70, 40, 84, 26][i], y + 16]], "#b9b9bd", 10); });
      });
      c.beginPath(); [[596, 446], [596, 556], [622, 532], [642, 576], [664, 566], [645, 523], [680, 521]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = "#141414"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 6; c.stroke();
    },
    stories() {
      ground("#ff9dbb"); text("User\nStories", 48, 140, 128, "#3a0719");
      turned(692, 392, -.06, () => { box(-216, -146, 460, 320, 12, "#e8587f"); });
      turned(688, 380, .035, () => {
        c.shadowColor = "#3a071944"; c.shadowBlur = 28; c.shadowOffsetY = 10; box(-230, -160, 460, 320, 12, "#fff6cf"); c.shadowColor = "transparent";
        [["As a", 190], ["I want", 130], ["So that", 170]].forEach(([w, l], i) => { text(w, -198, -78 + i * 92, 56, "#3a0719"); line([[8, -92 + i * 92], [l, -92 + i * 92]], "#e8587f", 12); });
      });
    },
    methods() {
      ground("#bfe1ff"); text("Agile & Waterfall", 48, 138, 114, "#0b1f3a"); text("Methodologies", 48, 204, 54, "#0b1f3a");
      arc(232, 408, 112, -.4, 2.5, "#1f3fff", 34); arc(232, 408, 112, 2.75, 5.65, "#e8421f", 34);
      [[2.5, "#1f3fff"], [5.65, "#e8421f"]].forEach(([a, colour]) => turned(232 + Math.cos(a) * 112, 408 + Math.sin(a) * 112, a + Math.PI / 2, () => { c.beginPath(); c.moveTo(-4, -40); c.lineTo(46, 0); c.lineTo(-4, 40); c.fillStyle = colour; c.fill(); }));
      [0, 1, 2, 3].forEach(i => { const x = 462 + i * 112, y = 262 + i * 76; box(x, y, 124, 58, 10, ["#0b1f3a", "#1f3fff", "#5a8bff", "#fff"][i]); if (i < 3) arrow([[x + 140, y + 28], [x + 176, y + 28], [x + 176, y + 64]], "#0b1f3a", 6, 14); });
    },
    process() {
      ground("#0c3527"); text("Process\nModelling", 48, 136, 124, "#d9f56a"); const g = "#d9f56a";
      ball(94, 426, 30, g); arrow([[134, 426], [186, 426]], g); box(204, 380, 158, 92, 14, "#fff"); arrow([[372, 426], [424, 426]], g);
      turned(500, 426, Math.PI / 4, () => box(-46, -46, 92, 92, 10, "#ff8a3c")); text("?", 500, 446, 58, "#0c3527", "center");
      arrow([[500, 350], [500, 296], [616, 296]], g); arrow([[500, 502], [500, 540], [616, 540]], g); box(634, 252, 158, 88, 14, "#fff"); box(634, 490, 158, 88, 14, "#fff");
      arrow([[802, 296], [872, 296], [872, 376]], g); arrow([[802, 534], [872, 534], [872, 476]], g); ball(872, 426, 32, null, g, 10); ball(872, 426, 16, g);
      [[230, 412, 100], [230, 440, 66], [660, 282, 104], [660, 310, 70], [660, 520, 104], [660, 548, 60]].forEach(([x, y, l]) => line([[x, y], [x + l, y]], "#0c3527", 9));
    },
    gap() {
      ground("#111113"); text("Gap", 48, 158, 146, "#fff"); text("Analysis", 912, 158, 146, "#ff5a1f", "right");
      box(-20, 330, 342, 300, 12, "#fff"); box(600, 250, 400, 380, 12, "#ff5a1f"); text("Today", 48, 418, 60, "#111113"); text("Goal", 640, 338, 60, "#111113");
      line([[336, 330], [586, 256]], "#ffd23c", 9, [4, 24]); arrow([[322, 520], [350, 520]].reverse(), "#fff", 7, 16); line([[340, 520], [582, 520]], "#fff", 7); arrow([[560, 520], [586, 520]], "#fff", 7, 16);
    },
    wireframes() {
      ground("#e6e0ff"); text("Wireframes\n& Mockups", 48, 126, 104, "#1c1147"); const g = "#8b7fc0";
      box(48, 280, 500, 380, 18, "#f7f5ff", g, 6); line([[48, 330], [548, 330]], g, 6); [76, 100, 124].forEach(x => ball(x, 306, 7, g));
      box(78, 358, 210, 140, 8, null, g, 6); line([[78, 358], [288, 498]], g, 4); line([[288, 358], [78, 498]], g, 4); [370, 404, 438, 472].forEach((y, i) => line([[322, y], [[512, 480, 506, 420][i], y]], g, 9)); box(78, 526, 442, 90, 8, null, g, 6);
      turned(748, 330, .07, () => { c.shadowColor = "#1c114755"; c.shadowBlur = 36; c.shadowOffsetY = 14; box(-134, -262, 268, 540, 40, "#1c1147"); c.shadowColor = "transparent"; box(-118, -246, 236, 508, 28, "#fff"); box(-118, -246, 236, 196, [28, 28, 0, 0], "#ff5a1f"); ball(52, -146, 54, "#ffd23c"); text("Hello", -94, 14, 60, "#1c1147"); line([[-90, 50], [84, 50]], "#c9c1ea", 10); line([[-90, 80], [40, 80]], "#c9c1ea", 10); box(-92, 116, 184, 60, 30, "#1f3fff"); });
    },
    sdlc() {
      ground("#ffc22e"); text("SDLC", 48, 160, 150, "#1b1400"); text("Life cycle", 48, 230, 70, "#1b1400");
      ["Plan", "Analyse", "Design", "Build", "Test", "Release"].forEach((w, i) => { const a = -Math.PI / 2 + i * Math.PI / 3; arc(682, 302, 182, a - .47, a + .47, ["#1b1400", "#1f3fff", "#e8421f", "#1b1400", "#0f8f5f", "#5626d3"][i], 112); text(w, 682 + Math.cos(a) * 182, 302 + Math.sin(a) * 182 + 11, 31, "#fff", "center"); });
      arc(682, 302, 74, .3, 5.6, "#1b1400", 12); turned(682 + Math.cos(5.6) * 74, 302 + Math.sin(5.6) * 74, 5.6 + Math.PI / 2, () => { c.beginPath(); c.moveTo(-2, -22); c.lineTo(28, 0); c.lineTo(-2, 22); c.fillStyle = "#1b1400"; c.fill(); });
    },
    stakeholders() {
      ground("#0c8279"); text("Stakeholder\nManagement", 48, 128, 106, "#fff"); const hub = [480, 424];
      const head = (x, y, r, back, skin) => { ball(x, y, r, back); c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); ball(x, y - r * .16, r * .36, skin); ball(x, y + r * .98, r * .68, skin); c.restore(); };
      const people = [[118, 360, 62, "#ffd23c", "#0b3a36"], [236, 508, 56, "#ff8a5c", "#fff"], [716, 520, 58, "#fff", "#0b3a36"], [842, 372, 66, "#ff9dbb", "#0b3a36"], [706, 318, 46, "#bfe1ff", "#0b3a36"], [286, 324, 44, "#d9f56a", "#0b3a36"]];
      people.forEach(([x, y]) => line([hub, [x, y]], "#8fd6cf", 6)); people.forEach(p => head(...p)); ball(...hub, 96, "#0c8279"); head(...hub, 84, "#0b3a36", "#fff");
    },
    release() {
      ground("#0a1330"); text("Release\nPlanning", 48, 146, 134, "#fff"); line([[48, 476], [912, 476]], "#33406f", 12); line([[48, 476], [602, 476]], "#5f8bff", 12);
      [[170, "1.0", 0], [386, "1.1", 0], [602, "2.0", 1], [818, "2.1", 2]].forEach(([x, w, k]) => { line([[x, 476], [x, k === 1 ? 262 : 370]], k === 2 ? "#33406f" : "#fff", 6); c.beginPath(); const t = k === 1 ? 262 : 370, s = k === 1 ? 1.75 : 1; c.moveTo(x, t); c.lineTo(x + 104 * s, t + 32 * s); c.lineTo(x, t + 64 * s); c.fillStyle = k === 1 ? "#ff5a1f" : k === 2 ? "#33406f" : "#5f8bff"; c.fill(); ball(x, 476, k === 1 ? 24 : 17, k === 2 ? "#33406f" : "#fff"); text(w, x, 548, 42, k === 2 ? "#8492c8" : "#fff", "center"); });
    },
    scrum() {
      ground("#d3202f"); text("Scrum", 48, 168, 166, "#fff"); text("Agile", 912, 168, 166, "#ffb3ae", "right");
      [["To do", ["#ffd23c", "#bfe1ff", "#fff"]], ["Doing", ["#ff9dbb", "#d9f56a"]], ["Done", ["#fff", "#ffd23c", "#bfe1ff"]]].forEach(([w, notes], i) => { const x = 48 + i * 296; box(x, 222, 272, 420, 18, "#a3121f"); text(w, x + 22, 276, 40, "#fff"); notes.forEach((n, k) => turned(x + 136, 344 + k * 104, [-.03, .025, -.015][(i + k) % 3], () => { box(-112, -42, 224, 86, 8, n); line([[-88, -14], [60, -14]], "#0b0b0d", 7); line([[-88, 14], [10, 14]], "#0b0b0d", 7); })); });
    },
    priority() {
      ground("#f6e3c5"); text("Requirement\nPrioritization", 48, 124, 100, "#2a1503");
      [["Must", 864, "#e8421f", "#fff"], ["Should", 640, "#ff8a3c", "#2a1503"], ["Could", 420, "#ffc22e", "#2a1503"], ["Won’t", 236, "#d8bf97", "#2a1503"]].forEach(([w, l, back, ink], i) => { box(48, 270 + i * 77, l, 66, 14, back); text(w, 72, 318 + i * 77, 44, ink); text(i + 1, 48 + l - 24, 318 + i * 77, 44, ink, "right"); });
    },
    sprint() {
      ground("#c9f04c"); text("Sprint\nPlanning / Review", 48, 124, 100, "#12200a"); const g = "#12200a";
      line([[72, 268], [72, 540], [912, 540]], g, 8); line([[72, 284], [900, 536]], "#7fa31c", 6, [4, 18]);
      line([[72, 284], [190, 296], [306, 372], [424, 384], [542, 436], [660, 446], [778, 506], [896, 532]], "#1f3fff", 13); [[190, 296], [306, 372], [424, 384], [542, 436], [660, 446], [778, 506]].forEach(([x, y]) => ball(x, y, 15, "#fff", "#1f3fff", 8));
      box(640, 262, 272, 96, 48, g); text("2 weeks", 776, 326, 48, "#c9f04c", "center");
    },
    impact() {
      ground("#13103b"); [420, 330, 244, 164, 92].forEach((r, i) => ball(668, 330, r, ["#1b1757", "#281f7e", "#3b2bb0", "#5a3ee6", "#8a70ff"][i])); ball(668, 330, 36, "#ffd23c");
      [[668 - 226, 418, 26, "#ff5a1f"], [668 + 130, 122, 30, "#ff9dbb"], [876, 420, 24, "#fff"], [560, 548, 20, "#d9f56a"], [566, 214, 18, "#bfe1ff"]].forEach(([x, y, r, k]) => { line([[668, 330], [x, y]], "#fff8", 4, [2, 14]); ball(x, y, r, k); });
      text("Impact\nAnalysis", 48, 150, 140, "#fff");
    },
    analysis() {
      ground("#fbfaf6"); text("Requirement\nAnalysis", 48, 132, 112, "#141414"); [306, 358, 410, 462, 514, 566].forEach((y, i) => { line([[52, y], [[560, 470, 600, 520, 430, 580][i], y]], "#d5d3cb", 14); });
      line([[640, 306], [908, 306]], "#d5d3cb", 14); c.save(); c.beginPath(); c.arc(676, 372, 146, 0, 7); c.clip(); c.fillStyle = "#ffe14d"; c.fillRect(500, 200, 360, 360); text("must", 676, 352, 92, "#141414", "center"); line([[570, 400], [790, 400]], "#141414", 16); line([[590, 446], [740, 446]], "#141414", 16); c.restore();
      ball(676, 372, 150, null, "#1f3fff", 26); line([[790, 486], [882, 578]], "#1f3fff", 44);
    },
    scope() {
      ground("#26272b"); text("Scope\nManagement", 48, 128, 108, "#fff"); c.setLineDash([26, 20]); box(56, 274, 560, 278, 30, "#1f3fff33", "#7f95ff", 8); c.setLineDash([]);
      box(104, 320, 118, 118, 18, "#ffd23c"); ball(312, 380, 60, "#ff5a1f"); c.beginPath(); c.moveTo(466, 318); c.lineTo(536, 438); c.lineTo(396, 438); c.closePath(); c.fillStyle = "#d9f56a"; c.fill(); text("In scope", 104, 516, 46, "#fff");
      c.globalAlpha = .5; turned(730, 356, .3, () => box(-46, -46, 92, 92, 16, null, "#fff", 6)); ball(842, 420, 42, null, "#fff", 6); c.globalAlpha = 1; text("Out", 912, 540, 46, "#a7a9b2", "right");
    },
    trace() {
      ground("#d9c9ff"); text("Requirement\nTraceability", 48, 124, 100, "#22104d");
      ["Need", "Design", "Test"].forEach((w, i) => text(w, 118 + i * 362, 300, 40, "#22104d", "center"));
      [[0, "#e8421f"], [1, "#1f3fff"], [2, "#0f8f5f"]].forEach(([r, k]) => { const y = 354 + r * 86; line([[118, y], [842, y]], k, 9); [0, 1, 2].forEach(i => { box(118 + i * 362 - 74, y - 32, 148, 64, 32, i === 2 ? k : "#fff", k, 6); if (i === 2) tick(842, y, 18, "#fff", 9); else text("RD"[i] + (r + 1), 118 + i * 362, y + 14, 40, "#22104d", "center"); }); });
    }
  };
  return { W, H, names: Object.keys(cards), ready: () => document.fonts.load(`500 80px ${FONT}`).catch(() => {}),
    draw(key) { const sheet = document.createElement("canvas"); sheet.width = W; sheet.height = H; c = sheet.getContext("2d"); cards[key](); return sheet; } };
})();
