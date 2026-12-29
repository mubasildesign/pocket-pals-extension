(async () => {
  const demo = !globalThis.chrome?.storage?.local;
  const defaults = {
    pal: "Sprout",
    scenery: true,
    ...Object.fromEntries(Pals.list.map((p) => [Pals.nameKey(p), ""])),
    visible: true,
    sleep: false,
    size: 96,
    x: 0.96,
    y: 0.94,
    roam: true,
    hover: false,
    water: 0,
    stretch: 0,
    quiet: false,
  };
  const storage = demo ? null : chrome.storage.local;
  let prefs = { ...defaults };
  const host = document.createElement("pocket-pals-companion");
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;display:block!important";
  const root = host.attachShadow({ mode: "closed" });
  const css = new CSSStyleSheet();
  css.replaceSync(`
    *{box-sizing:border-box} [hidden]{display:none!important}
    :host{color-scheme:light}
    button,section{font:600 14px/1.3 system-ui,sans-serif;letter-spacing:0;color:#332840;direction:ltr}
    button{border:0;cursor:pointer;background:transparent;padding:0;touch-action:manipulation}
    button:focus-visible{outline:3px solid #7241df;outline-offset:1px}
    canvas{image-rendering:pixelated;display:block}
    #pet,section{position:absolute;pointer-events:auto;user-select:none}
    #pet{touch-action:none;cursor:grab;outline-offset:-3px;border-radius:22%;-webkit-tap-highlight-color:transparent}
    #pet:active{cursor:grabbing}
    #pet canvas{width:100%;height:100%;transform-origin:50% 96%}
    #pet:before{content:"";position:absolute;bottom:0;left:17%;width:66%;height:10%;border-radius:50%;background:#30203438}
    #pet *{pointer-events:none}
    #effect{position:absolute;right:0;top:-6px;color:#ef4583;font:bold 21px monospace;text-shadow:1px 1px white,-1px -1px white,1px -1px white,-1px 1px white}
    section{width:212px;padding:7px;border:2px solid #372a46;border-radius:15px;background:#fffaf0;box-shadow:0 4px 0 #372a46,0 10px 26px #28184025;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
    section.wide{width:282px}
    header{display:flex;align-items:center;gap:5px;padding:4px 5px 8px;border-bottom:1px solid #e5dbd1;margin-bottom:5px}
    strong{min-width:0;overflow-wrap:anywhere;font:bold 16px ui-rounded,system-ui,sans-serif;flex:1}
    small{font-size:11px;font-weight:500;color:#756684;display:block}
    section button{border-radius:8px;display:flex;gap:10px;align-items:center;padding:8px;width:100%;text-align:left;min-height:34px}
    header button{width:28px;min-height:28px;padding:4px;justify-content:center;font-size:19px}
    section button:hover{background:#efe5ff}
    section button:active{transform:translateY(1px)}
    .icon{font:18px/1 monospace;text-align:center;width:22px;color:#63458e}
    .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
    .grid button{flex-direction:column;justify-content:center;padding:4px;gap:2px;font-size:12px}
    .grid canvas{width:min(64px,100%);height:auto}
    section [aria-pressed=true]{background:#d7f4be;box-shadow:inset 0 0 0 2px #729b52}
    .naming{text-align:center;padding:4px 6px 9px}
    .naming canvas{width:96px;margin:auto}
    .naming input{user-select:text;font:inherit;font-size:16px;background:white;color:#332840;border:2px solid #b8a7c7;padding:9px;width:100%;border-radius:10px;margin:12px 0 8px}
    .naming button{justify-content:center}
    .naming .confirm{background:#ffdc68;border:2px solid #332840;margin:0 0 5px}
    .naming .confirm:hover{background:#ffeb98}
    .naming small{margin:5px 0}
    .switch{margin-left:auto;color:#625371;font-size:12px}
    .label{margin:12px 8px 5px;font-size:12px;color:#675772}
    .tools button{background:#eee4ff;color:#503673;min-height:30px}
    .tools button:hover{background:#dac5ff}
    .tablist{max-height:min(280px,45vh);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
    .tablist button{font-size:13px;gap:5px}
    .tablist button[aria-current]{background:#d7f4be}
    .tablist .icon{font-size:12px;width:16px}
    .tabname{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}
    .notice{padding:13px;text-align:center;width:193px}
    .notice .tools{display:flex;gap:6px;margin-top:9px}
    .notice button,.schedule button{width:auto;justify-content:center;flex:1;padding:5px;font-size:12px;white-space:nowrap}
    .schedule{display:flex;align-items:center;gap:8px;margin:10px 4px}
    .schedule span{width:55px}
    .schedule select{font:inherit;font-size:13px;background:white;color:#342846;border:1px solid #c5abbf;border-radius:6px;padding:5px}
    .schedule button{background:#e9e1ff}
    footer{padding:8px 4px 3px;color:#78678a;text-align:center;font-size:11px;font-weight:500}
  `);
  root.adoptedStyleSheets = [css];
  function el(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function sprite(p) {
    const c = el("canvas");
    c.width = c.height = 64;
    Pals.paint(c, p);
    return c;
  }
  const pet = el("button"),
    canvas = sprite(Pals.list[0]),
    effect = el("span"),
    menu = el("section");
  pet.id = "pet";
  effect.id = "effect";
  pet.setAttribute("aria-expanded", "false");
  pet.setAttribute("aria-haspopup", "dialog");
  menu.setAttribute("role", "dialog");
  pet.append(canvas, effect);
  root.append(pet, menu);
  pet.hidden = menu.hidden = true;
  document.documentElement.append(host);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const quiet = () => prefs.quiet || reduced.matches;
  const clamp = (v, max) => Math.max(0, Math.min(v, max));
  const random = (min, max) => min + Math.random() * (max - min);
  let pal,
    side,
    x = 0,
    y = 0,
    homeX,
    homeY,
    drag = null,
    mode = "idle",
    started = 0,
    until = 0;
  let target = null,
    timer,
    paintKey = "",
    pointer = null,
    tracking = false,
    lastClickDrag = false;
  const maxX = () => Math.max(0, innerWidth - side),
    maxY = () => Math.max(0, innerHeight - side);
  const active = () =>
    prefs.visible && !document.hidden && !document.fullscreenElement;
  // Geometry is stored as fractions, never as cursor history or page coordinates.
  function position() {
    x = clamp(x, maxX());
    y = clamp(y, maxY());
    pet.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
  }
  function layout(reset) {
    side = Math.min(prefs.size, innerWidth, innerHeight);
    pet.style.width = pet.style.height = side + "px";
    homeX = maxX() * prefs.x;
    homeY = maxY() * prefs.y;
    if (reset) {
      x = homeX;
      y = homeY;
    }
    position();
    if (!menu.hidden) placeMenu();
  }
  function placeMenu() {
    menu.style.maxWidth = Math.max(1, innerWidth - 16) + "px";
    menu.style.maxHeight = Math.max(1, innerHeight - 22) + "px";
    const w = menu.offsetWidth,
      h = menu.offsetHeight;
    let left = x + (side - w) / 2,
      top = y - h - 12;
    if (top < 8) {
      if (y + side + h + 20 < innerHeight) top = y + side + 8;
      else {
        left = x > innerWidth / 2 ? x - w - 10 : x + side + 10;
        top = y + (side - h) / 2;
      }
    }
    menu.style.left = 8 + clamp(left - 8, innerWidth - w - 16) + "px";
    menu.style.top = 8 + clamp(top - 8, innerHeight - h - 22) + "px";
  }
  function track(e) {
    if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY, time: performance.now() };
  }
  function listenPointer(on) {
    if (tracking === on) return;
    tracking = on;
    if (on) window.addEventListener("pointermove", track, { passive: true });
    else {
      window.removeEventListener("pointermove", track);
      pointer = null;
    }
  }
  function state(next, ms, dest = null) {
    mode = next;
    started = performance.now();
    until = started + ms;
    target = dest;
  }
  function rest() {
    state(prefs.sleep ? "sleep" : "idle", prefs.sleep ? Infinity : random(4800, 9500));
  }
  function walk(tx, ty, kind) {
    const dx = clamp(tx, maxX()),
      dy = clamp(ty, maxY());
    state("walk", Math.min(3600, Math.max(400, (Math.hypot(dx - x, dy - y) * pal.pace) / 42)), {
      x: dx,
      y: dy,
      sx: x,
      sy: y,
      kind,
    });
  }
  // The optional New Tab page owns its clock. Never change the saved Sleep preference.
  const newTab = location.protocol === "chrome-extension:" && location.pathname === "/newtab.html";
  const period = () => (newTab ? document.body.dataset.phase : null);
  let greeted;
  function greet() {
    if (
      !newTab ||
      !pal ||
      !active() ||
      !menu.hidden ||
      drag ||
      reminder ||
      prefs.sleep ||
      quiet() ||
      !prefs.roam ||
      greeted === period()
    )
      return;
    if (!["idle", "sleep"].includes(mode)) return;
    greeted = period();
    if (!greeted) return;
    if (greeted === "night") state("sleep", 12000);
    else if (greeted === "evening" || greeted === "sunrise") state("stretch", 2600);
    else state("play", 1500);
    tick();
  }
  if (newTab) window.addEventListener("pal-time-change", greet);
  function wander(now) {
    if (!prefs.roam || quiet() || !menu.hidden) return rest();
    if (Math.hypot(x - homeX, y - homeY) > 3) return walk(homeX, homeY, "return");
    if (period() === "night") return state("sleep", random(12000, 24000));
    if (period() === "evening" && Math.random() < 0.45) return state("stretch", 2700);
    const roll = Math.random(),
      dist = pointer ? Math.hypot(pointer.x - x - side / 2, pointer.y - y - side / 2) : 0;
    if (roll < 0.24 && pointer && now - pointer.time < 1800 && dist > side * 1.45 && dist < 520) {
      const f = Math.min(0.68, 1 - side / dist);
      walk(x + (pointer.x - x - side / 2) * f, y + (pointer.y - y - side / 2) * f, "chase");
    } else if (roll < 0.33) state("play", 1350);
    else if (roll < 0.48) state("sleep", random(4500, 8500));
    else {
      const dx = x < maxX() / 2 ? 1 : -1;
      if (maxY() - y < Math.min(x, maxX() - x) + side)
        walk(x + dx * random(70, 220), maxY() - 5, "edge");
      else
        walk(x < maxX() / 2 ? 5 : maxX() - 5, y + (y < maxY() / 2 ? 1 : -1) * random(50, 145), "edge");
    }
  }
  function draw(now) {
    const t = Math.max(0, now - started),
      still = quiet(),
      cycle = t / pal.pace,
      period =
        mode === "sleep"
          ? 3000
          : mode === "idle"
            ? 1400 + pal.pace
            : mode === "stretch"
              ? 2100
              : mode === "walk" || mode === "play"
                ? 2 * pal.pace
                : 900,
      step = still ? 0 : Math.floor((t * 8) / period) % 8;
    const pose = mode === "idle" && !still && t % 3550 > 3390 ? "blink" : mode,
      mark = { sleep: "zZ", held: "!", feed: "♥", play: pal.joy }[mode] || "";
    let dy = 0;
    if (!still) {
      if (mode === "walk" || mode === "play")
        dy = -Math.abs(Math.sin(Math.PI * cycle)) * pal.lift * (mode === "play" ? 2.2 : 1);
      if (pal.gait === "float" && mode === "idle") dy = -3 - 3 * Math.sin(cycle * 2);
    }
    const key = pal.name + pose + step;
    if (key !== paintKey) {
      Pals.paint(canvas, pal, pose, step);
      paintKey = key;
    }
    canvas.style.transform = "translateY(" + Math.round(Math.max(-y, (dy * side) / 96)) + "px)";
    if (effect.textContent !== mark) effect.textContent = mark;
    effect.style.top = (y < 24 ? 6 : -9) + "px";
  }
  function tick() {
    clearTimeout(timer);
    if (!active()) return;
    if (!host.isConnected || (storage && !chrome.runtime.id)) {
      listenPointer(false);
      host.remove();
      return;
    }
    const now = performance.now();
    if (mode === "walk") {
      const f = clamp((now - started) / (until - started), 1);
      x = target.sx + (target.x - target.sx) * f;
      y = target.sy + (target.y - target.sy) * f;
      position();
    }
    if (now >= until) {
      if (mode === "idle") wander(now);
      else if (mode === "walk" && target.kind !== "return") state("idle", random(900, 2100));
      else rest();
    }
    listenPointer(prefs.roam && !quiet() && menu.hidden && !drag && mode === "idle");
    draw(now);
    if (
      drag ||
      (!menu.hidden && !reminder) ||
      (quiet() && reminder) ||
      (quiet() && ["idle", "sleep"].includes(mode))
    )
      return;
    timer = setTimeout(tick, mode === "idle" || mode === "sleep" ? 125 : 40);
  }
  function close(focus = false) {
    clearTimeout(reminderTimer);
    reminder = null;
    cancelHover();
    peek = false;
    menu.replaceChildren();
    menu.hidden = true;
    pet.setAttribute("aria-expanded", "false");
    if (focus) pet.focus({ preventScroll: true });
  }
  function reset() {
    clearTimeout(timer);
    listenPointer(false);
    drag = null;
    close();
    pet.hidden = !active();
    layout(true);
    rest();
    tick();
    greet();
  }
  function apply(patch) {
    prefs = { ...prefs, ...patch };
    pal = Pals.list.find((p) => p.name === prefs.pal) || Pals.list[0];
    pet.setAttribute("aria-label", Pals.displayName(pal, prefs) + " · Open Pocket Pals");
    pet.title = Pals.displayName(pal, prefs) + " · Click for menu, drag to move";
    if (demo) window.dispatchEvent(new CustomEvent("pals-update", { detail: prefs }));
  }
  // Apply immediately in the active tab, then notify other tabs via storage.
  // A read started before a quick Wake/Sleep sequence must not restore stale settings.
  let revision = 0;
  let pendingWrite = Promise.resolve();
  function save(patch) {
    apply(patch);
    if (storage) {
      revision++;
      pendingWrite = storage.set(patch);
      return pendingWrite;
    }
    try {
      localStorage.setItem("pocket-pals-preview", JSON.stringify(prefs));
    } catch {}
  }
  function choose(p, patch = {}) {
    save({ pal: p.name, sleep: false, ...patch });
    reset();
    state("play", 1500);
    tick();
  }
  function button(label, fn, icon) {
    const btn = el("button");
    btn.type = "button";
    if (icon) {
      const s = el("span", icon);
      s.className = "icon";
      s.setAttribute("aria-hidden", "true");
      btn.append(s);
    }
    btn.append(label);
    btn.addEventListener("click", fn);
    return btn;
  }
  function dismiss(focus = true) {
    close(focus);
    rest();
    tick();
  }
  // The local playground uses a labelled, in-memory sample instead of real tabs.
  const samples = [
    "Pocket Pals playground",
    "My reading list",
    "Sunday recipes",
    "Travel ideas",
    "Pixel art studio",
  ].map((title, id) => ({ id, title, current: !id, group: id < 3 ? 1 : 2 }));
  async function browserAction(op, id) {
    if (!demo) return chrome.runtime.sendMessage({ type: "pals-tabs", op, id });
    let current = samples.find((t) => t.current);
    if (op === "new") {
      id = samples.length;
      samples.push({ id, title: "New sample tab", group: current.group });
      op = "focus";
    }
    if (op === "focus") {
      for (const t of samples) t.current = t.id === id;
    }
    if (op === "mute") current.muted = !current.muted;
    if (op === "pin") current.pinned = !current.pinned;
    current = samples.find((t) => t.current);
    return { tabs: samples, pinned: current.pinned, muted: current.muted };
  }
  let reminderTimer,
    reminder = null;
  function showReminder(kind, preview = false) {
    if (!active() || drag || (!preview && prefs.sleep)) return false;
    if (!menu.hidden && !preview) return "busy";
    close();
    listenPointer(false);
    reminder = kind;
    menu.hidden = false;
    menu.className = "notice";
    pet.setAttribute("aria-expanded", "true");
    const copy = kind === "water" ? "Time for a sip!" : "Time to stretch!";
    menu.setAttribute("aria-label", copy);
    const msg = el("strong", copy);
    msg.setAttribute("role", "status");
    const actions = el("div");
    actions.className = "tools";
    actions.append(button("Done", () => dismiss(false)));
    if (prefs[kind])
      actions.append(
        button("Snooze 5m", async () => {
          if (demo) scheduleSample(kind, 5);
          else await chrome.runtime.sendMessage({ type: "pal-snooze", kind });
          if (reminder === kind) dismiss(false);
        }),
      );
    menu.append(msg, actions);
    placeMenu();
    state(kind, Infinity);
    tick();
    reminderTimer = setTimeout(() => {
      if (reminder === kind) dismiss(false);
    }, 15000);
    return true;
  }
  function reminderControls() {
    for (const [kind, label] of [
      ["water", "Water"],
      ["stretch", "Break"],
    ]) {
      const line = el("div");
      line.className = "schedule";
      const frequency = el("select");
      frequency.setAttribute("aria-label", label + " interval");
      for (const minutes of [0, 1, 15, 20, 30, 45, 60, 90]) {
        const option = el("option", minutes ? minutes + " min" : "Off");
        option.value = minutes;
        option.selected = prefs[kind] === minutes;
        frequency.append(option);
      }
      frequency.onchange = () => {
        save({ [kind]: Number(frequency.value) });
        if (demo) scheduleSample(kind);
      };
      const test = button("Test", () => showReminder(kind, true));
      test.setAttribute("aria-label", "Test " + label);
      line.append(el("span", label), frequency, test);
      menu.append(line);
    }
    menu.append(
      el(
        "footer",
        "On the active webpage while your pet is awake. Snooze for 5 minutes or choose Off to stop.",
      ),
    );
  }
  const sampleTimers = {};
  function scheduleSample(kind, delay = prefs[kind]) {
    clearTimeout(sampleTimers[kind]);
    if (delay)
      sampleTimers[kind] = setTimeout(() => {
        showReminder(kind);
        scheduleSample(kind);
      }, delay * 60000);
  }

  async function tabPanel(focus) {
    const content = el("div");
    const status = el("footer", "Loading tabs…");
    menu.append(content);
    content.append(status);
    const error = () => {
      if (menu.hidden || !menu.contains(content)) return;
      content.replaceChildren(
        el("footer", "Tabs unavailable. Switch back to this page and try again."),
        button("Refresh", () => open("tabs")),
      );
      placeMenu();
    };
    let result;
    try {
      result = await browserAction("list");
    } catch {
      return error();
    }
    if (menu.hidden || !menu.contains(content)) return;
    if (!result || result.error) return error();
    if (result.locked) {
      content.replaceChildren(
        el(
          "footer",
          "Tab access is optional. Let Pocket Pals show open tab titles without saving them.",
        ),
        button("Review tab access", () => browserAction("access"), "▤"),
      );
      placeMenu();
      if (focus) content.querySelector("button").focus({ preventScroll: true });
      return;
    }
    const action = (op, id) => async (e) => {
      if (!e.isTrusted) return;
      try {
        const response = await browserAction(op, id);
        if (!response || response.error) return error();
        if (!menu.contains(content)) return;
        if (!demo && (op === "focus" || op === "new")) dismiss(false);
        else open("tabs");
      } catch {
        error();
      }
    };
    const tools = el("div");
    tools.className = "grid tools";
    tools.append(
      button("+ New", action("new")),
      button(result.muted ? "Unmute" : "Mute", action("mute")),
      button(result.pinned ? "Unpin" : "Pin", action("pin")),
    );
    const list = el("div");
    list.className = "tablist";
    let group = 0;
    for (const tab of result.tabs) {
      if (group !== tab.group) {
        group = tab.group;
        const heading = el("div", group === 1 ? "This window" : "Window " + group);
        heading.className = "label";
        list.append(heading);
      }
      const row = button("", action("focus", tab.id), tab.current ? "●" : tab.pinned ? "◆" : "○");
      const name = el("span", tab.title);
      name.className = "tabname";
      name.dir = "auto";
      row.append(name);
      if (tab.current) row.setAttribute("aria-current", "page");
      if (tab.muted || tab.audible) row.append(el("small", tab.muted ? "Muted" : "Audio"));
      list.append(row);
    }
    content.replaceChildren(
      tools,
      list,
      el(
        "footer",
        demo
          ? "Sample tabs only · Install for live tabs"
          : "Mute and pin affect this tab · Esc to close",
      ),
    );
    placeMenu();
    if (focus) (list.querySelector("[aria-current]") || tools.firstChild).focus();
  }
  let hoverTimer,
    leaveTimer,
    peek = false;
  function cancelHover() {
    clearTimeout(hoverTimer);
    clearTimeout(leaveTimer);
  }
  pet.addEventListener("pointerenter", (e) => {
    cancelHover();
    if (!prefs.hover || !menu.hidden || drag || e.pointerType !== "mouse" || !e.isTrusted) return;
    hoverTimer = setTimeout(() => {
      if (!drag && menu.hidden && active() && pet.matches(":hover") && document.hasFocus())
        open("tabs", 0, true);
    }, 650);
  });
  function leavePeek() {
    cancelHover();
    if (peek)
      leaveTimer = setTimeout(() => {
        if (peek) dismiss(false);
      }, 450);
  }
  pet.addEventListener("pointerleave", leavePeek);
  menu.addEventListener("pointerenter", cancelHover);
  menu.addEventListener("pointerleave", leavePeek);
  menu.addEventListener("pointerdown", () => {
    peek = false;
    cancelHover();
  });
  window.addEventListener("blur", () => {
    cancelHover();
    if (!menu.hidden) dismiss(false);
  });
  function open(panel = "main", focusIndex = 0, hovered = false, candidate = pal) {
    cancelHover();
    if (reminder) close();
    peek = hovered;
    clearTimeout(timer);
    listenPointer(false);
    menu.replaceChildren();
    menu.hidden = false;
    menu.className = panel === "picker" || panel === "tabs" ? "wide" : "";
    pet.setAttribute("aria-expanded", "true");
    rest();
    draw(performance.now());
    const header = el("header"),
      title = el(
        "strong",
        panel === "reminders"
          ? "Reminders"
          : panel === "tabs"
            ? "Tabs"
            : panel === "main"
              ? Pals.displayName(pal, prefs)
              : panel === "name"
                ? "Name your pal"
                : panel === "picker"
                  ? "Change Pet"
                  : "Settings",
      );
    if (panel === "main") title.append(el("small", pal.mood + " · Pocket Pals"));
    else {
      const back = button("‹", () => open(panel === "name" && candidate !== pal ? "picker" : "main"));
      back.setAttribute("aria-label", "Back");
      header.append(back);
    }
    menu.setAttribute("aria-label", title.firstChild.textContent);
    const exit = button("×", () => dismiss());
    exit.setAttribute("aria-label", "Close");
    header.append(title);
    if (panel === "main") {
      const edit = button("✎", () => open("name"));
      edit.title = "Rename pet";
      edit.setAttribute("aria-label", edit.title);
      header.append(edit);
    }
    header.append(exit);
    menu.append(header);
    if (panel === "main") {
      const act = (kind) => {
        close(true);
        if (prefs.sleep) save({ sleep: false });
        state(kind, 2400);
        tick();
      };
      menu.append(
        button("Tabs", () => open("tabs"), "▤"),
        button("Reminders", () => open("reminders"), "◷"),
        button("Feed", () => act("feed"), "🍪"),
        button("Play", () => act("play"), "⚽"),
        button(
          prefs.sleep ? "Wake" : "Sleep",
          () => {
            save({ sleep: !prefs.sleep });
            dismiss();
          },
          prefs.sleep ? "☀" : "☾",
        ),
        button("Change Pet", () => open("picker"), "♧"),
        ...(demo ? [button("Mini games",()=>{dismiss();window.dispatchEvent(new Event("pals-games"))},"♟")] : []),
        button("Settings", () => open("settings"), "⚙"),
      );
      menu.append(el("footer", "Drag to move · Esc to close"));
    } else if (panel === "reminders") {
      reminderControls();
    } else if (panel === "tabs") {
      tabPanel(!hovered);
    } else if (panel === "name") {
      const card = el("div"),
        input = el("input");
      card.className = "naming";
      input.type = "text";
      input.maxLength = 24;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", "Pet name");
      input.value = Pals.displayName(candidate, prefs);
      input.placeholder = candidate.name;
      const commit = () => {
        const value = input.value.trim();
        const patch = { [Pals.nameKey(candidate)]: value === candidate.name ? "" : value };
        if (candidate === pal) {
          save(patch);
          dismiss();
        } else {
          choose(candidate, patch);
          pet.focus({ preventScroll: true });
        }
      };
      const confirm = button("Keep name", commit);
      confirm.className = "confirm";
      const restore = button("Use " + candidate.name, () => {
        input.value = candidate.name;
        update();
        input.focus();
        input.select();
      });
      const update = () => {
        const value = input.value.trim() || candidate.name;
        confirm.textContent = value === Pals.displayName(candidate, prefs) ? "Keep name" : "Save name";
        restore.hidden = value === candidate.name;
        placeMenu();
      };
      input.oninput = update;
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          commit();
        }
      };
      card.append(
        sprite(candidate),
        el("small", candidate.name + " · " + candidate.mood),
        input,
        confirm,
        restore,
      );
      menu.append(card);
      update();
      input.focus({ preventScroll: true });
      input.select();
      return;
    } else if (panel === "picker") {
      const grid = el("div");
      grid.className = "grid";
      for (const p of Pals.list) {
        const btn = button(p.name, () => open("name", 0, false, p));
        btn.title = Pals.displayName(p, prefs) + " · " + p.mood;
        btn.prepend(sprite(p));
        btn.setAttribute("aria-pressed", p === pal);
        grid.append(btn);
      }
      menu.append(grid);
    } else {
      const label = el("div", "Pet size");
      label.className = "label";
      menu.append(label);
      const grid = el("div");
      grid.className = "grid";
      const change = (patch, i) => {
        save(patch);
        layout(true);
        open("settings", i);
      };
      [64, 96, 128].forEach((size, i) => {
        const btn = button(["Small", "Medium", "Large"][i], () => change({ size }, i));
        btn.setAttribute("aria-pressed", prefs.size === size);
        grid.append(btn);
      });
      menu.append(grid);
      for (const [key, text, i] of [
        ["roam", "Roaming", 3],
        ["quiet", "Reduce motion", 4],
        ["hover", "Hover for tabs", 5],
      ]) {
        const btn = button(text, () => change({ [key]: !prefs[key] }, i));
        const tag = el("span", prefs[key] ? "On" : "Off");
        tag.className = "switch";
        btn.append(tag);
        btn.setAttribute("aria-pressed", prefs[key]);
        menu.append(btn);
      }
      if (!demo) menu.append(button("Manage tab access", () => browserAction("access"), "▤"));
      menu.append(
        el("footer", reduced.matches ? "System reduced motion is on" : "Reduced motion pauses roaming."),
      );
    }
    placeMenu();
    menu.scrollTop = 0;
    if (!hovered)
      menu
        .querySelectorAll("button:not(header button),select")
        [focusIndex]?.focus({ preventScroll: true });
  }
  pet.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelHover();
    lastClickDrag = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: x, oy: y, moved: false };
    pet.setPointerCapture(e.pointerId);
    clearTimeout(timer);
    listenPointer(false);
  });
  pet.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      close();
      state("held", Infinity);
    }
    x = drag.ox + dx;
    y = drag.oy + dy;
    position();
    draw(performance.now());
  });
  function finish(e) {
    if (!drag || drag.id !== e.pointerId) return;
    lastClickDrag = drag.moved;
    drag = null;
    if (lastClickDrag) {
      save({ x: x / (maxX() || 1), y: y / (maxY() || 1) });
      layout(true);
      rest();
    }
    tick();
  }
  pet.addEventListener("pointerup", finish);
  pet.addEventListener("lostpointercapture", finish);
  pet.addEventListener("click", (e) => {
    if (e.detail && lastClickDrag) {
      lastClickDrag = false;
      return;
    }
    if (menu.hidden || peek) open();
    else dismiss();
  });
  root.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || ["Enter", " ", "Escape"].includes(e.key)) e.stopPropagation();
    if (e.key === "Escape" && !menu.hidden) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
      return;
    }
    if (e.key === "Tab" && !menu.hidden) {
      peek = false;
      const buttons = Array.from(menu.querySelectorAll("button:not([hidden]),select,input"));
      const i = buttons.indexOf(root.activeElement);
      e.preventDefault();
      buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
    if (
      root.activeElement === pet &&
      menu.hidden &&
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      e.preventDefault();
      e.stopPropagation();
      x += e.key === "ArrowRight" ? 16 : e.key === "ArrowLeft" ? -16 : 0;
      y += e.key === "ArrowDown" ? 16 : e.key === "ArrowUp" ? -16 : 0;
      position();
      save({ x: x / (maxX() || 1), y: y / (maxY() || 1) });
      layout(true);
      rest();
      tick();
    }
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!menu.hidden && e.target !== host) dismiss(false);
    },
    true,
  );
  document.addEventListener("visibilitychange", reset);
  document.addEventListener("fullscreenchange", reset);
  window.addEventListener("resize", () => {
    drag = null;
    layout(true);
    rest();
    tick();
  });
  reduced.addEventListener("change", reset);
  if (storage) {
    chrome.runtime.onMessage.addListener((msg, sender, respond) => {
      if (
        sender.id === chrome.runtime.id &&
        msg?.type === "pal-reminder" &&
        ["water", "stretch"].includes(msg.kind)
      ) {
        respond(showReminder(msg.kind));
      }
    });
    const sync = async () => {
      const current = ++revision;
      await pendingWrite;
      if (current !== revision) return;
      const next = await storage.get(defaults);
      if (current !== revision) return;
      if (!pal || Object.keys(next).some((k) => prefs[k] !== next[k])) {
        apply(next);
        reset();
      }
    };
    chrome.storage.local.onChanged.addListener(sync);
    window.addEventListener("pageshow", sync);
    await sync();
  } else {
    apply(Pals.readPreview());
    window.addEventListener("preview-name", (e) => {
      const value = String(e.detail).slice(0, 24).trim();
      save({ [Pals.nameKey(pal)]: value === pal.name ? "" : value });
    });
    scheduleSample("water");
    scheduleSample("stretch");
    reset();
    window.addEventListener("preview-select", (e) => {
      if (!prefs.visible) save({ visible: true });
      choose(e.detail);
    });
    window.addEventListener("preview-toggle", () => {
      save({ visible: !prefs.visible });
      reset();
    });
  }
})();
