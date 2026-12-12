const KEYS = Object.keys(PARTS), $ = s => document.querySelector(s), app = $("#app");
const tg = window.Telegram?.WebApp, inTg = !!tg?.initData;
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

/* ---------- 3D: model bitta, rasm har bir kartaning canvas'iga ko‘chiriladi ---------- */
let G3 = null, g3state = "load"; // load | ok | fail
const GROUP = { oyoq: ["quads", "hams", "glutes", "calves", "adductors"], kokrak: ["chest"], orqa: ["lats", "traps", "lowback"], yelka: ["fdelt", "sdelt", "rdelt"], biceps: ["biceps"], triceps: ["triceps"] };
// Bo‘lim kartasidagi yaqin kadr: [burchak, kadrga sig‘adigan nuqtalar]
const SHOT = { oyoq: [28, [[-.2, .42, 0], [.2, .88, 0]]], kokrak: [18, [[-.2, 1.18, 0], [.2, 1.42, 0]]], orqa: [158, [[-.2, 1.08, 0], [.2, 1.42, 0]]], yelka: [52, [[.05, 1.22, 0], [.3, 1.46, 0]]], biceps: [40, [[.18, 1.14, 0], [.42, 1.38, 0]]], triceps: [128, [[.18, 1.14, 0], [.42, 1.38, 0]]] };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stills = {}, view3 = {}; // view3[id] = {az, play, t}
let live = [], raf = 0, lastT = 0;
const dpr = () => Math.min(2, devicePixelRatio || 1);
const fit = c => { const w = Math.round(c.clientWidth * dpr()), h = Math.round(c.clientHeight * dpr()); return { w, h }; };
function still(c, key, paint) { // bir marta chiziladi, keyin xotiradan olinadi
  const { w, h } = fit(c); if (!w) return; const k = key + w + "x" + h;
  if (!stills[k]) { const o = document.createElement("canvas"); paint(o, { w, h }); stills[k] = o; }
  c.width = w; c.height = h; c.getContext("2d").drawImage(stills[k], 0, 0);
}
const lazy = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
  const c = e.target;
  if (c.dataset.live) { c._on = e.isIntersecting; if (c._on) kick(); }
  else if (e.isIntersecting) { lazy.unobserve(c); thumb(c); }
}), { rootMargin: "120px" }) : null;
function thumb(c) {
  const d = c.dataset;
  if (d.ex) still(c, "e" + d.ex, (o, s) => G3.draw(o, d.ex, .62, { ...s }));
  if (d.group) { const [az, pts] = SHOT[d.group], lv = Object.fromEntries(GROUP[d.group].map(m => [m, 1])); still(c, "g" + d.group, (o, s) => G3.drawBody(o, lv, az, { ...s, el: 8, pts: pts.map(p => G3.vec(p)) })); }
}
const doneLevels = () => { const lv = {}; KEYS.forEach(k => doneN(k) === 2 && GROUP[k].forEach(m => lv[m] = -1)); return lv; };
function mount() {
  live = []; lazy?.disconnect(); cancelAnimationFrame(raf); raf = 0;
  document.body.dataset.g3 = g3state; if (g3state !== "ok") return;
  const lv = doneLevels();
  document.querySelectorAll("canvas[data-az]").forEach(c => still(c, "b" + c.dataset.az + JSON.stringify(lv), (o, s) => G3.drawBody(o, lv, +c.dataset.az, s)));
  document.querySelectorAll("canvas[data-live]").forEach(c => { c._on = true; live.push(c); spin(c); paint(c); lazy?.observe(c); });
  document.querySelectorAll("canvas[data-ex],canvas[data-group]").forEach(c => lazy ? lazy.observe(c) : thumb(c));
  kick();
}
const V3 = id => view3[id] ||= { az: null, play: !calm, t: 0 };
function paint(c) { const id = c.dataset.live, v = V3(id), s = fit(c); if (!s.w) return; G3.draw(c, id, G3.phase(v.t), { ...s, az: v.az ?? undefined, t2: G3.phase(v.t + 1.7) }); }
function kick() { if (!raf && !document.hidden && live.some(c => c._on && V3(c.dataset.live).play)) { lastT = 0; raf = requestAnimationFrame(loop); } }
function loop(now) {
  raf = 0; const dt = lastT ? (now - lastT) / 1000 : 0;
  if (!lastT || dt > .03) { lastT = now; live.forEach(c => { const v = V3(c.dataset.live); if (c._on && v.play) { v.t += Math.min(dt, .1); paint(c); } }); }
  if (!document.hidden && live.some(c => c._on && V3(c.dataset.live).play)) raf = requestAnimationFrame(loop);
}
document.addEventListener("visibilitychange", kick);
function spin(c) { // barmoq bilan yonga surib, modelni aylantirish
  const id = c.dataset.live, v = V3(id);
  c.onpointerdown = e => { const x0 = e.clientX, a0 = v.az ?? G3.EX[id].az ?? 35; c.setPointerCapture(e.pointerId);
    c.onpointermove = m => { v.az = a0 - (m.clientX - x0) * .7; if (!v.play) paint(c); };
    c.onpointerup = c.onpointercancel = () => c.onpointermove = null; };
}
async function boot3d() {
  try { const m = await import("./body3d.js?v=3"); await m.ready("body.bin?v=3"); G3 = m; g3state = "ok"; }
  catch (e) { console.warn(e); g3state = "fail"; }
  render();
}

