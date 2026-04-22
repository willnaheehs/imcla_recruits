// === background.js ===
const SR_URL = "https://imlca.sportsrecruits.com/";
const COOKIE_NAME = "imlca_session";


// Send a message to all SR tabs, but don't error if no listener is present yet
async function broadcastToSRTabs(msg) {
    const tabs = await chrome.tabs.query({ url: "*://*.sportsrecruits.com/*" });
    await Promise.all(
      tabs.map(t =>
        chrome.tabs.sendMessage(t.id, msg).catch(() => null) // swallow "receiving end" errors
      )
    );
  }

// Parse session_id out of the imlca_session cookie
function parseImclaSessionId(cookieValue = "") {
  try {
    const dec = decodeURIComponent(cookieValue);                 // URL-decode
    // some servers append a hash after the serialized object → trim after first closing brace
    const serialized = dec.includes("}") ? dec.slice(0, dec.indexOf("}") + 1) : dec;
    // PHP-serialized pattern: ..."session_id";s:32:"<TOKEN>"...
    const m = /"session_id"\s*;s:\d+:"([^"]+)"/i.exec(serialized);
    return m ? m[1] : "";
  } catch {
    return "";
  }
}

async function refreshSession() {
  const ck = await chrome.cookies.get({ url: SR_URL, name: COOKIE_NAME }).catch(() => null);
  const token = ck?.value ? parseImclaSessionId(ck.value) : "";
  await chrome.storage.local.set({ sr_session_id: token, sr_session_updated_at: Date.now() });

  // Log to SW console and broadcast to all SR tabs so it prints in page DevTools too
  console.log("[IMLCA:bg] session_id:", token || "(none)");
  await broadcastToSRTabs({ type: "sr.session.updated", token });
  return token;
}

chrome.runtime.onInstalled.addListener(refreshSession);
chrome.runtime.onStartup.addListener(refreshSession);
chrome.cookies.onChanged.addListener(async ({ cookie }) => {
  if (!cookie) return;
  if (cookie.name !== COOKIE_NAME) return;
  if (!/\.?sportsrecruits\.com$/.test(cookie.domain)) return;
  await refreshSession();
});

// Optional: let content scripts ask for it
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg?.type === "sr.getSession") {
      const { sr_session_id } = await chrome.storage.local.get("sr_session_id");
      sendResponse({ token: sr_session_id || "" });
    } else if (msg?.type === "sr.refreshSession") {
      const token = await refreshSession();
      sendResponse({ token });
    }
  })();
  return true;
});
