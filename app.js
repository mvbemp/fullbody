const KEYS = Object.keys(PARTS), $ = s => document.querySelector(s), app = $("#app");
const tg = window.Telegram?.WebApp, inTg = !!tg?.initData;
const SIZE = { oyoq: 104, orqa: 96, kokrak: 84, yelka: 72, biceps: 60, triceps: 50 };
const INK = { oyoq: "#fff", orqa: "#fff", kokrak: "#17252e", yelka: "#fff", biceps: "#17252e", triceps: "#fff" };
const STORE = "fullbody1";
let S = { order: ["oyoq", "orqa", "kokrak", "yelka", "biceps", "triceps"], picks: {}, sets: 3, done: {}, view: "plan", cur: null, history: [], seen: "" };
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
  const text = "Bugungi fullbody:\n" + S.order.map((k, i) => `${i + 1}. ${PARTS[k].name}: ${ex(k, 0)[0]}, ${ex(k, 1)[0]}`).join("\n");
  const url = BOT_LINK ? `${BOT_LINK}?startapp=${encode()}` : location.protocol === "https:" ? `${location.origin}${location.pathname}?p=${encode()}` : "";
  if (inTg && url) return tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
  try { await navigator.clipboard.writeText(url ? text + "\n" + url : text); toast("Reja nusxalandi. Guruhga joylang."); }
  catch { toast("Nusxalab bo‘lmadi. Ilovani Telegramda oching."); }
}