/* ---------- ko‘rinish ---------- */
const doneN = k => +isDone(k, 0) + +isDone(k, 1);
const exId = (k, n, i = S.picks[k][n]) => k + "ab"[n] + i;
const figures = label => `<div class="stage duo"><canvas data-az="0" role="img" aria-label="${label}: old tomon"></canvas><canvas data-az="180" role="img" aria-label="${label}: orqa tomon"></canvas><p class="wait">3D model yuklanmoqda</p></div>`;
function body() {
  const n = count(), last = S.history[0];
  return (incoming ? `<div class="notice"><b>Sherigingiz mashqlarini yubordi</b><br>Olsangiz, har bir mushakka sherigingiz tanlagan mashqlar chiqadi.${n ? " Bugungi belgilar o‘chadi." : ""}
    <div><button data-do="accept">Shularni olish</button><button data-do="reject">O‘zimniki qolsin</button></div></div>` : "") +
  `<h1>Qaysi mushakni ishlaymiz?</h1><p class="soft">${n ? `Bugun 12 mashqdan ${n} tasi bajarildi. Tugagan mushaklar yashil.` : g3state === "fail" ? "3D model bu qurilmada ochilmadi. Mushakni ro‘yxatdan tanlang." : "Tanadagi mushakni bosing, mashq va trenajorni tavsiya qilaman."}</p>
  ${figures("Tana")}
  <div class="parts">${KEYS.map(k => `<button data-part="${k}"><canvas data-group="${k}" aria-hidden="true"></canvas><b>${PARTS[k].name}</b><span class="${doneN(k) === 2 ? "ok" : "soft"}">${["2 xil mashq", "1 tasi qoldi", "Bajarildi"][doneN(k)]}</span></button>`).join("")}</div>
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
const names = l => l.map(m => MUSCLE_NAMES[m]).join(", ");
function part() {
  const k = S.cur, t = tip(k);
  const card = n => { const e = ex(k, n), id = exId(k, n), m = G3 ? G3.musclesOf(id) : null, v = V3(id);
    return `<section class="ex"><div class="stage"><canvas data-live="${id}" role="img" aria-label="${e[0]}: harakat animatsiyasi"></canvas><p class="wait">3D model yuklanmoqda</p>
      <div class="ctl"><div class="seg"><button data-cam="${id}:15">Oldi</button><button data-cam="${id}:90">Yoni</button><button data-cam="${id}:165">Orqasi</button></div><button class="play" data-play="${id}" aria-label="${v.play ? "To‘xtatish" : "Davom ettirish"}">${v.play ? ICON.pause : ICON.play}</button></div></div>
    <h2>${n + 1}. ${e[0]}</h2>
    <p class="dose"><span>${e[1]}</span><span>${S.sets} set</span><span>${n ? "10–15" : "8–12"} marta</span></p>
    ${m ? `<p class="mus"><i class="p"></i>Asosiy: ${names(m.p)}${m.s.length ? `<br><i class="s"></i>Yordamchi: ${names(m.s)}` : ""}</p>` : ""}
    <ol class="steps">${e[2].map(x => `<li>${x}</li>`).join("")}</ol>
    <div class="act"><button class="done" data-done="${n}" aria-pressed="${isDone(k, n)}">${isDone(k, n) ? "Bajarildi ✓" : "Bajardim"}</button><button class="link" data-video="${n}">Jonli videosi</button></div></section>`; };
  const other = n => `<h3>${n + 1}-mashq o‘rniga</h3><div class="alts">` + PARTS[k][n ? "b" : "a"].map((e, i) => i === S.picks[k][n] ? "" : `<button data-pick="${n}${i}"><canvas data-ex="${exId(k, n, i)}" aria-hidden="true"></canvas><b>${e[0]}</b><span class="soft">${e[1]}</span></button>`).join("") + `</div>`;
  return `<h1 class="top">${PARTS[k].name}</h1>${t ? `<p class="tip">${t}</p>` : ""}${card(0)}${card(1)}
  <section class="others"><h2>Joy band bo‘lsa</h2><p class="soft">Boshqasini bossangiz, tavsiya o‘rniga o‘sha turadi.</p>${other(0)}${other(1)}</section>
  <div class="foot"><div><button class="main" data-do="back">Boshqa mushakni tanlash</button></div></div>`;
}
const ICON = { pause: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12M14 4v12"/></svg>`, play: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>` };
function finish() {
  const n = S.history[0].done.length;
  return `<h1>${n === 12 ? "Butun tana ishlandi" : `12 mashqdan ${n} tasi bajarildi`}</h1><p class="soft">Yashil mushaklarda ikkala mashq ham tugadi. Keyingi safar bugun qilinmagan mashqlar tavsiya qilinadi.</p>${figures("Natija")}
  <div class="foot"><div><button class="main" data-do="new">Yangi mashg‘ulot</button></div></div>`;
}
function render(top) {
  app.innerHTML = { body, part, finish }[S.view](); mount();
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
// Barmoq mushak chetiga tushsa, atrofdagi nuqtalar ham tekshiriladi.
function tapBody(c, e) {
  const r = c.getBoundingClientRect(), hit = (dx, dy) => MUSCLE_PART[G3.pick(+c.dataset.az, ((e.clientX + dx - r.left) / r.width) * 2 - 1, 1 - ((e.clientY + dy - r.top) / r.height) * 2, r.width / r.height)];
  let k; for (const [x, y] of [[0, 0], [0, -9], [0, 9], [-9, 0], [9, 0]]) if (k = hit(x, y)) break;
  if (k) openPart(k);
}
document.addEventListener("click", e => {
  const map = e.target.closest("canvas[data-az]");
  if (map && G3 && S.view === "body") return tapBody(map, e);
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.part) openPart(d.part);
  else if (d.cam) { const [id, az] = d.cam.split(":"); V3(id).az = +az; const c = $(`canvas[data-live="${id}"]`); if (G3) paint(c); }
  else if (d.play) { const v = V3(d.play); v.play = !v.play; b.innerHTML = v.play ? ICON.pause : ICON.play; b.setAttribute("aria-label", v.play ? "To‘xtatish" : "Davom ettirish"); kick(); }
  else if (d.sets) { S.sets = +d.sets; commit(); }
  else if (d.done) { S.done[S.cur + d.done] = !isDone(S.cur, d.done); buzz(); commit(); $(`[data-done="${d.done}"]`).focus({ preventScroll: true }); }
  else if (d.pick) { const [n, i] = d.pick; S.picks[S.cur][n] = +i; S.done[S.cur + n] = false; commit(true); toast("Almashtirildi: " + ex(S.cur, +n)[0]); }
  else if (d.video) { const u = "https://www.youtube.com/results?search_query=" + encodeURIComponent(ex(S.cur, +d.video)[3] + " proper form"); inTg ? tg.openLink(u) : open(u, "_blank", "noopener"); }
});

/* ---------- boshlash ---------- */
function theme() {
  const dark = inTg ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (inTg && tg.isVersionAtLeast("6.1")) { const c = dark ? "#161d21" : "#ffffff"; tg.setBackgroundColor(c); if (tg.isVersionAtLeast("6.9")) tg.setHeaderColor(c); }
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
  render(); boot3d();
})();
addEventListener("resize", () => { clearTimeout(boot3d.t); boot3d.t = setTimeout(mount, 200); });
