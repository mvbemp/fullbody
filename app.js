const KEYS = Object.keys(PARTS), $ = s => document.querySelector(s), app = $("#app");
const tg = window.Telegram?.WebApp, inTg = !!tg?.initData;
const SIZE = { oyoq: 104, orqa: 96, kokrak: 84, yelka: 72, biceps: 60, triceps: 50 };
const INK = { oyoq: "#fff", orqa: "#fff", kokrak: "#17252e", yelka: "#fff", biceps: "#17252e", triceps: "#fff" };
const STORE = "fullbody1";
let S = { order: ["oyoq", "orqa", "kokrak", "yelka", "biceps", "triceps"], picks: {}, sets: 3, done: {}, view: "body", cur: null, history: [], seen: "" };
let incoming = null;

/* ---------- saqlash: Telegramda bulut, brauzerda localStorage ---------- */
const cloud = inTg && tg.isVersionAtLeast("6.9") ? tg.CloudStorage : null;
function save() {
  const v = JSON.stringify(S);
  try { localStorage.setItem(STORE, v); } catch {}
  cloud?.setItem(STORE, v, () => {});
}
function load() {
  const local = () => { try { return localStorage.getItem(STORE); } catch { return null; } };
  if (!cloud) return Promise.resolve(local());
  return new Promise(ok => {
    const t = setTimeout(() => ok(local()), 2500);
    cloud.getItem(STORE, (e, v) => { clearTimeout(t); ok(e || !v ? local() : v); });
  });
}

/* ---------- tavsiya: eng uzoq vaqt qilinmagan mashq ---------- */
function recommend() {
  const picks = {};
  for (const k of KEYS) picks[k] = ["a", "b"].map(slot => {
    const age = i => { const n = S.history.findIndex(h => h.done.includes(k + slot + i)); return n < 0 ? 99 : n; };
    return PARTS[k][slot].map((_, i) => i).sort((x, y) => age(y) - age(x) || x - y)[0];
  });
  return picks;
}
const ex = (k, n) => PARTS[k][n ? "b" : "a"][S.picks[k][n]];
const isDone = (k, n) => !!S.done[k + n];
const count = () => Object.values(S.done).filter(Boolean).length;
const validPicks = p => p && KEYS.every(k => Array.isArray(p[k]) && PARTS[k].a[p[k][0]] && PARTS[k].b[p[k][1]]);
const validOrder = o => Array.isArray(o) && o.length === KEYS.length && KEYS.every(k => o.includes(k));

/* ---------- ulashish: har mushak uchun 3 raqam ---------- */
const encode = () => S.order.map(k => KEYS.indexOf(k) + S.picks[k].join("")).join("");
function decode(c) {
  if (!/^\d{18}$/.test(c || "")) return null;
  const order = [], picks = {};
  for (const [g, a, b] of c.match(/.{3}/g)) { order.push(KEYS[g]); picks[KEYS[g]] = [+a, +b]; }
  return validOrder(order) && validPicks(picks) ? { order, picks, code: c } : null;
}
async function share() {
  const text = "Bugungi mashqlar:\n" + S.order.map(k => `${PARTS[k].name}: ${ex(k, 0)[0]}, ${ex(k, 1)[0]}`).join("\n");
  const url = `${BOT_LINK}?startapp=${encode()}`;
  if (inTg) return tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
  try { await navigator.clipboard.writeText(text + "\n" + url); toast("Mashqlar nusxalandi. Guruhga joylang."); }
  catch { toast("Nusxalab bo‘lmadi. Ilovani Telegramda oching."); }
}

