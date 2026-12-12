// Ilova 3D modelsiz ham mushaklar ro‘yxatini bilishi uchun map.js ni yaratadi.
import {writeFileSync} from "fs";import {build} from "esbuild";
const r=await build({stdin:{contents:'export {EX} from "./exercises.js";export {EX2} from "./exercises2.js"',resolveDir:"."},bundle:true,format:"esm",write:false});
const {EX,EX2}=await import("data:text/javascript;base64,"+Buffer.from(r.outputFiles[0].text).toString("base64"));
const o={};for(const[k,e]of Object.entries({...EX,...EX2}))o[k]={p:e.p,s:e.s,...(e.hold?{hold:1}:{})};writeFileSync("map.js","// src/map.mjs yaratadi: har mashqda asosiy (p) va yordamchi (s) mushaklar.\nconst MAP = "+JSON.stringify(o)+";\n");
