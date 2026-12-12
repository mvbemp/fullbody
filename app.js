const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], app = $("#app");
const tg = window.Telegram?.WebApp, inTg = !!tg?.initData;
const X = Object.fromEntries(LIB.map(([id, name, gear, level, kind, steps, en]) => [id, { id, name, gear, level, kind, steps, en }]));
const M = Object.fromEntries(MUSCLES.map(([id, title, word, az, pts]) => [id, { id, title, word, az, pts }]));
let V = { v: "home" }, gear = null, skip = {};
try { gear = localStorage.getItem("gear"); } catch {}
if (!GEAR[gear]) gear = null;

/* ---------- 3D: model bitta, rasm har bir canvas'ga ko‘chiriladi ---------- */
let G3 = null, g3 = "load"; // load | ok | fail
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stills = new Map(), view = {}; // view[id] = {az, play, t, slow}
let live = [], raf = 0, last = 0, queue = [], qT = 0;
const VW = id => view[id] ||= { az: null, play: !calm, t: 0, slow: false };
const fit = c => { const d = Math.min(2, devicePixelRatio || 1); return { w: Math.round(c.clientWidth * d), h: Math.round(c.clientHeight * d) }; };
function still(c, key, draw) { // bir marta chiziladi, keyin xotiradan olinadi
  const s = fit(c); if (!s.w || !c.isConnected) return; const k = key + s.w + "x" + s.h;
  if (!stills.has(k)) { const o = document.createElement("canvas"); draw(o, s); stills.set(k, o); if (stills.size > 90) stills.delete(stills.keys().next().value); }
  c.width = s.w; c.height = s.h; c.getContext("2d").drawImage(stills.get(k), 0, 0);
}
function thumb(c) {
  const d = c.dataset;
  if (d.ex) still(c, "e" + d.ex, (o, s) => G3.draw(o, d.ex, .8, { ...s, t2: 0 }));
  if (d.mus) { const m = M[d.mus]; still(c, "m" + m.id, (o, s) => G3.drawBody(o, { [m.id]: 1 }, m.az, { ...s, el: 6, pad: /delt|ceps|fore/.test(m.id) ? .62 : .8, pts: m.pts.map(G3.vec) })); }
  if (d.az) { const lv = d.lv ? JSON.parse(d.lv) : {}; still(c, "b" + d.az + d.lv, (o, s) => G3.drawBody(o, lv, +d.az, s)); }
}
// Rasmlar ekranga kirganda, kadr boshiga bittadan chiziladi: aylantirish qotmaydi.
function drain() { qT = 0; const c = queue.shift(); if (c) thumb(c); if (queue.length) qT = requestAnimationFrame(drain); }
const lazy = new IntersectionObserver(es => { es.forEach(e => {
  const c = e.target;
  if (c.dataset.live) { c._on = e.intersectionRatio; return; }
  if (e.isIntersecting) { lazy.unobserve(c); queue.push(c); }
}); if (queue.length && !qT) qT = requestAnimationFrame(drain); kick(); }, { rootMargin: "160px 0px", threshold: [0, .25, .5, .75, 1] });
function mount() {
  live = []; queue = []; lazy.disconnect(); cancelAnimationFrame(raf); raf = 0;
  document.body.dataset.g3 = g3; if (g3 !== "ok") return;
  $$("canvas[data-az]").forEach(thumb);
  $$("canvas[data-live]").forEach(c => { live.push(c); spin(c); paint(c); lazy.observe(c); });
  $$("canvas[data-ex],canvas[data-mus]").forEach(c => lazy.observe(c));
}
// Telefon ulgurmasa, rasm o‘lchami kichrayadi; foydasi bo‘lmasa (masalan, quvvat tejash rejimi), qaytariladi.
let quality = 1, acc = 0, cnt = -60, before = 0, fixed = false;
function pace(dt) {
  if (dt > .1 || fixed || ++cnt <= 0) return; // boshidagi bir soniya hisobga olinmaydi
  acc += dt; if (cnt < 40) return;
  const avg = acc / cnt; acc = cnt = 0;
  if (before && avg > before * .88) { quality = Math.min(1, quality + .15); fixed = true; return; }
  before = 0; if (avg > .022 && quality > .6) { before = avg; quality -= .15; }
}
const CUE = { out: "Kuch bering, nafas chiqaring", top: "Bir soniya ushlang", in: "Sekin qaytaring, nafas oling", hold: "Bir tekis nafas oling", alt: "Bir maromda davom eting" };
function paint(c) {
  const id = c.dataset.live, v = VW(id), s = fit(c); if (!s.w) return;
  const q = quality; s.w = Math.round(s.w * q); s.h = Math.round(s.h * q);
  const a = G3.phase(id, v.t), b = G3.phase(id, v.t + a.T / 2);
  G3.draw(c, id, a.t, { ...s, az: v.az ?? undefined, t2: b.t, sec: v.t });
  const cue = c.parentNode.querySelector(".cue"); if (cue && cue._k !== a.k) { cue._k = a.k; cue.textContent = CUE[a.k]; }
}
const moving = v => v.play || v.held || v.to != null || v.av;
// Aylantirish: qo‘yib yuborilganda sekin to‘xtaydi, tugma bosilganda silliq buriladi.
function turn(v, d) {
  if (v.held) { v.av = ((v.av || 0) * .7) + (v.az - (v.pa ?? v.az)) / Math.max(d, .008) * .3; v.pa = v.az; return; }
  v.pa = null;
  if (v.to != null) { v.az += (v.to - v.az) * (1 - Math.exp(-9 * d)); if (Math.abs(v.to - v.az) < .3) { v.az = v.to; v.to = null; } }
  else if (v.av) { v.az += v.av * d; v.av *= Math.exp(-4 * d); if (Math.abs(v.av) < 4) v.av = 0; }
}
// Bir vaqtda faqat ekran o‘rtasiga eng yaqin animatsiya yuradi.
function current() {
  let best = null, bd = 1e9; const mid = innerHeight / 2;
  for (const c of live) if (c._on > 0 && moving(VW(c.dataset.live))) { const r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = c; } }
  return best;
}
function kick() { if (!raf && !document.hidden && g3 === "ok" && current()) { last = 0; raf = requestAnimationFrame(loop); } }
function loop(now) {
  raf = 0; const c = current(); if (!c || document.hidden) return;
  const dt = last ? (now - last) / 1000 : 0;
  if (!last || dt > .012) { // 60 kadr; 120 Hz ekranda ham ortiqcha chizilmaydi
    last = now; if (dt) pace(dt); const v = VW(c.dataset.live), d = Math.min(dt, .05);
    v.rate = (v.rate ?? 1) + ((v.slow ? .4 : 1) - (v.rate ?? 1)) * (1 - Math.exp(-d * 6)); v.dt = v.dt ? v.dt + (d - v.dt) * .2 : d;
    if (v.play) v.t += v.dt * v.rate; turn(v, d); paint(c);
  }
  raf = requestAnimationFrame(loop);
}
document.addEventListener("visibilitychange", kick);
function spin(c) { // barmoq bilan yonga surib, modelni aylantirish
  const id = c.dataset.live, v = VW(id);
  c.onpointerdown = e => { const x0 = e.clientX, a0 = v.az ?? G3.EX[id].az ?? 35; c.setPointerCapture(e.pointerId); c._drag = false; v.az = a0; v.to = null; v.av = 0;
    c.onpointermove = m => { if (Math.abs(m.clientX - x0) > 6) c._drag = true; if (!c._drag) return; v.held = true; v.az = a0 - (m.clientX - x0) * .7; kick(); };
    c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; v.held = false; if (calm) v.av = 0; kick(); }; };
}