/* ---------- ko‘rinish ---------- */
function drawBar() {
  $("header").hidden = S.view !== "finish";
  const svg = $("#bar"), live = true;
  if (!svg.querySelector(".plate")) svg.innerHTML =
    `<rect x="2" y="54" width="356" height="8" rx="2" fill="var(--steel)"/><rect x="126" y="50" width="7" height="16" rx="2" fill="var(--ink)"/><rect x="227" y="50" width="7" height="16" rx="2" fill="var(--ink)"/>` +
    KEYS.flatMap(k => [0, 1].map(n => `<g class="plate" data-p="${k + n}"><rect x="0" y="${58 - SIZE[k] / 2}" width="16" height="${SIZE[k]}" rx="4" fill="var(--${k})"/></g>`)).join("");
  S.order.forEach((k, i) => [0, 1].forEach(n => {
    const g = svg.querySelector(`[data-p="${k + n}"]`);
    g.style.transform = `translateX(${n ? 236 + i * 18 : 108 - i * 18}px)`;
    g.classList.toggle("empty", live && !isDone(k, n));
  }));
  svg.setAttribute("aria-label", live ? `Shtanga: 12 mashqdan ${count()} tasi bajarildi` : "Shtanga: disklar mushaklar tartibida");
}
/* Tana: o‘ng yarmi chizilgan, chap yarmi uning aksi. "" = bosilmaydigan qism. */
const DELT = "M24 55C36 53 44 62 43 76C43 82 40 86 37 88C33 80 29 70 24 64Z", ARM = "M37 91C43 86 47 93 48 103C49 113 47 122 44 127C38 122 35 110 35 100C35 96 36 93 37 91Z",
  CALF = "M15 235C22 231 29 231 31 237C35 253 30 276 25 297L17 297C14 276 10 253 15 235Z",
  REST = ["M44 130C50 127 54 139 57 153L60 171L53 173C47 159 42 143 44 130Z", "M53 176L61 174C65 182 63 192 58 194C54 192 52 184 53 176Z", "M15 224C20 226 26 226 30 223L30 230C25 229 20 229 15 231Z", "M16 300L26 300L31 309L14 309Z"];
const FRONT = [...REST.map(d => ["", d]), ["", "M1 40L7 38L8 46L22 54L1 57Z"], ["", "M1 96C10 100 21 98 30 93C29 110 26 125 28 140L14 158L1 162Z"],
  ["yelka", DELT], ["kokrak", "M1 60L22 58C29 66 33 76 34 85C28 95 10 97 1 92Z"], ["biceps", ARM],
  ["oyoq", "M29 144C37 160 38 185 32 213C27 221 18 221 14 213C8 195 3 180 2 166L15 161Z"], ["oyoq", CALF]];
const BACK = [...REST.map(d => ["", d]), ["", "M1 143L14 137L25 127C26 133 27 139 28 144L1 150Z"],
  ["yelka", DELT], ["orqa", "M1 38L7 38L8 46L22 54C21 68 14 84 1 98Z"], ["orqa", "M25 67C30 73 34 80 35 89C33 108 25 123 14 133L1 139L1 102C14 90 22 79 25 67Z"], ["triceps", ARM],
  ["oyoq", "M1 154L28 148C35 158 35 172 29 178C18 184 6 182 1 176Z"], ["oyoq", "M3 183C12 188 24 187 32 181C36 195 34 206 31 215C26 221 18 221 14 215C8 205 4 195 3 183Z"], ["oyoq", CALF]];
