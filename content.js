
// ========= SET THIS TO YOUR REAL submission URL (not preview) =========
const FORM_ACTION = "https://docs.google.com/forms/d/e/1FAIpQLSdg-EKsYrbEmQu-ohFAJ0apjMTK4dPPtdd8W05bYLnUxnsL7A/formResponse";
// =====================================================================

// Entry IDs from your form source
const ENTRY = {
  name:  "entry.708335135",   // Name
  url:   "entry.425011518",   // URL
  grad:  "entry.1524581514",  // GRAD YR
  home:  "entry.703501434",   // HOMETOWN
  club:  "entry.1697175283",  // CLUB
  pos:   "entry.930554803",   // POSITION
  ht:    "entry.734068553",   // HEIGHT
  wt:    "entry.1011141737",  // WEIGHT
  hand:  "entry.149633105",   // DOMINANT HAND
  gpa:  "entry.1347743030",  // GPA 
  email: "entry.751683185",   // Email
  phone: "entry.86255340",     // Phone
  g1_name:  "entry.1780774488",
  g1_email: "entry.1862844187",
  g1_phone: "entry.1182823457"
};


// Ask the background for the current session_id
async function getSRSessionId() {
  // If running as a plain script (not extension), gracefully fall back
  if (!chrome?.runtime?.id) {
    const m = document.cookie.match(/(?:^|;\s*)session_id=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }
  try {
    // ensure it's fresh (no-op if already cached)
    await chrome.runtime.sendMessage({ type: "sr.refreshSession" }).catch(()=>{});
    const res = await chrome.runtime.sendMessage({ type: "sr.getSession" });
    return res?.token || "";
  } catch {
    return "";
  }
}
async function buildBearerHeadersFresh() {
  const res = await chrome.runtime.sendMessage({ type: "sr.refreshSession" }).catch(() => ({}));
  const token = res?.token || "";
  const h = { "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}



/* -------------------------- helpers (generic) -------------------------- */
const clean = s => (s || "").replace(/\r/g,"").trim();
const getLines = (doc=document) => clean(doc.body?.innerText || "").split("\n").map(s=>s.trim()).filter(Boolean);

function cleanupPosition(s = "") {
  return s
    .replace(/^Position\s*[:\-–]?\s*/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const POS_WORDS =
  /(Attack|Attacker|Midfield|Middie|Defense|Defender|Defence|Goalie|Face\s*Off(?:\s*Specialist)?|FOGO|FO\b|LSM|Short\s*Stick|Long\s*Stick|Specialist)/i;

function pick(re, s) {
  const m = s.match(re);
  return m ? (m[1] || m[0]).trim() : "";
}

function guardianValue(n, field, doc = document) {
  // On SR profiles, the value appears on the line ABOVE the label
  return valueAbove(new RegExp(`^GUARDIAN\\s*${n}\\s*${field}$`, "i"), getLines(doc)) || "";
}

// --- text helpers
const getText = (doc=document) =>
  (doc.body?.innerText || "").replace(/\u00A0/g, " ").trim();

function valueInline(labelRegex, txt = "") {
    // Wrap the label regex so ALL alternatives bind to the capture group
    const re = new RegExp('(?:' + labelRegex.source + ')\\s*[:\\-–]\\s*([^\\n]+)', 'i');
    const m  = re.exec(txt);
    return (m && m[1]) ? m[1].trim() : "";
}
  

function valueAbove(labelRegex, arr){
  for (let i = 0; i < arr.length; i++) {
    if (labelRegex.test(arr[i])) {
      for (let j = i - 1; j >= 0; j--) {
        const v = arr[j]?.trim();
        if (v) return v;
      }
    }
  }
  return "";
}

function valueBelow(labelRegex, arr){
  for (let i = 0; i < arr.length; i++) {
    if (labelRegex.test(arr[i])) {
      for (let j = i + 1; j <= i + 3 && j < arr.length; j++) {
        const v = arr[j]?.trim();
        if (v && !labelRegex.test(v)) return v;
      }
    }
  }
  return "";
}

// try inline ("Label: value") then above, then below
function valueNear(labelRegex, arr, txt) {
  return (
    valueInline(labelRegex, txt) ||
    valueAbove(labelRegex, arr)  ||
    valueBelow(labelRegex, arr)  ||
    ""
  );
}


//position 

function valueAbovePos(labelRegex, arr){
  for (let i = 0; i < arr.length; i++) {
    if (labelRegex.test(arr[i])) {
      for (let j = i - 1; j >= 0; j--) { if (arr[j]) return arr[j]; }
    }
  }
  return "";
}
function inlineAfterPos(labelRegex, txt){
  const m = txt.match(new RegExp(labelRegex.source + "\\s*[:\\-]\\s*([^\\n]+)", "i"));
  return m ? m[1].trim() : "";
}

async function fetchDoc(url){
  const html = await fetch(url, { credentials: "include" }).then(r => r.text());
  return new DOMParser().parseFromString(html, "text/html");
}


// --- Position helpers (robust)
const POS_LABEL = /^(POSITION|POSITIONS|PRIMARY\s*POSITION|POS)$/i;

function extractPositionDOM(doc=document) {
  // 1) nodes that literally say "Position"
  const nodes = Array.from(doc.querySelectorAll("*"))
    .filter(el => el.childElementCount === 0 && /position/i.test(el.textContent || ""));

  for (const el of nodes) {
    const here = cleanupPosition(el.textContent || "");
    const next = cleanupPosition(el.nextElementSibling?.textContent || "");
    const prev = cleanupPosition(el.previousElementSibling?.textContent || "");
    if (POS_WORDS.test(here)) return here;
    if (POS_WORDS.test(next)) return next;
    if (POS_WORDS.test(prev)) return prev;

    const parent = cleanupPosition(el.parentElement?.textContent || "");
    const pm = parent.match(/position[s]?\s*[:\-–]?\s*(.+)$/i);
    if (pm && POS_WORDS.test(pm[1])) return cleanupPosition(pm[1]);
  }

  // 2) common “chips” under the H1
  const h1 = doc.querySelector('h1,[role="heading"][aria-level="1"]');
  if (h1 && h1.parentElement) {
    for (const sib of Array.from(h1.parentElement.children)) {
      if (sib === h1) continue;
      const t = cleanupPosition(sib.textContent || "");
      if (t && POS_WORDS.test(t)) return t;
    }
  }

  // 3) meta description fallback
  const meta = doc.querySelector('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')?.content || "";
  const md = meta.match(/position[s]?\s*[:\-–]?\s*([^,\n]+)/i);
  if (md) return cleanupPosition(md[1]);

  // 4) last resort: first POS_WORD in full text
  const txt = (doc.body?.innerText || "").replace(/\u00A0/g, " ");
  const any = txt.match(POS_WORDS);
  if (any) return any[0];

  return "";
}
//end pos

function isLikelyName(str){
  const w = str.trim().split(/\s+/);
  if (w.length < 1 || w.length > 5) return false;
  if (/[0-9@]/.test(str)) return false;
  let capsish = 0;
  for (const part of w) if (/^[A-Z][a-z'’-]*$/.test(part)) capsish++;
  return capsish >= Math.max(1, Math.floor(w.length * 0.6));
}
function cleanName(raw) {
  if (!raw) return "";
  let n = raw.trim();
  n = n.replace(/'s\s+Lacrosse\s+Recruiting\s+Profile$/i, "");
  n = n.replace(/\s*\|\s*SportsRecruits.*$/i, "");
  n = n.replace(/\s*–\s*SportsRecruits.*$/i, "");
  return n.trim();
}

/* -------------------------- single-page extract -------------------------- */

function extractName(doc=document){
  const metaOg = doc.querySelector('meta[property="og:title"]')?.content?.trim();
  if (metaOg) {
    const candidate = cleanName(metaOg.split(/ [|–] /)[0]);
    if (isLikelyName(candidate)) return candidate;
  }
  const metaTw = doc.querySelector('meta[name="twitter:title"]')?.content?.trim();
  if (metaTw) {
    const candidate = cleanName(metaTw.split(/ [|–] /)[0]);
    if (isLikelyName(candidate)) return candidate;
  }
  const arr = getLines(doc);
  const posRegex = /(Attack|Midfield|Defense|Defence|Goalie|Face\s*Off|FO|LSM|Short\s*Stick|Long\s*Stick|Specialist)/i;
  for (let i = 0; i < arr.length; i++){
    if (posRegex.test(arr[i]) && arr[i-1] && isLikelyName(arr[i-1])) {
      return cleanName(arr[i-1]);
    }
  }
  const h1 = doc.querySelector('h1,[role="heading"][aria-level="1"]')?.textContent?.trim();
  if (h1 && isLikelyName(h1)) return cleanName(h1);
  const dt = (doc.title || '').split(/ [|–] /)[0].trim();
  return cleanName(dt);
}

function firstNonSupportEmailFromLinks(doc=document) {
  const anchors = Array.from(doc.querySelectorAll('a[href^="mailto:"]'));
  const emails = anchors
    .map(a => (a.getAttribute("href") || "").replace(/^mailto:/i, "").trim() || (a.textContent || "").trim())
    .map(e => e.toLowerCase().split("?")[0])
    .filter(Boolean);
  return emails.filter(e => e !== "help@sportsrecruits.com" && !e.endsWith("@sportsrecruits.com"))[0] || "";
}
function emailFallbackFromText(doc=document) {
  const txt = doc.body?.innerText || "";
  const matches = txt.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig) || [];
  for (const e of matches) {
    const m = e.toLowerCase();
    if (m !== "help@sportsrecruits.com" && !m.endsWith("@sportsrecruits.com")) return m;
  }
  return "";
}
function phoneFromLinksOrText(doc=document) {
  const tel = (doc.querySelector('a[href^="tel:"]')?.getAttribute("href") || "").replace(/^tel:/i,"").trim();
  if (tel) return tel;
  const txt = doc.body?.innerText || "";
  const m = txt.match(/(\+1\s*)?[(]?\d{3}[)]?\s*[-.]?\s*\d{3}\s*[-.]?\s*\d{4}/);
  return m ? m[0] : "";
}

function extractFields(doc = document, url = location.href) {
  const txt = getText(doc);
  const arr = txt.split("\n").map(s => s.trim()).filter(Boolean);

  const name        = extractName(doc);
  const grad_year   = valueNear(/^(GRAD\s*YR|Class\s*of)$/i, arr, txt);
  const hometown    = valueNear(/^HOMETOWN$/i,              arr, txt);
  const club        = valueNear(/^CLUB$/i,                  arr, txt);
  const position =
    valueInline(/POSITIONS?|PRIMARY\s*POSITION|POS/i, txt) ||
    valueAbove(POS_LABEL, arr) ||
    valueBelow(POS_LABEL, arr) ||
    extractPositionDOM(doc) || "";
  const height      = valueNear(/^(HEIGHT|HT)$/i,           arr, txt);
  const weight      = valueNear(/^(WEIGHT|WT)$/i,           arr, txt);
  const hand        = valueNear(/^DOMINANT\s*HAND$/i,       arr, txt);

  // ----- GPA (single column with optional tag) -----
  const gpaW = valueNear(/^GPA\s*\(weighted\)$/i,   arr, txt);
  const gpaU = valueNear(/^GPA\s*\(unweighted\)$/i, arr, txt);
  let gpa    = "";
  if (gpaW) gpa = `${gpaW} (weighted)`;
  else if (gpaU) gpa = `${gpaU} (unweighted)`;
  else gpa = valueNear(/^GPA$/i, arr, txt); // plain "GPA" label

  const g1_name  = valueNear(/^GUARDIAN\s*1\s*NAME$/i,  arr, txt);
  const g1_email = valueNear(/^GUARDIAN\s*1\s*EMAIL$/i, arr, txt);
  const g1_phone = valueNear(/^GUARDIAN\s*1\s*PHONE$/i, arr, txt);

  let email = firstNonSupportEmailFromLinks(doc) || emailFallbackFromText(doc);
  const phone = phoneFromLinksOrText(doc);

  return {
    name, url, grad_year, hometown, club, position, height, weight, hand,
    gpa, email, phone, g1_name, g1_email, g1_phone
  };
}


function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function waitFor(fn, {tries=240, interval=200} = {}) {
  for (let i=0; i<tries; i++) { try { if (fn()) return true; } catch {}
    await sleep(interval);
  }
  return false;
}

// scroll inside the profile iframe to trigger lazy rendering
async function scrollFrame(win, doc) {
  const step = Math.max(400, Math.floor((doc.body?.scrollHeight || 4000) / 10));
  for (let pass=0; pass<2; pass++) {                 // 2 passes down
    for (let y=0; y <= (doc.body?.scrollHeight || 0) + 1000; y += step) {
      win.scrollTo(0, y);
      await sleep(350);
    }
  }
  for (let y=(doc.body?.scrollHeight||0); y>=0; y -= step) { // and 1 pass up
    win.scrollTo(0, y);
    await sleep(250);
  }
}

// click common expanders/accordions so labels become visible
async function expandLikelyToggles(doc) {
  const candidates = Array.from(doc.querySelectorAll('button,[role="button"],summary,[data-testid]'))
    .filter(el => {
      const t = (el.innerText || el.textContent || "").trim().toLowerCase();
      return /show more|more|about|bio|academic|athletic|contact|guardian|details|info|profile|expand|open/.test(t);
    });
  for (const el of candidates.slice(0, 12)) { try { el.click(); await sleep(200); } catch {} }

  // generic accordions
  for (const sum of Array.from(doc.querySelectorAll('summary')).slice(0, 12)) {
    try { if (sum.closest('details') && !sum.closest('details').open) { sum.click(); await sleep(150); } } catch {}
  }
}

async function loadProfileDocInFrame(url, timeoutMs=120000){
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-20000px;top:-20000px;width:1600px;height:3200px;visibility:hidden;";
  frame.src = url;
  document.body.appendChild(frame);

  await Promise.race([ new Promise(res => frame.onload = res), sleep(12000) ]);

  const win = frame.contentWindow;
  const doc = frame.contentDocument;

  // initial wait for any content
  await waitFor(() => {
    const t = doc?.body?.innerText || "";
    return /Position|Class\s*of|GRAD\s*YR|HOMETOWN|HEIGHT|WEIGHT|DOMINANT\s*HAND|GPA|Guardian/i.test(t) ||
           doc.querySelector('a[href^="mailto:"]') || doc.querySelector('a[href^="tel:"]');
  }, { tries: 120, interval: 250 });

  // actively reveal content
  if (win && doc) {
    await scrollFrame(win, doc);
    await expandLikelyToggles(doc);
    // one more short scroll
    await scrollFrame(win, doc);
  }

  return { doc, frame, ready: !!doc };
}

function submitToGoogleForm(fields, entryMap, actionUrl){
  const params = new URLSearchParams();
  const alias = { grad_year:"grad", hometown:"home", position:"pos", height:"ht", weight:"wt" };

  const KEYS = [
    "url","name","grad_year","hometown","club","position",
    "height","weight","hand","gpa","email","phone",
    "g1_name","g1_email","g1_phone"
  ];

  for (const key of KEYS) {
    const entryKeyGuess = alias[key] || key;
    let entryId = entryMap[entryKeyGuess];

    // Back-compat for older forms that had gpaw/gpau instead of a single gpa field
    if (key === "gpa" && !entryId) entryId = entryMap.gpa || entryMap.gpaw || entryMap.gpau;

    if (entryId) params.append(entryId, fields[key] ?? "");
  }

  if (navigator.sendBeacon) {
    const ok = navigator.sendBeacon(
      actionUrl,
      new Blob([params.toString()], { type: "application/x-www-form-urlencoded;charset=UTF-8" })
    );
    if (ok) return;
  }
  fetch(actionUrl, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type":"application/x-www-form-urlencoded;charset=UTF-8" },
    body: params.toString()
  }).catch(()=>{});
}


/* -------------------------- UI: toasts -------------------------- */
function toast(msg, ms=1800){
  const t = document.createElement("div");
  t.textContent = msg;
  Object.assign(t.style, {
    position: "fixed", bottom: "60px", right: "16px",
    background: "#1a73e8", color: "#fff", padding: "8px 12px",
    borderRadius: "8px", zIndex: 999999, boxShadow:"0 4px 14px rgba(0,0,0,.2)"
  });
  document.body.appendChild(t);
  setTimeout(()=> t.remove(), ms);
}

/* -------------------------- Single profile button -------------------------- */
function injectSingleButton(){
  if (document.getElementById("imlca-grab-btn")) return;
  const btn = document.createElement("button");
  btn.id = "imlca-grab-btn";
  btn.textContent = "Save to Sheet";
  Object.assign(btn.style, {
    position: "fixed", right: "16px", bottom: "16px", zIndex: 999999,
    padding: "10px 14px", fontSize: "14px", borderRadius: "10px",
    border: "1px solid #ccc", background: "#fff", cursor: "pointer",
    boxShadow: "0 2px 10px rgba(0,0,0,.15)"
  });
  btn.addEventListener("click", async () => {
    // one quick retry if Position isn’t present yet
    let f = extractFields(document, location.href);
    if (!f.position) {
      await new Promise(r => setTimeout(r, 250));
      f = extractFields(document, location.href);
    }
    submitToGoogleForm(f, ENTRY, FORM_ACTION);
    toast("Submitted to Google Form → Sheet");
  });
  document.body.appendChild(btn);
}

/* -------------------------- Recruits feed exporter -------------------------- */
let EXPORTING = false;

function injectFeedPanel(){
  const id = "imlca-feed-panel";
  if (document.getElementById(id)) return;

  const panel = document.createElement("div");
  panel.id = id;
  panel.innerHTML = `
    <div style="position:fixed; right:16px; bottom:16px; z-index:999999;
                background:#fff; border:1px solid #ccc; border-radius:12px;
                padding:10px 12px; box-shadow:0 6px 24px rgba(0,0,0,.18);
                width: 280px; font: 14px system-ui;">
      <div style="font-weight:600; margin-bottom:8px;">Export feed → CSV</div>
      <button id="download-feed" style="width:100%; padding:10px;
              border-radius:8px; border:1px solid #1a73e8; background:#1a73e8;
              color:#fff; cursor:pointer;">Download Feed</button>
      <div style="margin-top:8px; color:#555;">Uses API with polite batching.</div>
    </div>
  `;
  document.body.appendChild(panel);
  panel.querySelector("#download-feed").addEventListener("click", window.downloadFeed);
}

async function autoScrollAll(){
  let last=0, same=0;
  for (let i=0;i<120;i++){
    window.scrollTo({top:document.body.scrollHeight, behavior:"smooth"});
    await new Promise(r=>setTimeout(r, 1200));
    const n = document.querySelectorAll('a[href^="/athlete/"]').length;
    if (n===last){ if (++same>=2) break; } else { same=0; last=n; }
  }
  window.scrollTo({top:0});
}

function feedUrls(){
  const urls = Array.from(document.querySelectorAll('a[href^="/athlete/"]'))
    .map(a => new URL(a.getAttribute("href"), location.origin).href);
  return Array.from(new Set(urls)).filter(u => /\/athlete\/[^/?#]+$/.test(u));
}


const IMPORTANT = ["position","grad_year","hometown","height","weight","hand","gpa","email","phone"];

function isThin(fields){
  let have = 0;
  for (const k of IMPORTANT) if (fields[k]) have++;
  return have < 3; // tweak threshold if you like
}

function mergePreferFilled(a, b){
  const out = { ...a };
  for (const k of Object.keys(b)) if (!out[k] && b[k]) out[k] = b[k];
  return out;
}


// fix the 32 limit of the DOM context window by gathering urls while scrolling
async function collectAllFeedUrls() {
  const seen = new Set();
  let stable = 0, lastSize = 0;

  // Scroll & harvest links as they appear (handles virtualized feeds)
  for (let i = 0; i < 240; i++) {
    window.scrollTo(0, document.body.scrollHeight);
    await sleep(1000);

    for (const a of document.querySelectorAll('a[href^="/athlete/"]')) {
      const href = a.getAttribute("href");
      if (!href) continue;
      const abs = new URL(href, location.origin).href;
      if (/\/athlete\/[^/?#]+$/.test(abs)) seen.add(abs);
    }

    // If we didn't find anything new a few cycles in a row, we're done
    if (seen.size === lastSize) {
      if (++stable >= 3) break;
    } else {
      stable = 0;
      lastSize = seen.size;
    }
  }

  window.scrollTo(0, 0);
  return Array.from(seen);
}


//grab the filters helpers
// --- decode filters from ?filters=... in the /recruits URL (handles base64url or raw JSON) ---
function _b64urlToStr(s){
  try {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return atob(s);
  } catch { return ""; }
}
function _safeJSON(s){ try { return JSON.parse(s); } catch { return null; } }

function _readFiltersFromUrl() {
  const raw = new URLSearchParams(location.search).get("filters");
  if (!raw) return null;

  // 1) try base64url-decoded JSON
  const maybeB64 = _safeJSON(_b64urlToStr(raw));
  if (maybeB64 && typeof maybeB64 === "object") return maybeB64;

  // 2) try percent-decoded JSON
  const maybeUri = _safeJSON(decodeURIComponent(raw));
  if (maybeUri && typeof maybeUri === "object") return maybeUri;

  // 3) lastly, try as-is JSON
  const maybePlain = _safeJSON(raw);
  if (maybePlain && typeof maybePlain === "object") return maybePlain;

  return null;
}

// ===== IMLCA feed scraper (idempotent, namespaced) =====
(() => {
  if (window.IMLCAFeed) {
    console.log("[IMLCA] Feed module already initialized");
    // still expose the command in case your button calls it
    window.downloadFeed = window.IMLCAFeed.downloadFeed;
    return;
  }

  const FEED_URL = "https://api.sportsrecruits.com/api/v1/athletes";
  const V2_URL = (id) =>
    `https://api.sportsrecruits.com/api/v2/resources/athletes/${id}?` +
    "query%5Binclude%5D%5B%40fragments%5D%5B%5D=athlete-profile%3Abasics&" +
    "query%5Binclude%5D%5BeventBeaconVideoCount%5D=true&" +
    "query%5Binclude%5D%5BsimilarUncommittedAthletesCount%5D=true";

  // polite pacing
  const PAGE_BATCH_SIZE   = 4;
  const PAGE_PAUSE_MS     = 600;
  const PAGE_JITTER_MS    = 400;
  const DETAIL_BATCH_SIZE = 6;
  const DETAIL_PAUSE_MS   = 300;
  const DETAIL_JITTER_MS  = 300;

  const ns = (window.IMLCAFeed = {});

  // ---------- Auth & utils ----------

  //for gpa
// --- GPA helpers (single source of truth) ---
ns._toNum = (v) => {
  if (v === null || v === undefined) return null;
  const n = Number(String(v).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
};

// Keep 2 dp when scale <= 10 (e.g., 4.00 / 5.00). For 10/100 scales trim trailing zeros.
// If denominator=true and scale is ~100, emit "100".
ns._fmt = (n, scaleHint, { denominator = false } = {}) => {
  if (n === null) return "";
  if (denominator && Math.abs(n - 100) < 1e-6) return "100";
  if (scaleHint !== null && scaleHint <= 10) return n.toFixed(2);
  let s = n.toString();
  if (s.includes(".")) s = s.replace(/\.?0+$/, "");
  return s;
};

ns._gpaPair = (value, scale, isWeighted, { withTag = true } = {}) => {
  const v  = ns._toNum(value);
  const sc = ns._toNum(scale);
  if (v === null && sc === null) return "";
  const left  = ns._fmt(v,  sc);
  const right = ns._fmt(sc, sc, { denominator: true });
  let out = (left && right) ? `${left}/${right}` : (left || right || "");
  if (withTag && (isWeighted === true || isWeighted === false)) {
    out += isWeighted ? " (weighted)" : " (unweighted)";
  }
  return out;
};

// Works with both API shapes:
//  - v2: a.gpa = { value, scale, isWeighted, scaledGpa? }
//  - legacy: { gpa, gpa_scale, gpa_is_weighted } possibly under resources.userPlayerInfos[*].attributes
ns.gpaFromAny = (a, r, { withTag = true } = {}) => {
  if (a?.gpa && typeof a.gpa === "object") {
    const g = a.gpa;
    return ns._gpaPair(g.value, g.scale, g.isWeighted, { withTag });
  }
  if (a && (a.gpa !== undefined || a.gpa_scale !== undefined)) {
    const isW = a.gpa_is_weighted === true || a.gpa_is_weighted === 1 || a.gpa_is_weighted === "1";
    return ns._gpaPair(a.gpa, a.gpa_scale ?? a.gpaScale, isW, { withTag });
  }
  const upi = Object.values(r?.userPlayerInfos || {})[0]?.attributes || {};
  if (upi.gpa !== undefined || upi.gpa_scale !== undefined) {
    const isW = upi.gpa_is_weighted === true || upi.gpa_is_weighted === 1 || upi.gpa_is_weighted === "1";
    return ns._gpaPair(upi.gpa, upi.gpa_scale ?? upi.gpaScale, isW, { withTag });
  }
  return "";
};

//end gpa

  ns.buildSRHeaders = async function () {
    const res = await chrome.runtime.sendMessage({ type: "sr.refreshSession" }).catch(() => ({}));
    const token = res?.token || "";
    if (!token) throw new Error("No session token. Are you logged in?");
    return {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "Bearer": token // non-standard header this API expects (matches your working call)
    };
  };

  ns.formatGPA = function(g){
    if (!g) return "";
    const left  = (g.value ?? "") !== "" ? String(g.value) : "";
    const right = (g.scaledGpa ?? g.scale ?? "") !== "" ? String(g.scaledGpa ?? g.scale) : "";
    let out = left && right ? `${left}/${right}` : (left || right || "");
    if (out) {
      if (g.isWeighted === true) out += " (weighted)";
      else if (g.isWeighted === false) out += " (unweighted)";
    }
    return out;
  };
  

  ns.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  ns.fetchJsonWith429Retry = async function (url, init, tries = 3) {
    let attempt = 0;
    while (true) {
      const res = await fetch(url, init);
      const ct = res.headers.get("content-type") || "";
      if (res.status === 429 && attempt < tries) {
        const ra = Number(res.headers.get("retry-after")) || 1;
        await ns.sleep(ra * 1000 + Math.floor(Math.random() * 300));
        attempt++;
        continue;
      }
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} ${res.statusText} — ${t.slice(0, 160)}`);
      }
      if (!ct.includes("application/json")) {
        const t = await res.text().catch(() => "");
        throw new Error(`Unexpected content-type: ${ct} — ${t.slice(0, 160)}`);
      }
      return res.json();
    }
  };

  ns.runInBatches = async function (items, batchSize, worker, { pauseMs = 0, jitterMs = 0 } = {}) {
    const out = [];
    for (let i = 0; i < items.length; i += batchSize) {
      const chunk = items.slice(i, i + batchSize);
      const results = await Promise.all(
        chunk.map(async (x) => {
          try { return await worker(x); }
          catch (e) { console.warn("batch item failed", e); return null; }
        })
      );
      out.push(...results.filter(Boolean));
      if (i + batchSize < items.length && (pauseMs || jitterMs)) {
        const jitter = jitterMs ? Math.floor(Math.random() * jitterMs) : 0;
        await ns.sleep(pauseMs + jitter);
      }
    }
    return out;
  };

  // ---------- Progress UI ----------
  ns.ensureProgressUI = function () {
    let el = document.getElementById("imlca-progress");
    if (el) return el;
    el = document.createElement("div");
    el.id = "imlca-progress";
    el.innerHTML = `
      <div style="position:fixed;right:16px;bottom:16px;z-index:999999;width:320px;background:#0b1220;color:#fff;font:14px/1.4 system-ui,Segoe UI,Arial;border:1px solid #1f2a44;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #1f2a44;">
          <strong>Downloading feed…</strong>
          <button id="imlca-progress-close" style="background:transparent;border:0;color:#9fb3c8;font-size:16px;cursor:pointer">✕</button>
        </div>
        <div style="padding:12px">
          <div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between"><span>Feed pages</span><span id="imlca-pages-label">0 / 0</span></div>
            <div style="height:8px;background:#1c2740;border-radius:6px;overflow:hidden;margin-top:6px">
              <div id="imlca-pages-bar" style="height:100%;width:0%;background:#3b82f6"></div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between"><span>Athlete details</span><span id="imlca-details-label">0 / 0</span></div>
            <div style="height:8px;background:#1c2740;border-radius:6px;overflow:hidden;margin-top:6px">
              <div id="imlca-details-bar" style="height:100%;width:0%;background:#22c55e"></div>
            </div>
          </div>
          <div id="imlca-status" style="margin-top:10px;color:#9fb3c8">Starting…</div>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.querySelector("#imlca-progress-close").onclick = () => el.remove();
    return el;
  };

  ns.updateProgressUI = function ({ pagesDone = 0, pagesTotal = 0, detailsDone = 0, detailsTotal = 0, status = "" }) {
    const el = ns.ensureProgressUI();
    el.querySelector("#imlca-pages-label").textContent   = `${pagesDone} / ${pagesTotal}`;
    el.querySelector("#imlca-details-label").textContent = `${detailsDone} / ${detailsTotal}`;
    el.querySelector("#imlca-pages-bar").style.width   = pagesTotal   ? `${Math.round((pagesDone / pagesTotal) * 100)}%`   : "0%";
    el.querySelector("#imlca-details-bar").style.width = detailsTotal ? `${Math.round((detailsDone / detailsTotal) * 100)}%` : "0%";
    if (status) el.querySelector("#imlca-status").textContent = status;
  };

  ns.finishProgressUI = function () { ns.updateProgressUI({ status: "Done. CSV downloaded." }); };
  ns.errorProgressUI  = function (msg) { ns.updateProgressUI({ status: `Failed: ${msg}` }); };

  // Returns `null` when the page has no filters set (so we won't send any).
  ns.getActiveFilters = function () {
    const f = _readFiltersFromUrl();
    if (!f) return null;
    // treat {} or only empty arrays as "no filters"
    const keys = Object.keys(f);
    const allEmpty = keys.length === 0 || keys.every(k => {
      const v = f[k];
      return v == null || (Array.isArray(v) && v.length === 0);
    });
    return allEmpty ? null : f;
  };



//debug

// ---- debug helpers ----
ns.mask = (s) => (typeof s === "string" && s.length > 12) ? (s.slice(0,6) + "…" + s.slice(-6)) : s;

ns.postWithDebug = async (url, { headers = {}, bodyObj, note = "" } = {}) => {
  const body = JSON.stringify(bodyObj ?? {});
  const opts = {
    method: "POST",
    headers: {
      "Accept": "application/json, text/plain, */*",
      "Content-Type": "application/json;charset=UTF-8",
      // your existing auth/csrf headers get merged in:
      ...headers,
    },
    body,
    credentials: "include",     // make sure cookies go with the request
  };

  // -- REQUEST LOG --
  const safeHeaders = {};
  for (const [k,v] of Object.entries(opts.headers)) {
    safeHeaders[k] = /token|auth|cookie/i.test(k) ? ns.mask(String(v)) : v;
  }
  console.groupCollapsed("%c[IMLCA] → POST", "color:#06f", url, note ? `(${note})` : "");
  try { console.log("request.headers", safeHeaders); } catch {}
  try { console.log("request.body", JSON.parse(body)); } catch { console.log("request.body(text)", body); }
  console.groupEnd();

  // -- DO THE FETCH --
  const res = await fetch(url, opts);

  // -- RESPONSE LOG --
  const text = await res.text();
  const ct = res.headers.get("content-type") || "";
  let data = null;
  try {
    data = text && ct.includes("application/json") ? JSON.parse(text) : JSON.parse(text);
  } catch {}

  console.groupCollapsed("%c[IMLCA] ← RESPONSE", res.ok ? "color:#0a0" : "color:#c00", res.status, res.statusText);
  try {
    const hdrs = {};
    res.headers.forEach((v,k) => hdrs[k] = /token|auth|set-cookie/i.test(k) ? ns.mask(v) : v);
    console.log("response.headers", hdrs);
  } catch {}
  if (data) console.log("response.json", data);
  else console.log("response.text", text?.slice(0, 4000));
  console.groupEnd();

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}\n` + (text?.slice(0, 1000) || ""));
  }
  return data ?? text;
};



// Reads category & filters from UI/url, then requests one page
ns.buildFeedBody = function (page) {
  const q = new URLSearchParams(location.search);
  const category = q.get("category") || "new";     // adjust if your site uses a different param
  const filters = ns.getActiveFilters?.() || ns._readFiltersFromUrl?.() || null;

  const body = { category, page: Number(page) || 1 };
  if (filters && typeof filters === "object" && Object.keys(filters).length) {
    body.filters = filters;
  }
  return body;
};

// ---- filter normalization helpers ----
ns._arr = (x) => Array.isArray(x) ? x : (x == null ? [] : [x]);
ns._val = (x) => (x && typeof x === "object")
  ? (x.value ?? x.id ?? x.key ?? x.slug ?? x.name ?? x)
  : x;

ns.normalizeFilters = function (raw) {
  if (!raw || typeof raw !== "object") return null;

  const norm = {};

  // classYear: array of numbers (e.g., [2027])
  if (raw.classYear !== undefined) {
    const ys = ns._arr(raw.classYear)
      .map(ns._val)
      .map(v => typeof v === "string" ? v.trim() : v)
      .map(v => Number(v))
      .filter(n => Number.isFinite(n));
    if (ys.length) norm.classYear = ys;
  }

  // competitiveness: array of strings (e.g., ["most","more","average"])
  if (raw.competitiveness !== undefined) {
    const comp = ns._arr(raw.competitiveness)
      .map(ns._val)          // pull "value" out of the objects
      .map(String)
      .map(s => s.trim())
      .filter(Boolean);
    if (comp.length) norm.competitiveness = comp;
  }

  // notCommitted: boolean
  if (raw.notCommitted !== undefined) {
    norm.notCommitted = !!raw.notCommitted;
  }

  // add other filters here as needed, always mapping to primitives

  // return null if nothing survived (so we omit filters entirely)
  return Object.keys(norm).length ? norm : null;
};

ns.fetchFeedPage = async function (page) {
  const headers = await ns.buildSRHeaders();

  // Prefer URL filters if present; otherwise take UI-derived filters.
  const raw = ns._readFiltersFromUrl?.() || ns.getActiveFilters?.() || null;
  const filters = ns.normalizeFilters(raw);

  const body = {
    category: "new",
    page: Number(page) || 1,
    searchRunId: null,
    ...(filters ? { filters } : {})
  };

  console.log("[IMLCA] feed body →", body); // sanity log
  return ns.fetchJsonWith429Retry(FEED_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    credentials: "include"
  });
};


  ns.parseFeedPagination = function (resp) {
    const pg = resp?.meta?.pagination || {};
    return { totalPages: Number(pg.total_pages) || 1 };
  };

  // Pull athlete (user) ids from data, included, and relationships
  ns.extractUserIdsFromFeed = function extractUserIdsFromFeed(resp) {
    const ids = new Set();

    const takeRow = (row) => {
      if (!row || typeof row !== "object") return;

      // Direct users rows
      if ((row.type === "users" || row.type === "user") && row.id) {
        ids.add(String(row.id));
      }

      // Users referenced via relationships (common on userPlayerInfos)
      const rel = row.relationships;
      if (rel && typeof rel === "object") {
        const tryRel = (name) => {
          const d = rel[name]?.data;
          if (Array.isArray(d)) d.forEach(takeRow);
          else if (d && (d.type === "users" || d.type === "user") && d.id) {
            ids.add(String(d.id));
          }
        };
        tryRel("user");
        tryRel("owner");
        // fallthrough: also allow generic walk of any relationship
        for (const k of Object.keys(rel)) {
          const d = rel[k]?.data;
          if (Array.isArray(d)) d.forEach(takeRow);
          else if (d) takeRow(d);
        }
      }

      // Sometimes nested as attributes.user or attributes.user.id
      const u = row.user || row.attributes?.user;
      if (u && typeof u === "object" && (u.id || u.data?.id)) {
        ids.add(String(u.id ?? u.data.id));
      }
    };

    (resp?.data || []).forEach(takeRow);
    (resp?.included || []).forEach(takeRow);

    // Last-resort shallow scan to catch any stray JSON:API objects
    const shallow = JSON.stringify(resp || {});
    shallow.replace(
      /"type"\s*:\s*"(?:users|user)"\s*,\s*"id"\s*:\s*"([^"]+)"/g,
      (_, id) => { ids.add(String(id)); return ""; }
    );

    return Array.from(ids);
  };



  ns.fetchAthleteDetailsV2 = async function (athleteId) {
    const headers = await ns.buildSRHeaders();
    return ns.fetchJsonWith429Retry(V2_URL(athleteId), { method: "GET", headers });
  };

  // ---------- Flatten & CSV ----------
  ns.flattenAthleteV2 = function (payload) {
    const rootId = payload?.root?.id ?? Object.keys(payload?.resources?.athletes || {})[0];
    const a = payload?.resources?.athletes?.[rootId] || {};
    const r = payload?.resources || {};
    const contacts = r.contacts || {};

    const guardian = (a.guardians || []).map(g => contacts[g.id]).find(Boolean) || {};

    // ===== HS COACH: from nonIntegratedAffiliations[].staff[] =====
    const hsAffiliation = (a.nonIntegratedAffiliations || []).find(x => x?.type === "highSchool" || x?.type === "high_school") || {};
    const highSchool = hsAffiliation?.organization?.name || "";
    const hsCoach = hsAffiliation?.staff?.[0] || {};

    // ===== CLUB COACH: follow clubAffiliations → organizationAffiliations → organizations → staff → clubStaffs =====
    let clubCoach = {};
    let club = "";

    // Get club affiliation ID
    const clubAffRef = (a.clubAffiliations || [])[0];
    if (clubAffRef?.id) {
      const orgAff = r.organizationAffiliations?.[clubAffRef.id] || {};
      const orgRef = orgAff.organization;
      if (orgRef?.id) {
        const org = r.organizations?.[orgRef.id] || {};
        club = org.name || "";
        // Find first staff member shown on athlete profiles
        const staffRefs = org.staff || [];
        for (const staffRef of staffRefs) {
          if (staffRef?.id) {
            const staff = r.clubStaffs?.[staffRef.id];
            if (staff && staff.shownOnAthleteProfiles) {
              clubCoach = staff;
              break;
            }
          }
        }
        // Fallback: take first staff if none marked shownOnAthleteProfiles
        if (!clubCoach.emailAddress && staffRefs[0]?.id) {
          clubCoach = r.clubStaffs?.[staffRefs[0].id] || {};
        }
      }
    }

    // Also check nonIntegratedAffiliations for club type (backup)
    if (!club) {
      const niClub = (a.nonIntegratedAffiliations || []).find(x => x?.type === "club");
      if (niClub?.organization?.name) club = niClub.organization.name;
      if (!clubCoach.emailAddress && niClub?.staff?.[0]) clubCoach = niClub.staff[0];
    }

    const gpa = ns.gpaFromAny(a, r, { withTag: true });

    return {
      name: `${a.firstName || ""} ${a.lastName || ""}`.trim(),
      url: a.urlSlug ? `https://sportsrecruits.com/athlete/${a.urlSlug}` : "",
      grad_year: a.classYear || "",
      hometown: [a.city, a.state].filter(Boolean).join(", "),
      club,
      high_school: highSchool,
      position: (a.positions || []).join(", "),
      height: a.height || "",
      weight: a.weight || "",
      hand: a.dominantHand || "",
      gpa,
      email: a.emailAddress || "",
      phone: a.phoneNumber || "",
      g1_name: (guardian.firstName || guardian.lastName)
        ? `${guardian.firstName || ""} ${guardian.lastName || ""}`.trim()
        : "",
      g1_email: guardian.emailAddress || "",
      g1_phone: guardian.phoneNumber || "",
      // Club coach fields
      club_coach_name: `${clubCoach.firstName || ""} ${clubCoach.lastName || ""}`.trim(),
      club_coach_email: clubCoach.emailAddress || "",
      club_coach_phone: clubCoach.phoneNumber || "",
      club_coach_title: clubCoach.position || "",
      // HS coach fields
      hs_coach_name: `${hsCoach.firstName || ""} ${hsCoach.lastName || ""}`.trim(),
      hs_coach_email: hsCoach.emailAddress || "",
      hs_coach_phone: hsCoach.phoneNumber || ""
    };
  };
  
  ns.downloadCSV = function (filename, rows) {
    const HEADERS = [
      "name","url","grad_year","hometown","club","high_school","position",
      "height","weight","hand","gpa","email","phone",
      "g1_name","g1_email","g1_phone",
      "club_coach_name","club_coach_email","club_coach_phone","club_coach_title",
      "hs_coach_name","hs_coach_email","hs_coach_phone"
    ];
    const lines = [
      HEADERS.join(","),
      ...rows.map(r => HEADERS.map(h => `"${String(r[h] ?? "").replace(/"/g,'""')}"`).join(","))
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  

  // ---------- Orchestrator ----------
  ns.downloadFeed = async function () {
    ns.ensureProgressUI();
    try {
      // 1) First page → pagination
      ns.updateProgressUI({ pagesDone: 0, pagesTotal: 0, detailsDone: 0, detailsTotal: 0, status: "Fetching page 1…" });
      const first = await ns.fetchFeedPage(1);
      const { totalPages } = ns.parseFeedPagination(first);

      let pagesDone = 1;
      ns.updateProgressUI({ pagesDone, pagesTotal: totalPages, status: `Fetched page 1 / ${totalPages}` });

      // Collect user IDs
      const idSet = new Set(ns.extractUserIdsFromFeed(first));
      const pages = [];
      for (let p = 2; p <= totalPages; p++) pages.push(p);

      // 2) Remaining pages (polite batches)
      await ns.runInBatches(
        pages,
        PAGE_BATCH_SIZE,
        async (p) => {
          const resp = await ns.fetchFeedPage(p);

          //debug

          const before = idSet.size;
          const got = ns.extractUserIdsFromFeed(resp);
          got.forEach(id => idSet.add(id));
          const gained = idSet.size - before;
          
          const tally = {};
          (resp.data || []).forEach(x => tally[x?.type] = (tally[x?.type]||0)+1);
          (resp.included || []).forEach(x => tally[x?.type] = (tally[x?.type]||0)+1);
          
          const relUsers = (resp.data || []).reduce((n, x) => n + (x?.relationships?.user ? 1 : 0), 0);
          
          console.log(`[IMLCA] page ${p}: +${gained} IDs (total ${idSet.size})`
            , { data: (resp.data||[]).length
              , includedUsers: (resp.included||[]).filter(x => x.type === "users").length
              , relUsers
              , tally });

          //end debug
          pagesDone++;
          ns.updateProgressUI({ pagesDone, pagesTotal: totalPages, status: `Fetched page ${p} / ${totalPages}` });
        },
        { pauseMs: PAGE_PAUSE_MS, jitterMs: PAGE_JITTER_MS }
      );

      const ids = Array.from(idSet);
      let detailsDone = 0;
      ns.updateProgressUI({ detailsDone, detailsTotal: ids.length, status: `Fetching details (0 / ${ids.length})…` });
      console.log(`[IMLCA] total athlete IDs: ${ids.length}`);

      // 3) Per-athlete details (polite batches)
      const rows = await ns.runInBatches(
        ids,
        DETAIL_BATCH_SIZE,
        async (id) => {
          const payload = await ns.fetchAthleteDetailsV2(id);
          const row = ns.flattenAthleteV2(payload);
          detailsDone++;
          ns.updateProgressUI({
            pagesDone,
            pagesTotal: totalPages,
            detailsDone,
            detailsTotal: ids.length,
            status: `Details ${detailsDone} / ${ids.length}`
          });
          return row;
        },
        { pauseMs: DETAIL_PAUSE_MS, jitterMs: DETAIL_JITTER_MS }
      );

      // 4) CSV
      ns.downloadCSV("athletes.csv", rows);
      ns.finishProgressUI();
      console.log(`[IMLCA] rows ready: ${rows.length}`);
    } catch (err) {
      console.error("[IMLCA] Download failed:", err);
      ns.errorProgressUI(err?.message || String(err));
      alert(`Download failed: ${err?.message || err}`);
    }
  };

  // expose for your button
  window.downloadFeed = ns.downloadFeed;
})();

/* -------------------------- init: route-aware -------------------------- */
(function init(){
  const p = location.pathname;
  if (p.startsWith("/athlete/"))       injectSingleButton();
  else if (p.startsWith("/recruits"))  injectFeedPanel();
})();


