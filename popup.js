
async function refresh() {
  const data = await chrome.storage.local.get({
    events: [],
    stats: { scans: 0, warnings: 0, downloads: 0 },
    protection: true
  });

  document.getElementById("scans").textContent =
    data.stats.scans;

  document.getElementById("warnings").textContent =
    data.stats.warnings;

  document.getElementById("downloads").textContent =
    data.stats.downloads;

  const status = document.getElementById("status");

  status.textContent = data.protection ? "ON" : "OFF";
  status.className = data.protection ? "green" : "red";

  document.getElementById("toggle").textContent =
    data.protection
      ? "Turn Protection OFF"
      : "Turn Protection ON";

  const events = document.getElementById("events");
  events.replaceChildren();

  if (data.events.length === 0) {
    events.textContent = "No activity yet.";
  } else {
    data.events.forEach(item => {
      const div = document.createElement("div");
      div.className = "event";

      const heading = document.createElement("b");
      heading.textContent =
        item.type.toUpperCase() + ": " + item.message;

      const time = document.createElement("div");
      time.className = "small";
      time.textContent = item.time;

      div.append(heading, time);

      if (item.url) {
        const url = document.createElement("div");
        url.className = "small";
        url.textContent = item.url;
        div.append(url);
      }

      events.append(div);
    });
  }

  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  const site = document.getElementById("site");

  if (tabs[0]?.url) {
    try {
      const url = new URL(tabs[0].url);

      site.textContent =
        url.protocol === "https:"
          ? "HTTPS connection detected: " + url.hostname
          : url.protocol === "http:"
          ? "Warning: HTTP connection: " + url.hostname
          : "Browser internal page; no website check available.";
    } catch {
      site.textContent = "Website information unavailable.";
    }
  }
}

document.getElementById("toggle").addEventListener("click", async () => {
  const data = await chrome.storage.local.get({
    protection: true
  });

  await chrome.storage.local.set({
    protection: !data.protection
  });

  refresh();
});

document.getElementById("clear").addEventListener("click", async () => {
  await chrome.storage.local.set({
    events: [],
    stats: { scans: 0, warnings: 0, downloads: 0 }
  });

  refresh();
});

refresh();