const doneN = k => +isDone(k, 0) + +isDone(k, 1);
function figure(list, x, label) {
  const half = list.map(([k, d]) => `<path d="${d}"${k ? ` class="m${doneN(k) === 2 ? " off" : ""}" data-part="${k}" fill="var(--${k})"` : ` class="rest"`}/>`).join("");
  return `<g transform="translate(${x} 0)"><ellipse class="rest" cx="0" cy="20" rx="12.5" ry="16"/><g>${half}</g><g transform="scale(-1 1)">${half}</g><text y="328" text-anchor="middle">${label}</text></g>`;
}
function body() {
  const n = count(), last = S.history[0];
  return (incoming ? `<div class="notice"><b>Sherigingiz mashqlarini yubordi</b><br>Olsangiz, har bir mushakka sherigingiz tanlagan mashqlar chiqadi.${n ? " Bugungi belgilar o‘chadi." : ""}
    <div><button data-do="accept">Shularni olish</button><button data-do="reject">O‘zimniki qolsin</button></div></div>` : "") +
  `<div class="intro"><h1>Qaysi mushakni ishlaymiz?</h1><p class="soft">${n ? `Bugun 12 mashqdan ${n} tasi bajarildi.` : "Tanadan yoki ro‘yxatdan tanlang, mashq va trenajorni tavsiya qilaman."}</p></div>
  <svg class="body" viewBox="0 0 300 334" aria-hidden="true">${figure(FRONT, 78, "Old tomon")}${figure(BACK, 222, "Orqa tomon")}</svg>
  <div class="parts">${KEYS.map(k => `<button data-part="${k}"><span class="disc" style="background:var(--${k})"></span><b>${PARTS[k].name}</b><span class="soft">${["", "1/2", "✓"][doneN(k)]}</span></button>`).join("")}</div>
  ${last ? `<p class="soft last">O‘tgan safargi tartib: ${last.order.map(k => PARTS[k].name.toLowerCase().replace(", ", " va ")).join(", ")}.</p>` : ""}
  <div class="sets"><span>Har mashqda setlar soni</span><div class="seg">${[2, 3, 4].map(n => `<button data-sets="${n}" aria-pressed="${S.sets === n}" aria-label="${n} set">${n}</button>`).join("")}</div></div>
  <button class="link" data-do="share">Mashqlarni sheriklarga yuborish</button>
  ${n ? `<div class="foot"><div><button class="main" data-do="end">Mashg‘ulotni yakunlash (${n}/12)</button></div></div>` : ""}`;
}
function tip(k) {
  const open = p => doneN(p) === 0;
  if (doneN(k)) return "";
  if (k === "triceps" && (open("kokrak") || open("yelka"))) return `${open("kokrak") ? "Ko‘krak" : "Yelka"} hali qilinmagan. Qo‘l orqasi oldin charchasa, pressda vazn kamayadi.`;
  if (k === "biceps" && open("orqa")) return "Orqa hali qilinmagan. Qo‘l oldi oldin charchasa, tortish mashqlarida vazn kamayadi.";
  return "";
}
function part() {
  const k = S.cur, t = tip(k);
  const other = n => `<h3>${n + 1}-mashq o‘rniga</h3>` + PARTS[k][n ? "b" : "a"].map((e, i) => i === S.picks[k][n] ? "" : `<button class="opt" data-pick="${n}${i}">${e[0]}<span>${e[1]}</span></button>`).join("");
  return `<div class="hero" style="background:var(--${k});color:${INK[k]}"><h1>${PARTS[k].name}</h1></div>${t ? `<p class="tip">${t}</p>` : ""}` +
  [0, 1].map(n => { const e = ex(k, n); return `<section class="ex"><h2>${n + 1}. ${e[0]}</h2><p class="dose">Jihoz: ${e[1].toLowerCase()}. ${S.sets} set, ${n ? "10–15" : "8–12"} marta</p><p class="soft">${e[2]}</p>
    <div class="act"><button class="done" data-done="${n}" aria-pressed="${isDone(k, n)}">${isDone(k, n) ? "Bajarildi ✓" : "Bajardim"}</button><button class="link" data-video="${n}">Videosi</button></div></section>`; }).join("") +
  `<section class="others"><h2>Joy band bo‘lsa</h2><p class="soft">Boshqasini bossangiz, tavsiya o‘rniga o‘sha turadi.</p>${other(0)}${other(1)}</section>
  <div class="foot"><div><button class="main" data-do="back">Boshqa mushakni tanlash</button></div></div>`;
}
function finish() {
  const h = S.history[0], n = h.done.length;
  return `<div class="intro"><h1>${n === 12 ? "Shtanga to‘liq yuklandi" : `12 mashqdan ${n} tasi bajarildi`}</h1><p class="soft">Keyingi safar har bir mushakka bugun qilinmagan mashqlar tavsiya qilinadi.</p></div>
  <div class="foot"><div><button class="main" data-do="new">Yangi mashg‘ulot</button></div></div>`;
}
function render(top) {
  app.innerHTML = { body, part, finish }[S.view](); drawBar();
  if (inTg) S.view === "part" ? tg.BackButton.show() : tg.BackButton.hide();
  if (top) scrollTo(0, 0);
}
const commit = top => { save(); render(top); };
let toastT; function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }
const buzz = t => inTg && tg.isVersionAtLeast("6.1") && (t === "ok" ? tg.HapticFeedback.notificationOccurred("success") : tg.HapticFeedback.impactOccurred("light"));

