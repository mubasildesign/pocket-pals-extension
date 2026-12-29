function clock(now = new Date()) {
  const hour = now.getHours();
  const phase = hour < 5 || hour >= 21 ? "night" : hour < 8 ? "sunrise" : hour >= 17 ? "evening" : "day";
  const canvas = document.getElementById("sky");
  if (canvas.dataset.phase !== phase) {
    canvas.dataset.phase = phase;
    document.body.dataset.phase = phase;
    if (typeof scenery === "function") scenery();
    window.dispatchEvent(new Event("pal-time-change"));
  }
  document.querySelector("time").textContent = now.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  document.querySelector("p").textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
function scheduleClock() {
  clearTimeout(scheduleClock.timer);
  if (document.hidden) return;
  clock();
  scheduleClock.timer = setTimeout(scheduleClock, 60000 - (Date.now() % 60000) + 30);
}
const theme = document.querySelector("#theme");
const device = matchMedia("(prefers-color-scheme: dark)");
function updateTheme() {
  const dark =
    theme.value === "device"
      ? device.matches
      : theme.value === "time"
        ? document.body.dataset.phase === "night"
        : theme.value === "dark";
  document.body.dataset.tone = dark ? "dark" : "light";
}
window.addEventListener("pal-time-change", updateTheme);
device.addEventListener("change", updateTheme);
theme.onchange = () => {
  updateTheme();
  chrome.storage.local.set({ plainTheme: theme.value });
};
scheduleClock();
document.addEventListener("visibilitychange", scheduleClock);
window.addEventListener("focus", scheduleClock);
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  const text = document.querySelector("input").value.trim();
  if (text) chrome.search.query({ text });
};
const sceneButton = document.getElementById("scene");
function setScene(enabled) {
  document.body.classList.toggle("plain", !enabled);
  sceneButton.setAttribute("aria-pressed", enabled);
  sceneButton.textContent = "Scenery " + (enabled ? "on" : "off");
}
chrome.storage.local.get({ scenery: true, plainTheme: "time" }).then((p) => {
  theme.value = p.plainTheme;
  updateTheme();
  setScene(p.scenery);
});
chrome.storage.local.onChanged.addListener((change) => {
  if (change.plainTheme) {
    theme.value = change.plainTheme.newValue || "time";
    updateTheme();
  }
  if (change.scenery) setScene(change.scenery.newValue !== false);
});
sceneButton.onclick = () =>
  chrome.storage.local.set({ scenery: document.body.classList.contains("plain") });
