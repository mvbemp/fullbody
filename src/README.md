# 3D model manbasi

- `convert.mjs`: MakeHuman modelini (CC0 1.0) `body.bin` va `rig.js` ga aylantiradi. Gavda shakli CGTrader modelidan olingan; uning ma'lumoti (`cgd.json`) va fayl kaliti (`kalit.mjs`) litsenziya sababli bu yerga qo'yilmagan. Kirish fayllari: makehumancommunity/makehuman, `makehuman/data` ichidagi `base.obj`, `default.mhskel`, `default_weights.mhw` va `.target` fayllar (nomlari skript boshida).
- `anatomiya/`: Z-Anatomy mushaklarini MakeHuman tanasiga moslab, `tex/` rasmlarini yaratadigan skriptlar (tartibi: extract, reg, label, bake, parts). Yo'llar skriptlar ichida yozilgan. Litsenziyalar: `MANBALAR.md`.
- `exercises.js`, `exercises2.js`: har bir mashqning boshlanish (A) va oxirgi (B) holati, jihozi va ishlaydigan mushaklari.
- `engine.js`: skeletni harakatlantirish, jihozlar va chizish. three.js (MIT) ishlatiladi.
- `map.mjs`: mashqlardan `map.js` ni (qaysi mashq qaysi mushakka) yaratadi.

Yig'ish: `npm i three esbuild`, `npx esbuild engine.js --bundle --minify --format=esm --outfile=../body3d.js`, keyin `node map.mjs` va hosil bo'lgan `map.js` ni yuqori papkaga ko'chiring.

Yangi mashq: `exercises2.js` ga harakatini, `data.js` dagi `LIB` ga matnini bir xil kod bilan qo'shing.