/* ---------- tavsiya ---------- */
const uses = (id, m) => MAP[id].p.includes(m);
const inGear = e => !gear || GEAR[gear].includes(e.gear);
const listFor = m => LIB.map(r => X[r[0]]).filter(e => uses(e.id, m));
// Har bir mushak uchun ikki xil mashq: avval asosiy, keyin qo‘shimcha; har bosishda keyingi juftlik.
function advise(m) {
  const l = listFor(m).filter(inGear), rank = e => MAP[e.id].p[0] === m ? 0 : 1, n = skip[m] || 0;
  const sort = k => l.filter(e => e.kind === k).sort((a, b) => rank(a) - rank(b) || a.level - b.level);
  const c = sort("c"), i = sort("i"), all = [...c, ...i];
  if (all.length < 3) return all;
  if (!c.length || !i.length) return [all[n * 2 % all.length], all[(n * 2 + 1) % all.length]];
  return [c[n % c.length], i[n % i.length]];
}
const dose = e => MAP[e.id].hold ? "3 marta, 20–40 soniyadan" : e.id === "tr_farm" ? "3–4 marta, 20–40 metrdan" : ["calves", "abs", "forearm"].includes(MAP[e.id].p[0]) ? "3 set, 12–20 marta" : e.kind === "c" ? "3–4 set, 8–12 marta" : "3 set, 10–15 marta";

