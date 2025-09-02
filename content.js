// // ========= SET THIS TO YOUR REAL submission URL (not preview) =========
// const FORM_ACTION = "https://docs.google.com/forms/d/e/1FAIpQLSdg-EKsYrbEmQu-ohFAJ0apjMTK4dPPtdd8W05bYLnUxnsL7A/formResponse";
// // =====================================================================

// // Entry IDs from your form source
// const ENTRY = {
//   name:  "entry.708335135",   // Name
//   url:   "entry.425011518",   // URL
//   grad:  "entry.1524581514",  // GRAD YR
//   home:  "entry.703501434",   // HOMETOWN
//   club:  "entry.1697175283",  // CLUB
//   pos:   "entry.930554803",   // POSITION
//   ht:    "entry.734068553",   // HEIGHT
//   wt:    "entry.1011141737",  // WEIGHT
//   hand:  "entry.149633105",   // DOMINANT HAND
//   gpaw:  "entry.1347743030",  // GPA (weighted)
//   email: "entry.751683185",   // Email
//   phone: "entry.86255340"     // Phone
// };

// // ---- UI button
// (function injectButton() {
//   if (document.getElementById("imlca-grab-btn")) return;
//   const btn = document.createElement("button");
//   btn.id = "imlca-grab-btn";
//   btn.textContent = "Save to Sheet";
//   Object.assign(btn.style, {
//     position: "fixed", right: "16px", bottom: "16px", zIndex: 999999,
//     padding: "10px 14px", fontSize: "14px", borderRadius: "10px",
//     border: "1px solid #ccc", background: "#fff", cursor: "pointer",
//     boxShadow: "0 2px 10px rgba(0,0,0,.15)"
//   });
//   btn.addEventListener("click", handleClick);
//   document.body.appendChild(btn);
// })();

// // ---- helpers
// function clean(s){ return (s || "").replace(/\r/g,"").trim(); }
// function getLines(){ return clean(document.body.innerText).split("\n").map(s=>s.trim()).filter(Boolean); }

// function valueAbove(labelRegex, arr){
//   for (let i = 0; i < arr.length; i++) {
//     if (labelRegex.test(arr[i])) {
//       for (let j = i - 1; j >= 0; j--) { if (arr[j]) return arr[j]; }
//     }
//   }
//   return "";
// }
// function inlineAfter(labelRegex, txt){
//   const m = txt.match(new RegExp(labelRegex.source + "\\s*[:\\-]\\s*([^\\n]+)", "i"));
//   return m ? m[1].trim() : "";
// }

// function isLikelyName(str){
//   const w = str.trim().split(/\s+/);
//   if (w.length < 1 || w.length > 5) return false;
//   if (/[0-9@]/.test(str)) return false;
//   let capsish = 0;
//   for (const part of w) if (/^[A-Z][a-z'’-]*$/.test(part)) capsish++;
//   return capsish >= Math.max(1, Math.floor(w.length * 0.6));
// }

// function cleanName(raw) {
//   if (!raw) return "";
//   let n = raw.trim();
//   // Remove common SR suffixes
//   n = n.replace(/'s\s+Lacrosse\s+Recruiting\s+Profile$/i, "");
//   n = n.replace(/\s*\|\s*SportsRecruits.*$/i, "");
//   n = n.replace(/\s*–\s*SportsRecruits.*$/i, "");
//   return n.trim();
// }

// function extractName(){
//   // 1) meta tags
//   const metaOg = document.querySelector('meta[property="og:title"]')?.content?.trim();
//   if (metaOg) {
//     const candidate = cleanName(metaOg.split(/ [|–] /)[0]);
//     if (isLikelyName(candidate)) return candidate;
//   }
//   const metaTw = document.querySelector('meta[name="twitter:title"]')?.content?.trim();
//   if (metaTw) {
//     const candidate = cleanName(metaTw.split(/ [|–] /)[0]);
//     if (isLikelyName(candidate)) return candidate;
//   }

//   // 2) the line above a position line
//   const arr = getLines();
//   const posRegex = /(Attack|Midfield|Defense|Defence|Goalie|Face\s*Off|FO|LSM|Short\s*Stick|Long\s*Stick|Specialist)/i;
//   for (let i = 0; i < arr.length; i++){
//     if (posRegex.test(arr[i]) && arr[i-1] && isLikelyName(arr[i-1])) {
//       return cleanName(arr[i-1]);
//     }
//   }

//   // 3) header or title
//   const h1 = document.querySelector('h1,[role="heading"][aria-level="1"]')?.textContent?.trim();
//   if (h1 && isLikelyName(h1)) return cleanName(h1);

//   const dt = (document.title || '').split(/ [|–] /)[0].trim();
//   return cleanName(dt);
// }

