# 3D model manbasi

- `convert.mjs`: MakeHuman modelini (CC0 1.0) `body.bin` va `rig.js` ga aylantiradi. Kirish fayllari: makehumancommunity/makehuman, `makehuman/data` ichidagi `base.obj`, `default.mhskel`, `default_weights.mhw` va uchta `.target` fayl (nomlari skript boshida).
- `exercises.js`: har bir mashqning boshlanish (A) va oxirgi (B) holati, jihozi va ishlaydigan mushaklari.
- `engine.js`: skeletni harakatlantirish, jihozlar va chizish. three.js (MIT) ishlatiladi.

Yig'ish: `npm i three esbuild`, keyin `npx esbuild engine.js --bundle --minify --format=esm --outfile=../body3d.js`