/* ---------- ekranlar ---------- */
const ICON = { pause: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12M14 4v12"/></svg>`, play: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>` };
const words = l => l.map(m => M[m].word).join(", ");
const wait = `<p class="wait">3D model yuklanmoqda</p>`;
const duo = (label, lv = {}) => `<div class="stage duo">${[[0, "old"], [180, "orqa"]].map(([a, s]) => `<canvas data-az="${a}" data-lv='${JSON.stringify(lv)}' role="img" aria-label="${label}: ${s} tomon"></canvas>`).join("")}${wait}</div>`;
const tile = e => `<button class="tile" data-open="${e.id}"><canvas data-ex="${e.id}" aria-hidden="true"></canvas><b>${e.name}</b><span class="soft">${e.gear}</span></button>`;
const home = () => `<h1>Qaysi mushakni ishlaymiz?</h1><p class="soft">${g3 === "fail" ? "3D model bu qurilmada ochilmadi. Mushakni ro‘yxatdan tanlang." : `Tanadagi mushakni bosing. ${LIB.length} ta mashqdan moslarini ko‘rsataman.`}</p>
  <div class="map">${duo("Tana")}</div>
  <h2 class="gap">Barcha mushaklar</h2>
  <div class="grid">${MUSCLES.map(([id, t]) => `<button class="tile" data-mus-open="${id}"><canvas data-mus="${id}" aria-hidden="true"></canvas><b>${t}</b><span class="soft">${listFor(id).length} ta mashq</span></button>`).join("")}</div><p class="src">Mushaklar: <a href="https://www.z-anatomy.com" target="_blank" rel="noopener">Z-Anatomy</a> va BodyParts3D (CC BY-SA). Tana: MakeHuman. <a href="https://github.com/mvbemp/fullbody/blob/main/MANBALAR.md" target="_blank" rel="noopener">Manbalar haqida</a></p>`;
function muscle(m) {
  const all = listFor(m), rec = advise(m), rest = all.filter(inGear).filter(e => !rec.includes(e));
  const has = Object.keys(GEAR).filter(g => all.some(e => GEAR[g].includes(e.gear)));
  return `<h1>${M[m].title}</h1>
  <div class="chips" role="group" aria-label="Jihoz"><button data-gear="" aria-pressed="${!gear}">Hammasi</button>${[...new Set([...has, ...(gear ? [gear] : [])])].map(g => `<button data-gear="${g}" aria-pressed="${gear === g}">${g}</button>`).join("")}</div>
  ${rec.length ? `<div class="row"><h2>Tavsiya qilaman</h2>${all.filter(inGear).length > 2 ? `<button class="link" data-do="next">Boshqa juftlik</button>` : ""}</div>
  ${rec.map(e => `<button class="rec" data-open="${e.id}"><span class="stage"><canvas data-live="${e.id}" aria-hidden="true"></canvas>${wait}</span><b>${e.name}</b><span class="soft">${e.gear}. ${dose(e)}</span></button>`).join("")}`
    : `<p class="empty">Bu jihoz bilan ${M[m].word} uchun mashq yo‘q. Yuqoridan boshqa jihozni tanlang.</p>`}
  ${rest.length ? `<h2 class="gap">Yana ${rest.length} ta mashq</h2><div class="grid">${rest.map(tile).join("")}</div>` : ""}`;
}
function exercise(id) {
  const e = X[id], m = MAP[id], v = VW(id), lv = {}; m.s.forEach(x => lv[x] = .5); m.p.forEach(x => lv[x] = 1);
  const alt = listFor(m.p[0]).filter(x => x.id !== id).sort((a, b) => (a.kind !== e.kind) - (b.kind !== e.kind) || (a.gear === e.gear) - (b.gear === e.gear)).slice(0, 4);
  return `<h1>${e.name}</h1><p class="facts"><span>${e.gear}</span><span>${LEVELS[e.level]}</span><span>${dose(e)}</span></p>
  <div class="stage main"><canvas data-live="${id}" role="img" aria-label="${e.name}: harakat animatsiyasi"></canvas><p class="cue"></p>${wait}
    <div class="ctl"><div class="seg"><button data-cam="15">Oldi</button><button data-cam="90">Yoni</button><button data-cam="165">Orqasi</button></div><div class="seg"><button data-do="slow" aria-pressed="${v.slow}">Sekin</button><button class="ico" data-do="play" aria-label="${v.play ? "To‘xtatish" : "Davom ettirish"}">${v.play ? ICON.pause : ICON.play}</button></div></div></div>
  <h2 class="gap">Qanday bajariladi</h2><ol class="steps">${e.steps.slice(0, 2).map(x => `<li>${x}</li>`).join("")}</ol><p class="care"><b>E’tibor bering.</b> ${e.steps[2]}</p>
  <div class="act"><button class="btn" data-do="share">Sherikka yuborish</button><button class="link" data-do="video">YouTube’da ko‘rish</button></div>
  <h2 class="gap">Ishlaydigan mushaklar</h2><p class="mus"><i class="p"></i>Asosiy: ${words(m.p)}${m.s.length ? `<br><i class="s"></i>Yordamchi: ${words(m.s)}` : ""}</p>${duo("Ishlaydigan mushaklar", lv)}
  ${alt.length ? `<h2 class="gap">Joy band bo‘lsa</h2><div class="grid">${alt.map(tile).join("")}</div>` : ""}`;
}
function render(y = 0) {
  app.innerHTML = V.v === "muscle" ? muscle(V.id) : V.v === "ex" ? exercise(V.id) : home();
  mount(); scrollTo(0, y);
  if (inTg) V.v === "home" ? tg.BackButton.hide() : tg.BackButton.show();
  $("#back").hidden = inTg || V.v === "home";
}

/* ---------- yurish: har ekran tarixga yoziladi, «orqaga» o‘sha joyga qaytaradi ---------- */
const buzz = () => inTg && tg.isVersionAtLeast("6.1") && tg.HapticFeedback.impactOccurred("light");
function go(n) { history.replaceState({ ...V, y: scrollY }, ""); V = n; history.pushState({ ...V, deep: true }, ""); buzz(); render(); }
const back = () => history.state?.deep ? history.back() : (V = { v: "home" }, history.replaceState(V, ""), render());
addEventListener("popstate", e => { const s = e.state || { v: "home" }; V = { v: s.v || "home", id: s.id }; render(s.y || 0); });
history.scrollRestoration = "manual";

let toastT; function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }
const DO = {
  next() { skip[V.id] = (skip[V.id] || 0) + 1; buzz(); render(scrollY); },
  play(b) { const v = VW(V.id); v.play = !v.play; b.innerHTML = v.play ? ICON.pause : ICON.play; b.setAttribute("aria-label", v.play ? "To‘xtatish" : "Davom ettirish"); kick(); },
  slow(b) { const v = VW(V.id); v.slow = !v.slow; b.setAttribute("aria-pressed", v.slow); },
  video() { const u = "https://www.youtube.com/results?search_query=" + encodeURIComponent(X[V.id].en + " proper form"); inTg ? tg.openLink(u) : open(u, "_blank", "noopener"); },
  async share() {
    const e = X[V.id], text = `${e.name} (${e.gear}). ${dose(e)}`, url = `${BOT_LINK}?startapp=${e.id}`;
    if (inTg) return tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    try { await navigator.clipboard.writeText(text + "\n" + url); toast("Havola nusxalandi. Sherigingizga yuboring."); } catch { toast("Nusxalab bo‘lmadi. Ilovani Telegramda oching."); }
  }
};
// Barmoq mushak chetiga tushsa, atrofdagi nuqtalar ham tekshiriladi.
function tapBody(c, e) {
  const r = c.getBoundingClientRect();
  for (const [x, y] of [[0, 0], [0, -8], [0, 8], [-8, 0], [8, 0], [0, -15], [0, 15]]) {
    const k = G3.pick(+c.dataset.az, ((e.clientX + x - r.left) / r.width) * 2 - 1, 1 - ((e.clientY + y - r.top) / r.height) * 2, r.width / r.height);
    if (k) return go({ v: "muscle", id: k });
  }
}
document.addEventListener("click", e => {
  const c = e.target.closest("canvas"); if (c?._drag) { c._drag = false; return; }
  if (c?.dataset.az && G3 && V.v === "home") return tapBody(c, e);
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (b.id === "back") back();
  else if (d.do) DO[d.do](b);
  else if (d.musOpen) go({ v: "muscle", id: d.musOpen });
  else if (d.open) go({ v: "ex", id: d.open });
  else if (d.cam) { const v = VW(V.id), a = v.az ?? G3?.EX[V.id].az ?? 35; v.av = 0; if (calm) { v.az = +d.cam; if (G3) paint($("canvas[data-live]")); } else { v.az = a; v.to = a + ((+d.cam - a) % 360 + 540) % 360 - 180; kick(); } }
  else if ("gear" in d) { gear = d.gear || null; try { gear ? localStorage.setItem("gear", gear) : localStorage.removeItem("gear"); } catch {} skip = {}; render(); }
});

/* ---------- boshlash ---------- */
function theme() {
  const dark = inTg ? tg.colorScheme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (inTg && tg.isVersionAtLeast("6.1")) { const c = dark ? "#161d21" : "#ffffff"; tg.setBackgroundColor(c); if (tg.isVersionAtLeast("6.9")) tg.setHeaderColor(c); }
}
theme(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
if (inTg) { tg.ready(); tg.expand(); if (tg.isVersionAtLeast("7.7")) tg.disableVerticalSwipes(); tg.onEvent("themeChanged", theme); tg.BackButton.onClick(back); }
const start = (inTg && tg.initDataUnsafe.start_param) || new URLSearchParams(location.search).get("e");
if (X[start]) V = { v: "ex", id: start }; else if (M[start]) V = { v: "muscle", id: start };
history.replaceState(V, "");
render();
(async () => {
  try { const m = await import("./body3d.js?v=8"); await m.ready("body.bin?v=8"); G3 = m; g3 = "ok"; } catch (e) { console.warn(e); g3 = "fail"; }
  render(scrollY);
})();
let rz, rw = innerWidth; addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rz); rz = setTimeout(mount, 200); });