// function firstNonSupportEmailFromLinks() {
//   const anchors = Array.from(document.querySelectorAll('a[href^="mailto:"]'));
//   const emails = anchors
//     .map(a => (a.getAttribute("href") || "").replace(/^mailto:/i, "").trim() || (a.textContent || "").trim())
//     .map(e => e.toLowerCase().split("?")[0])
//     .filter(Boolean);
//   return emails.filter(e => e !== "help@sportsrecruits.com" && !e.endsWith("@sportsrecruits.com"))[0] || "";
// }
// function emailFallbackFromText() {
//   const txt = document.body.innerText || "";
//   const matches = txt.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig) || [];
//   for (const e of matches) {
//     const m = e.toLowerCase();
//     if (m !== "help@sportsrecruits.com" && !m.endsWith("@sportsrecruits.com")) return m;
//   }
//   return "";
// }
// function phoneFromLinksOrText() {
//   const tel = (document.querySelector('a[href^="tel:"]')?.getAttribute("href") || "").replace(/^tel:/i,"").trim();
//   if (tel) return tel;
//   const txt = document.body.innerText || "";
//   const m = txt.match(/(\+1\s*)?[(]?\d{3}[)]?\s*[-.]?\s*\d{3}\s*[-.]?\s*\d{4}/);
//   return m ? m[0] : "";
// }

// // ---- extract
// function extractFields(){
//   const txt = clean(document.body.innerText);
//   const arr = getLines();

//   const name      = extractName();
//   const grad_year = valueAbove(/^(GRAD\s*YR|Class\s*of)$/i, arr) || inlineAfter(/GRAD\s*YR|Class\s*of/, txt);
//   const hometown  = valueAbove(/^HOMETOWN$/i, arr) || inlineAfter(/HOMETOWN/, txt);
//   const club      = valueAbove(/^CLUB$/i, arr) || inlineAfter(/\bclub\b/, txt);
//   const position  = valueAbove(/^POSITION$/i, arr) || inlineAfter(/POSITION/, txt);
//   const height    = valueAbove(/^(HEIGHT|HT)$/i, arr) || inlineAfter(/HEIGHT|HT/, txt);
//   const weight    = valueAbove(/^(WEIGHT|WT)$/i, arr) || inlineAfter(/WEIGHT|WT/, txt);
//   const hand      = valueAbove(/^DOMINANT\s+HAND$/i, arr) || inlineAfter(/DOMINANT\s+HAND/, txt);
//   const gpa_weighted = valueAbove(/^GPA\s*\(weighted\)$/i, arr) || inlineAfter(/GPA\s*\(weighted\)/, txt);

//   let email = firstNonSupportEmailFromLinks();
//   if (!email) email = emailFallbackFromText();
//   const phone = phoneFromLinksOrText();

//   return { name, url: location.href, grad_year, hometown, club, position, height, weight, hand, gpa_weighted, email, phone };
// }

// // ---- submit (URL then Name first, then rest)
// // function submitToGoogleForm(fields){
// //   const form = document.createElement("form");
// //   form.action = FORM_ACTION;
// //   form.method = "POST";
// //   form.target = "_blank";

// //   const add = (name, value) => {
// //     const input = document.createElement("input");
// //     input.type = "hidden"; input.name = name; input.value = value || "";
// //     form.appendChild(input);
// //   };

// //   // URL first, then Name second (sheet column order is still controlled by Form layout)
// //   add(ENTRY.url,   fields.url);
// //   add(ENTRY.name,  fields.name);
// //   add(ENTRY.grad,  fields.grad_year);
// //   add(ENTRY.home,  fields.hometown);
// //   add(ENTRY.club,  fields.club);
// //   add(ENTRY.pos,   fields.position);
// //   add(ENTRY.ht,    fields.height);
// //   add(ENTRY.wt,    fields.weight);
// //   add(ENTRY.hand,  fields.hand);
// //   add(ENTRY.gpaw,  fields.gpa_weighted);
// //   add(ENTRY.email, fields.email);
// //   add(ENTRY.phone, fields.phone);

// //   document.body.appendChild(form);
// //   form.submit();
// //   setTimeout(() => form.remove(), 500);
// // }

// function submitToGoogleForm(fields){
//   // ensure hidden iframe exists
//   let iframe = document.getElementById("imlca-hidden-frame");
//   if (!iframe) {
//     iframe = document.createElement("iframe");
//     iframe.id = "imlca-hidden-frame";
//     iframe.name = "imlca-hidden-frame";
//     Object.assign(iframe.style, {
//       display: "none", width: "0", height: "0", border: "0"
//     });
//     document.body.appendChild(iframe);
//   }

