
function checkLink(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();

    const reasons = [];

    if (u.protocol !== "https:") {
      reasons.push("Link does not use HTTPS");
    }

    if (host.includes("xn--")) {
      reasons.push("Unusual internationalized domain");
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      reasons.push("Link uses an IP address");
    }

    if (
      /(login|verify|password|wallet).*(free|gift|bonus)/i.test(url)
    ) {
      reasons.push("Suspicious URL keywords detected");
    }

    return reasons;
  } catch {
    return ["Invalid link"];
  }
}

document.addEventListener("click", function(event) {
  const link = event.target.closest("a");

  if (!link || !link.href) return;

  const reasons = checkLink(link.href);

  if (reasons.length > 0) {
    event.preventDefault();
    event.stopImmediatePropagation();

    chrome.runtime.sendMessage({
      type: "SENTINEL_WARNING",
      reason: reasons.join(", "),
      url: link.href
    }).catch(() => {});

    const proceed = confirm(
      "🛡️ SENTINELX SECURITY WARNING\n\n" +
      "This link has suspicious characteristics:\n\n" +
      reasons.join("\n") +
      "\n\nDestination: " + link.href +
      "\n\nDo you still want to continue?"
    );

    if (proceed) {
      window.location.href = link.href;
    }
  }
}, true);
