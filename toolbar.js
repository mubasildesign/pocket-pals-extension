// A direct action has no popup. Keep the badge in sync after browser restarts.
async function updateBadge(visible) {
  await chrome.action.setBadgeBackgroundColor({ color: "#443358" });
  await chrome.action.setBadgeText({ text: visible ? "" : "OFF" });
  await chrome.action.setTitle({ title: (visible ? "Hide" : "Show") + " Pocket Pals" });
}
async function toggle() {
  const { visible } = await chrome.storage.local.get({ visible: true });
  await chrome.storage.local.set({ visible: !visible });
  await updateBadge(!visible);
}
chrome.action.onClicked.addListener(toggle);
chrome.runtime.onStartup.addListener(async () => {
  const { visible } = await chrome.storage.local.get({ visible: true });
  await updateBadge(visible);
});

// Only expose the controls below to our own top-level content script.
// A snapshot contains display labels, never URLs or a persisted tab history.
async function tabsCommand(msg, source) {
  if (source.incognito) throw Error("Private window");
  const origin = await chrome.tabs.get(source.id);
  if (!origin.active || origin.incognito) throw Error("Inactive tab");
  if (msg.op === "access") {
    await chrome.runtime.openOptionsPage();
    return {};
  }
  if (!(await chrome.permissions.contains({ permissions: ["tabs"] }))) return { locked: true };
  switch (msg.op) {
    case "list": {
      const tabs = (await chrome.tabs.query({ windowType: "normal" })).filter(
        (t) => !t.incognito && t.id >= 0,
      );
      const windows = [...new Set([origin.windowId, ...tabs.map((t) => t.windowId)])];
      return {
        pinned: origin.pinned,
        muted: !!origin.mutedInfo?.muted,
        tabs: tabs
          .map((t) => ({
            id: t.id,
            current: t.id === origin.id,
            group: windows.indexOf(t.windowId) + 1,
            title: (t.title || "Browser tab " + (t.index + 1)).slice(0, 180),
            pinned: t.pinned,
            muted: !!t.mutedInfo?.muted,
            audible: t.audible,
          }))
          .sort((a, b) => a.group - b.group),
      };
    }
    case "focus": {
      if (!Number.isInteger(msg.id) || msg.id < 0) throw Error("Invalid tab");
      const dest = await chrome.tabs.get(msg.id);
      if (dest.incognito) throw Error("Private window");
      await chrome.tabs.update(dest.id, { active: true });
      await chrome.windows.update(dest.windowId, { focused: true });
      break;
    }
    case "new":
      await chrome.tabs.create({ windowId: origin.windowId, active: true });
      break;
    case "pin":
      await chrome.tabs.update(origin.id, { pinned: !origin.pinned });
      break;
    case "mute":
      await chrome.tabs.update(origin.id, { muted: !origin.mutedInfo?.muted });
      break;
    default:
      throw Error("Unknown command");
  }
  return {};
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (
    msg?.type !== "pals-tabs" ||
    sender.id !== chrome.runtime.id ||
    !sender.tab ||
    sender.frameId !== 0
  )
    return;
  tabsCommand(msg, sender.tab).then(reply, () => reply({ error: true }));
  return true;
});

chrome.permissions.onRemoved.addListener(({ permissions }) => {
  if (permissions?.includes("tabs")) chrome.storage.local.set({ hover: false });
});

// One timer per reminder across the whole profile. Never broadcast to all pages.
const intervals = { water: 0, stretch: 0 };
const validMinutes = [0, 1, 15, 20, 30, 45, 60, 90];
async function schedule(kind, force = false, snooze = false) {
  const name = "pal-" + kind;
  const minutes = (await chrome.storage.local.get(intervals))[kind];
  if (!minutes || !validMinutes.includes(minutes)) return chrome.alarms.clear(name);
  const existing = await chrome.alarms.get(name);
  if (!force && existing?.periodInMinutes === minutes) return;
  await chrome.alarms.create(name, { delayInMinutes: snooze ? 5 : minutes, periodInMinutes: minutes });
}
function restoreTimers() {
  return Promise.all(Object.keys(intervals).map((k) => schedule(k)));
}
chrome.runtime.onInstalled.addListener(restoreTimers);
chrome.runtime.onStartup.addListener(restoreTimers);
chrome.storage.local.onChanged.addListener((changes) => {
  for (const kind of Object.keys(intervals)) if (changes[kind]) schedule(kind, true);
});
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (
    msg?.type !== "pal-snooze" ||
    sender.id !== chrome.runtime.id ||
    !sender.tab ||
    sender.frameId !== 0 ||
    !Object.hasOwn(intervals, msg.kind)
  )
    return;
  schedule(msg.kind, true, true).then(
    () => reply(true),
    () => reply(false),
  );
  return true;
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const kind = alarm.name.slice(4);
  if (!alarm.name.startsWith("pal-") || !Object.hasOwn(intervals, kind)) return;
  const prefs = await chrome.storage.local.get({ ...intervals, visible: true, sleep: false });
  if (!prefs[kind] || !prefs.visible || prefs.sleep) return;
  try {
    const win = await chrome.windows.getLastFocused({ windowTypes: ["normal"] });
    if (!win.focused || win.incognito || win.state === "minimized") return;
    const [tab] = await chrome.tabs.query({ windowId: win.id, active: true });
    if (!tab || tab.incognito) return;
    const accepted = await chrome.tabs.sendMessage(tab.id, { type: "pal-reminder", kind });
    // If two timers coincide, let the first bubble finish.
    if (accepted === "busy" && prefs[kind] > 1) await schedule(kind, true, true);
  } catch {
    /* Protected pages and discarded tabs have no content script. */
  }
});