//   // build form
//   const form = document.createElement("form");
//   form.action = FORM_ACTION;
//   form.method = "POST";
//   form.target = "imlca-hidden-frame";   // <-- no tab opens

//   const add = (name, value) => {
//     const input = document.createElement("input");
//     input.type = "hidden"; input.name = name; input.value = value || "";
//     form.appendChild(input);
//   };

//   // URL then Name, then the rest
//   add(ENTRY.url,   fields.url);
//   add(ENTRY.name,  fields.name);
//   add(ENTRY.grad,  fields.grad_year);
//   add(ENTRY.home,  fields.hometown);
//   add(ENTRY.club,  fields.club);
//   add(ENTRY.pos,   fields.position);
//   add(ENTRY.ht,    fields.height);
//   add(ENTRY.wt,    fields.weight);
//   add(ENTRY.hand,  fields.hand);
//   add(ENTRY.gpaw,  fields.gpa_weighted);
//   add(ENTRY.email, fields.email);
//   add(ENTRY.phone, fields.phone);

//   document.body.appendChild(form);
//   form.submit();
//   setTimeout(() => form.remove(), 400);
// }


// function handleClick(){
//   const f = extractFields();
//   submitToGoogleForm(f);
//   const t = document.createElement("div");
//   t.textContent = "Submitted to Google Form → Sheet";
//   Object.assign(t.style, {
//     position: "fixed", bottom: "60px", right: "16px",
//     background: "#1a73e8", color: "#fff", padding: "8px 12px",
//     borderRadius: "8px", zIndex: 999999
//   });
//   document.body.appendChild(t);
//   setTimeout(()=> t.remove(), 1800);
// }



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
  gpaw:  "entry.1347743030",  // GPA (weighted)
  email: "entry.751683185",   // Email
  phone: "entry.86255340",     // Phone
  g1_name:  "entry.1780774488",
  g1_email: "entry.1862844187",
  g1_phone: "entry.1182823457"
};

const FEED_FORM_ACTION =
  "https://docs.google.com/forms/d/e/1FAIpQLSe-_x4_pHEKg9UyFYttwtIGNpkhXQVqKLHcfECvfA8dzPQuHQ/formResponse";

const ENTRY_FEED = {
  name:  "entry.708335135",
  url:   "entry.425011518",
  grad:  "entry.1524581514",
  home:  "entry.703501434",
  club:  "entry.1697175283",
  pos:   "entry.930554803",
  ht:    "entry.734068553",
  wt:    "entry.1011141737",
  hand:  "entry.149633105",
  gpaw:  "entry.1347743030",
  email: "entry.751683185",
  phone: "entry.86255340",
  g1_name:  "entry.1780774488",
  g1_email: "entry.1862844187",
  g1_phone: "entry.1182823457"
};

const DEFAULT_DELAY_MS = 3000; // polite staggering on feed export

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


// --- Position helpers (robust)
const POS_LABEL = /^(POSITION|POSITIONS|PRIMARY\s*POSITION|POS)$/i;

