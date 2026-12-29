// Paint once per resize or change of local time period, in CSS pixel coordinates.
const palettes = {
  sunrise: {
    sky: ["#9eb8ee", "#ffd2be", "#fff4bb"],
    orb: "#fff9dd",
    glow: "#ffdf85",
    ridges: ["#e6b2ac", "#b092a9", "#766d91"],
    lake: ["#ffdfbb", "#bcb2cc"],
    bank: ["#a6c48c", "#729490"],
  },
  day: {
    sky: ["#88c9f1", "#c9eafa", "#fff4d9"],
    orb: "#fffbe0",
    glow: "#fff4b5",
    ridges: ["#acd5d6", "#80bdc1", "#529fa6"],
    lake: ["#daf0e6", "#8bcdd4"],
    bank: ["#aff082", "#67c786"],
  },
  evening: {
    sky: ["#9b92ce", "#f5b0aa", "#ffe0a2"],
    orb: "#fff6c1",
    glow: "#ffca73",
    ridges: ["#e6a19e", "#bc8199", "#846b91"],
    lake: ["#ffceaa", "#ca90a9"],
    bank: ["#886486", "#4d4b78"],
  },
  night: {
    sky: ["#151931", "#2e3967", "#7276a5"],
    orb: "#fff4d7",
    glow: "#a5baff",
    ridges: ["#545c8c", "#3a4876", "#25345c"],
    lake: ["#687eb0", "#32476d"],
    bank: ["#253052", "#131d39"],
  },
};
function scenery() {
  const canvas = document.getElementById("sky");
  const phase = canvas.dataset.phase,
    colors = palettes[phase];
  const step = canvas.clientWidth < 700 ? 2 : 3;
  const w = (canvas.width = Math.ceil(canvas.clientWidth / step)),
    h = (canvas.height = Math.ceil(canvas.clientHeight / step));
  const g = canvas.getContext("2d");
  function pixel(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
  function gradient(y, bottom, stops) {
    const fill = g.createLinearGradient(0, y, 0, bottom);
    stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
    return fill;
  }
  function disc(x, y, r, fill) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  }
  const horizon = 0.77 * h,
    night = phase === "night",
    evening = phase === "evening";
  const sky = gradient(0, horizon, colors.sky);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const x = w * (phase === "sunrise" ? 0.17 : 0.84),
    y = h * (phase === "sunrise" ? 0.64 : evening ? 0.59 : night ? 0.205 : 0.23),
    r = Math.min(w * 0.047, h * (evening ? 0.068 : 0.049));
  if (night) {
    for (const [u, v, size] of [
      [0.08, 0.36, 1],
      [0.15, 0.19, 1.6],
      [0.24, 0.28, 1],
      [0.29, 0.1, 1.3],
      [0.46, 0.09, 0.9],
      [0.6, 0.15, 1],
      [0.69, 0.08, 1.6],
      [0.75, 0.33, 0.9],
      [0.91, 0.28, 1.4],
      [0.95, 0.12, 1],
      [0.16, 0.57, 0.9],
      [0.86, 0.49, 1],
    ]) {
      pixel(u * w, v * h, 1, 1, "#fffcebcc");
      if (size > 1.4) {
        pixel(u * w - 1, v * h, 3, 1, "white");
        pixel(u * w, v * h - 1, 1, 3, "white");
      }
    }
  }
  const halo = g.createRadialGradient(x, y, 0, x, y, r * 5);
  halo.addColorStop(0, colors.glow + (night ? "55" : "cf"));
  halo.addColorStop(1, colors.glow + "00");
  disc(x, y, 5 * r, halo);
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (night) {
    g.save();
    g.clip();
    g.moveTo(x + r * 1.35, y - r * 0.32);
    g.arc(x + r * 0.35, y - r * 0.32, r, 0, Math.PI * 2);
  }
  g.fillStyle = colors.orb;
  g.fill("evenodd");
  if (night) g.restore();

  function cloud(x, y, size) {
    for (const [shift, tone] of [
      [2, night ? "#454b7d" : "#ffffff4a"],
      [0, night ? "#535788" : phase === "day" ? "#fffef3" : "#ffe3cf"],
    ]) {
      for (const [u, v, a, b] of [
        [-24, 0, 48, 2],
        [-19, -3, 38, 4],
        [-14, -6, 18, 4],
        [-10, -9, 11, 4],
        [2, -5, 10, 4],
      ])
        pixel(x + u * size, y + v * size + shift, a * size, b * size, tone);
    }
  }
  const unit = Math.min(1.45, w / 390, h / 245);
  cloud(w * 0.1, h * 0.34, unit);
  cloud(w * 0.94, h * 0.43, unit * 0.79);
  if (!night) cloud(w * 0.68, h * 0.165, unit * 0.53);
  let seed = 19;
  const rnd = (n) => Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * n);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w;
      const y =
        h *
        (0.668 +
          0.059 * j +
          Math.sin(10 * u + j * 2) * 0.021 +
          Math.sin(19 * u + j) * 0.013 -
          0.048 * Math.abs(u - 0.5));
      pixel(i, y, 1, h, colors.ridges[j]);
      if (j === 2 && (u < 0.3 || u > 0.72) && rnd(6) === 0) {
        const a = 3 + rnd(9);
        for (let k = 0; k < a; k++) {
          const b = Math.floor(k / 4);
          pixel(i - b, y - a + k, b * 2 + 1, 1, colors.ridges[j]);
        }
      }
    }
  pixel(0, horizon, w, h, gradient(horizon, h * 0.92, colors.lake));
  for (let i = 0; i < w / 9; i++) pixel(rnd(w), horizon + rnd(h * 0.12), rnd(9) + 2, 1, "#ffffff50");
  for (let i = 0; i < 6; i++)
    pixel(x - r * 0.65 + rnd(5), horizon + 2 + i * 3, r * 1.2 - i, 1, colors.orb + "bd");
  for (let i = 0; i < w; i++) {
    const y = h * (0.895 - 0.1 * (i / w - 0.5) ** 2 + 0.014 * Math.sin((i / w) * 7));
    pixel(i, y, 1, h, colors.bank[1]);
    pixel(i, y + 1, 1, h * 0.026 + rnd(2), colors.bank[0]);
    pixel(i, y + 1, 1, 1, "#ffffff66");
    if (rnd(8) === 0) pixel(i, y + 3 + rnd(h * 0.11), 2, 1, "#ffffff38");
    if (i % 27 === 7) {
      const v = y + h * 0.044 + rnd(h * 0.04),
        c = night ? "#a9c6fe" : rnd(2) ? "#fffbe5" : "#ffafae";
      pixel(i, v, 1, 4, colors.ridges[2]);
      pixel(i - 1, v, 3, 1, c);
      pixel(i, v - 1, 1, 3, c);
      pixel(i, v, 1, 1, "#ffc753");
    }
  }
}
scenery();
window.addEventListener("resize", scenery);
