const access = document.getElementById("access");
const notice = document.getElementById("notice");
const grant = { permissions: ["tabs"] };
let enabled = false;
async function update() {
  enabled = await chrome.permissions.contains(grant);
  access.textContent = enabled ? "Turn off tab access" : "Allow tab access";
  notice.textContent = enabled
    ? "Tab access is on. Return to your webpage and click your pet → Tabs."
    : "Tab access is off. You can close this page at any time.";
  access.disabled = false;
}
access.onclick = async () => {
  access.disabled = true;
  try {
    if (enabled) await chrome.permissions.remove(grant);
    else await chrome.permissions.request(grant);
    await update();
  } catch {
    access.disabled = false;
    notice.textContent = "Chrome could not change this permission. Check the extension’s settings.";
  }
};
update();