function cleanupPosition(s = "") {
  return s.replace(/^\s*Position[s]?\s*[:\-–]?\s*/i, "").replace(/\s{2,}/g, " ").trim();
}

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

  const name = extractName(doc);

  const grad_year    = valueNear(/^(GRAD\s*YR|Class\s*of)$/i, arr, txt);
  const hometown     = valueNear(/^HOMETOWN$/i,              arr, txt);
  const club         = valueNear(/^CLUB$/i,                  arr, txt);
  const position =
    // inline: "Position: Midfield" / "Primary Position: …"
    valueInline(/POSITIONS?|PRIMARY\s*POSITION|POS/i, txt) ||
    // value above the label (common SR layout)
    valueAbove(POS_LABEL, arr) ||
    // value below the label (seen on some cards)
    valueBelow(POS_LABEL, arr) ||
    // DOM siblings/parent + H1 chips + meta + text fallback
    extractPositionDOM(doc) ||
    "";
  const height       = valueNear(/^(HEIGHT|HT)$/i,           arr, txt);
  const weight       = valueNear(/^(WEIGHT|WT)$/i,           arr, txt);
  const hand         = valueNear(/^DOMINANT\s*HAND$/i,       arr, txt);
  const gpa_weighted = valueNear(/^GPA\s*\(weighted\)$/i,    arr, txt);

  const g1_name  = valueNear(/^GUARDIAN\s*1\s*NAME$/i,  arr, txt);
  const g1_email = valueNear(/^GUARDIAN\s*1\s*EMAIL$/i, arr, txt);
  const g1_phone = valueNear(/^GUARDIAN\s*1\s*PHONE$/i, arr, txt);

  let email = firstNonSupportEmailFromLinks(doc) || emailFallbackFromText(doc);
  const phone = phoneFromLinksOrText(doc);

  return { name, url, grad_year, hometown, club, position, height, weight, hand,
           gpa_weighted, email, phone, g1_name, g1_email, g1_phone };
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
  const alias = { grad_year:"grad", hometown:"home", position: "pos", height:"ht", weight:"wt", gpa_weighted:"gpaw" };
  for (const key of [
    "url","name","grad_year","hometown","club","position",
    "height","weight","hand","gpa_weighted","email","phone",
    "g1_name","g1_email","g1_phone"
  ]) {
    const entry = entryMap[ alias[key] || key ];
    if (entry) params.append(entry, fields[key] ?? "");
  }

  // Fire-and-forget; no visible page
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
  if (document.getElementById("imlca-feed-panel")) return;

  const panel = document.createElement("div");
  panel.id = "imlca-feed-panel";
  panel.innerHTML = `
    <div style="position:fixed; right:16px; bottom:16px; z-index:999999;
                background:#fff; border:1px solid #ccc; border-radius:12px;
                padding:10px 12px; box-shadow:0 6px 24px rgba(0,0,0,.18);
                width: 300px; font: 14px system-ui;">
      <div style="font-weight:600; margin-bottom:6px;">Export feed → Sheet</div>
      <label style="display:block; margin:6px 0 4px;">Max athletes (0 = all)</label>
      <input id="imlca-max" type="number" min="0" value="0" style="width:100%; padding:6px; border:1px solid #ddd; border-radius:8px;">
      <label style="display:block; margin:8px 0 4px;">Delay between profiles (ms)</label>
      <input id="imlca-delay" type="number" min="0" value="${DEFAULT_DELAY_MS}" style="width:100%; padding:6px; border:1px solid #ddd; border-radius:8px;">
      <div style="display:flex; gap:8px; margin-top:10px;">
        <button id="imlca-start" style="flex:1; padding:8px; border-radius:8px; border:1px solid #1a73e8; background:#1a73e8; color:#fff; cursor:pointer;">Start</button>
        <button id="imlca-stop"  style="flex:1; padding:8px; border-radius:8px; border:1px solid #aaa; background:#fff; color:#333; cursor:pointer;">Stop</button>
      </div>
      <div id="imlca-status" style="margin-top:8px; color:#555;">Idle</div>
    </div>
  `;
  document.body.appendChild(panel);

  panel.querySelector("#imlca-start").addEventListener("click", startExport);
  panel.querySelector("#imlca-stop").addEventListener("click", () => { EXPORTING = false; toast("Stopping after current profile…"); });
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


const IMPORTANT = ["position","grad_year","hometown","height","weight","hand","gpa_weighted","email","phone"];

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

async function startExport(){
  if (EXPORTING) return; EXPORTING = true;

  const max   = Math.max(0, parseInt(document.getElementById("imlca-max").value||"0",10));
  const delay = Math.max(0, parseInt(document.getElementById("imlca-delay").value||`${DEFAULT_DELAY_MS}`,10));
  const status = document.getElementById("imlca-status");

  status.textContent = "Scrolling to load feed…";
  await autoScrollAll();

  const all = feedUrls();
  if (!all.length){ status.textContent="No profiles found."; toast("No profiles found."); EXPORTING=false; return; }

  const list = max>0 ? all.slice(0,max) : all;
  status.textContent = `Found ${all.length}. Exporting ${list.length}…`;

  let done=0;
  for (const url of list){
    if (!EXPORTING) break;
    try{
      const { doc, frame } = await loadProfileDocInFrame(url);
      let fields = extractFields(doc, url);
  
      // fallback: parse the server HTML and merge if the first pass is thin
      if (isThin(fields)) {
        try {
          const serverDoc = await fetchDoc(url);            // your existing fetch+DOMParser
          const fallback  = extractFields(serverDoc, url);
          fields = mergePreferFilled(fields, fallback);
        } catch {}
      }
  
      submitToGoogleForm(fields, ENTRY_FEED, FEED_FORM_ACTION);
      done++;
      frame?.remove();
  
      status.textContent = `Submitted ${done}/${list.length} — waiting ${delay} ms…`;
    } catch (err){
      console.error("Error on", url, err);
      status.textContent = `Error on ${url}. Continuing…`;
    }
    if (delay) await sleep(delay);
  }  

  EXPORTING=false;
  status.textContent = `Done. Submitted ${done}/${list.length}.`;
  toast(`Export complete: ${done} profiles`);
}


/* -------------------------- init: route-aware -------------------------- */
(function init(){
  const p = location.pathname;
  if (p.startsWith("/athlete/"))       injectSingleButton();
  else if (p.startsWith("/recruits"))  injectFeedPanel();
})();
