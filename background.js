
const riskyExtensions = [
  ".exe", ".msi", ".bat", ".cmd", ".scr",
  ".ps1", ".vbs", ".js", ".jar"
];

function checkUrl(url) {
  if (!url || !/^https?:/i.test(url)) return null;

  let score = 0;
  const reasons = [];

  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();

    if (u.protocol !== "https:") {
      score++;
      reasons.push("Website uses HTTP instead of HTTPS");
    }

    if (host.includes("xn--")) {
      score++;
      reasons.push("Internationalized domain name");
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      score++;
      reasons.push("Website uses an IP address");
    }

    if (host.split(".").length > 5) {
      score++;
      reasons.push("Unusually long subdomain");
    }

    if (url.length > 180) {
      score++;
      reasons.push("Unusually long URL");
    }

    if (/(login|verify|password|wallet).*(free|gift|bonus)/i.test(url)) {
      score++;
      reasons.push("Suspicious URL keywords");
    }

    return {
      score,
      reasons,
      level: score >= 2 ? "warning" : "low"
    };
  } catch {
    return null;
  }
}

async function saveEvent(type, message, url = "") {
  const data = await chrome.storage.local.get({
    events: [],
    stats: { scans: 0, warnings: 0, downloads: 0 }
  });

  data.events.unshift({
    type,
    message,
    url,
    time: new Date().toLocaleString()
  });

  data.events = data.events.slice(0, 50);

  if (type === "scan") data.stats.scans++;
  if (type === "warning") data.stats.warnings++;
  if (type === "download") data.stats.downloads++;

  await chrome.storage.local.set({
    events: data.events,
    stats: data.stats
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({
    events: [],
    stats: { scans: 0, warnings: 0, downloads: 0 },
    protection: true
  });
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (!changeInfo.url) return;

  const { protection = true } =
    await chrome.storage.local.get("protection");

  if (!protection) return;

  const result = checkUrl(changeInfo.url);
  if (!result) return;

  await saveEvent("scan", "Website checked", changeInfo.url);

  if (result.level === "warning") {
    await saveEvent(
      "warning",
      result.reasons.join(", "),
      changeInfo.url
    );
  }
});

chrome.webNavigation.onCommitted.addListener(async details => {
  if (details.frameId !== 0) return;

  if (
    details.transitionQualifiers?.includes("server_redirect")
  ) {
    await saveEvent(
      "redirect",
      "Server redirect detected",
      details.url
    );
  }
});

chrome.downloads.onCreated.addListener(async item => {
  const filename = (item.filename || item.url || "")
    .split("?")[0].toLowerCase();

  if (riskyExtensions.some(ext => filename.endsWith(ext))) {
    await saveEvent(
      "download",
      "Caution: potentially risky file type. Check before opening.",
      item.url
    );
  }
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "SENTINEL_WARNING") {
    saveEvent(
      "warning",
      message.reason,
      message.url
    );
  }
});