/* ---------- amallar ---------- */
const DO = {
  share,
  accept() { S.picks = incoming.picks; S.done = {}; S.cur = null; DO.reject(); },
  reject() { S.seen = incoming.code; incoming = null; commit(); },
  back() { S.view = "body"; commit(true); },
  end() {
    const order = S.order.filter(doneN);
    const done = order.flatMap(k => [0, 1].filter(n => isDone(k, n)).map(n => k + "ab"[n] + S.picks[k][n]));
    S.history = [{ date: new Date().toISOString().slice(0, 10), order, done }, ...S.history].slice(0, 8);
    S.view = "finish"; buzz("ok"); commit(true);
  },
  new() { S.done = {}; S.cur = null; S.picks = recommend(); S.view = "body"; commit(true); }
};
// Tanlash tartibi = mashg‘ulot tartibi: yangi mushak boshlanganlardan keyin turadi.
function openPart(k) {
  if (!doneN(k)) { const begun = S.order.filter(x => x !== k && doneN(x)); S.order = [...begun, k, ...S.order.filter(x => x !== k && !begun.includes(x))]; }
  S.cur = k; S.view = "part"; buzz(); commit(true);
}
document.addEventListener("click", e => {
  const b = e.target.closest("button, [data-part]"); if (!b) return; const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.part) openPart(d.part);
  else if (d.sets) { S.sets = +d.sets; commit(); }
  else if (d.done) { S.done[S.cur + d.done] = !isDone(S.cur, d.done); buzz(); commit(); $(`[data-done="${d.done}"]`).focus({ preventScroll: true }); }
  else if (d.pick) { const [n, i] = d.pick; S.picks[S.cur][n] = +i; S.done[S.cur + n] = false; commit(true); toast("Almashtirildi: " + ex(S.cur, +n)[0]); }
  else if (d.video) { const u = "https://www.youtube.com/results?search_query=" + encodeURIComponent(ex(S.cur, +d.video)[3] + " proper form"); inTg ? tg.openLink(u) : open(u, "_blank", "noopener"); }
});

/* ---------- boshlash ---------- */
function theme() {
  const dark = inTg ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (inTg && tg.isVersionAtLeast("6.1")) { const c = dark ? "#1d2a32" : "#dfe5e8"; tg.setBackgroundColor(c); if (tg.isVersionAtLeast("6.9")) tg.setHeaderColor(c); }
}
(async () => {
  theme(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  if (inTg) { tg.ready(); tg.expand(); if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes(); tg.onEvent("themeChanged", theme); tg.BackButton.onClick(DO.back); }
  try { const v = JSON.parse(await load()); if (v && validOrder(v.order) && Array.isArray(v.history)) S = { ...S, ...v }; } catch {}
  if (!validPicks(S.picks)) S.picks = recommend();
  if (S.view !== "finish" && !(S.view === "part" && KEYS.includes(S.cur))) S.view = "body";
  if (S.view === "finish" && !S.history.length) S.view = "body";
  const got = decode(inTg && tg.initDataUnsafe.start_param || new URLSearchParams(location.search).get("p"));
  if (got && got.code !== S.seen && got.code !== encode()) { incoming = got; S.view = "body"; }
  render();
})();