/* ---------- ko‘rinish ---------- */
function drawBar() {
  const svg = $("#bar"), live = S.view !== "plan";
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
function orderTip() {
  const at = k => S.order.indexOf(k);
  if (at("triceps") < at("kokrak")) return "Qo‘l orqasi ko‘krakdan oldin turibdi. U charchasa, ko‘krak pressida vazn kamayadi.";
  if (at("biceps") < at("orqa")) return "Qo‘l oldi orqadan oldin turibdi. U charchasa, tortish mashqlarida vazn kamayadi.";
  if (at("triceps") < at("yelka")) return "Qo‘l orqasi yelkadan oldin turibdi. U charchasa, yelka pressi qiyinlashadi.";
  return "";
}
function plan() {
  const last = S.history[0], tip = orderTip(), going = count() > 0;
  return (incoming ? `<div class="notice"><b>Sherigingiz reja yubordi</b><br>${incoming.order.map(k => PARTS[k].name).join(" – ")}${going ? "<br>Uni olsangiz, bugungi belgilar o‘chadi." : ""}
    <div><button data-do="accept">Shu rejani olish</button><button data-do="reject">O‘zimniki qolsin</button></div></div>` : "") +
  `<div class="intro"><h1>Bugun nimadan boshlaymiz?</h1><p class="soft">${last ? "O‘tgan safar: " + last.order.map(k => PARTS[k].name.toLowerCase()).join(" – ") + "." : "Tartibni surib o‘zgartiring. Har bir qismga ikki xil mashq tanlangan."}</p></div>
  <ol class="list">${S.order.map(k => `<li class="row" data-k="${k}"><span class="disc" style="background:var(--${k})"></span><div class="txt"><h2>${PARTS[k].name}</h2><p>${ex(k, 0)[0]}</p><p>${ex(k, 1)[0]}</p></div>
    <button class="grip" data-grip="${k}" aria-label="${PARTS[k].name}: o‘rnini yuqori va pastki tugmalar bilan o‘zgartiring"><svg viewBox="0 0 22 22"><path d="M3 6h16M3 11h16M3 16h16"/></svg></button></li>`).join("")}</ol>
  ${tip ? `<p class="tip">${tip}</p>` : ""}
  <div class="sets"><span>Har mashqda setlar soni</span><div class="seg">${[2, 3, 4].map(n => `<button data-sets="${n}" aria-pressed="${S.sets === n}" aria-label="${n} set">${n}</button>`).join("")}</div></div>
  <button class="link" data-do="share">Rejani sheriklarga yuborish</button>
  <div class="foot"><div><button class="main" data-do="start">${going ? "Davom ettirish" : "Mashg‘ulotni boshlash"}</button></div></div>`;
}
function work() {
  const k = S.cur, i = S.order.indexOf(k), next = S.order[i + 1];
  return `<div class="hero" style="background:var(--${k});color:${INK[k]}"><h1 tabindex="-1">${PARTS[k].name}</h1><span>${i + 1}-qism, jami ${S.order.length}</span></div>` +
  [0, 1].map(n => { const e = ex(k, n); return `<section class="ex"><h2>${e[0]}</h2><p class="dose">${S.sets} set, ${n ? "10–15" : "8–12"} marta. ${e[1]}</p><p class="soft">${e[2]}</p>
    <div class="act"><button class="done" data-done="${n}" aria-pressed="${isDone(k, n)}">${isDone(k, n) ? "Bajarildi ✓" : "Bajardim"}</button><button class="link" data-swap="${n}">Joy band</button><button class="link" data-video="${n}">Videosi</button></div></section>`; }).join("") +
  `<div class="foot"><div><button class="side" data-do="prev">${i ? "Oldingi" : "Reja"}</button><button class="main" data-do="next">${next ? "Keyingi: " + PARTS[next].name : `Yakunlash (${count()}/12)`}</button></div></div>`;
}
function finish() {
  const h = S.history[0], n = h.done.length;
  return `<div class="intro"><h1>${n === 12 ? "Shtanga to‘liq yuklandi" : `12 mashqdan ${n} tasi bajarildi`}</h1><p class="soft">Keyingi safar bugun qilinmagan mashqlar tavsiya qilinadi. Tartibni yana o‘zingiz tanlaysiz.</p></div>
  <div class="foot"><div><button class="main" data-do="new">Yangi reja tuzish</button></div></div>`;
}
function render(top) {
  app.innerHTML = { plan, work, finish }[S.view](); drawBar();
  if (inTg) S.view === "work" ? tg.BackButton.show() : tg.BackButton.hide();
  if (top) scrollTo(0, 0);
}
const commit = top => { save(); render(top); };
let toastT; function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }
const buzz = t => inTg && tg.isVersionAtLeast("6.1") && (t === "ok" ? tg.HapticFeedback.notificationOccurred("success") : tg.HapticFeedback.impactOccurred("light"));

/* ---------- amallar ---------- */
const DO = {
  share,
  accept() { S.order = incoming.order; S.picks = incoming.picks; S.done = {}; S.cur = null; DO.reject(); },
  reject() { S.seen = incoming.code; incoming = null; commit(); },
  start() { S.cur = S.order.find(k => !isDone(k, 0) || !isDone(k, 1)) || S.order.at(-1); S.view = "work"; commit(true); },
  prev() { const i = S.order.indexOf(S.cur); i ? S.cur = S.order[i - 1] : S.view = "plan"; commit(true); },
  next() {
    const n = S.order[S.order.indexOf(S.cur) + 1];
    if (n) S.cur = n;
    else if (!count()) return toast("Avval bajargan mashqingizni belgilang.");
    else {
      const done = S.order.flatMap(k => [0, 1].filter(n => isDone(k, n)).map(n => k + "ab"[n] + S.picks[k][n]));
      S.history = [{ date: new Date().toISOString().slice(0, 10), order: [...S.order], done }, ...S.history].slice(0, 8);
      S.view = "finish"; buzz("ok");
    }
    commit(true);
  },
  new() { S.done = {}; S.cur = null; S.picks = recommend(); S.view = "plan"; commit(true); },
  close() { $("#sheet").close(); }
};
function openSwap(n) {
  const k = S.cur, d = $("#sheet");
  d.innerHTML = `<h2 id="sheet-title">O‘rniga nima qilamiz?</h2>` + PARTS[k][n ? "b" : "a"].map((e, i) => `<button class="opt" data-pick="${n}${i}" aria-current="${S.picks[k][n] === i}">${e[0]}<span>${e[1]}</span></button>`).join("") + `<button class="main" data-do="close">Yopish</button>`;
  d.showModal();
}
document.addEventListener("click", e => {
  if (e.target === $("#sheet")) return DO.close();
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.sets) { S.sets = +d.sets; commit(); }
  else if (d.done) { S.done[S.cur + d.done] = !isDone(S.cur, d.done); buzz(); commit(); $(`[data-done="${d.done}"]`).focus({ preventScroll: true }); }
  else if (d.swap) openSwap(+d.swap);
  else if (d.pick) { const [n, i] = d.pick; if (S.picks[S.cur][n] !== +i) { S.picks[S.cur][n] = +i; S.done[S.cur + n] = false; } DO.close(); commit(); }
  else if (d.video) { const u = "https://www.youtube.com/results?search_query=" + encodeURIComponent(ex(S.cur, +d.video)[3] + " proper form"); inTg ? tg.openLink(u) : open(u, "_blank", "noopener"); }
});

/* ---------- tartibni surish ---------- */
function moveTo(k, to) { const o = S.order.filter(x => x !== k); o.splice(to, 0, k); S.order = o; }
document.addEventListener("pointerdown", e => {
  const grip = e.target.closest(".grip"); if (!grip || e.button) return;
  const k = grip.dataset.grip, rows = [...document.querySelectorAll(".row")], from = S.order.indexOf(k), row = rows[from];
  const mid = rows.map(r => r.offsetTop + r.offsetHeight / 2), step = row.offsetHeight + 6, y0 = e.pageY; let to = from;
  grip.setPointerCapture(e.pointerId); row.classList.add("drag"); rows.forEach(r => r !== row && r.classList.add("move"));
  const move = v => {
    const dy = v.pageY - y0, c = mid[from] + dy; row.style.transform = `translateY(${dy}px)`;
    const t = rows.filter((r, i) => i !== from && (i < from ? mid[i] < c : mid[i] <= c)).length;
    if (t !== to) { to = t; buzz(); }
    rows.forEach((r, i) => { if (i !== from) r.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ""; });
  };
  const end = v => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", end); grip.removeEventListener("pointercancel", end);
    if (v.type === "pointerup") moveTo(k, to); commit(); };
  grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
});
document.addEventListener("keydown", e => {
  const k = e.target.dataset?.grip, d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!k || !d) return;
  e.preventDefault(); const to = S.order.indexOf(k) + d; if (to < 0 || to >= S.order.length) return;
  moveTo(k, to); commit(); $(`[data-grip="${k}"]`).focus();
});

/* ---------- boshlash ---------- */
function theme() {
  const dark = inTg ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (inTg && tg.isVersionAtLeast("6.1")) { const c = dark ? "#1d2a32" : "#dfe5e8"; tg.setBackgroundColor(c); if (tg.isVersionAtLeast("6.9")) tg.setHeaderColor(c); }
}
(async () => {
  theme(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  if (inTg) { tg.ready(); tg.expand(); if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes(); tg.onEvent("themeChanged", theme); tg.BackButton.onClick(() => $("#sheet").open ? DO.close() : DO.prev()); }
  try { const v = JSON.parse(await load()); if (v && validOrder(v.order) && Array.isArray(v.history)) S = { ...S, ...v }; } catch {}
  if (!validPicks(S.picks)) S.picks = recommend();
  if (S.view === "work" && !S.order.includes(S.cur)) S.view = "plan";
  const got = decode(inTg && tg.initDataUnsafe.start_param || new URLSearchParams(location.search).get("p"));
  if (got && got.code !== S.seen && got.code !== encode()) { incoming = got; S.view = "plan"; }
  render();
})();
