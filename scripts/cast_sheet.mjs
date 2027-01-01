// Model sheets for the shared cast, drawn without a browser (a small canvas-to-SVG shim), in a few seconds:
//   node scripts/cast_sheet.mjs cast  out/cast/cast.png      every figure in the bible, with its silhouette
//   node scripts/cast_sheet.mjs cast  out/cast/x.png ra,cow  only these figures ("cow" = Nut as the sky cow)
//   node scripts/cast_sheet.mjs poses out/cast/poses.png     every pose in actions.ts, plus the run and the walk
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const [, , kind = "cast", target = `out/cast/${kind}.png`, only] = process.argv;
const bundle = path.resolve(".remotion-tmp", `cast_sheet_${process.pid}.mjs`);
fs.mkdirSync(path.dirname(bundle), { recursive: true });
await build({ stdin: { contents: 'export * from "./src/cast/rig"; export * from "./src/cast/bible"; export * from "./src/cast/actions";', resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: bundle, logLevel: "error" });
const K = await import(pathToFileURL(bundle).href);
fs.unlinkSync(bundle);

let out=[],defs=[],id=0;const r=(x)=>Math.round(x*100)/100;
class Ctx{constructor(){this.m=[1,0,0,1,0,0];this.st=[];this.globalAlpha=1;this.lineWidth=1;this.fillStyle='#000';this.strokeStyle='#000';this.lineCap='butt';this.lineJoin='miter';this.font='';this.textAlign='left';this.clipId=[];this.d='';}
 save(){this.st.push([...this.m],this.globalAlpha,[...this.clipId]);}restore(){this.clipId=this.st.pop();this.globalAlpha=this.st.pop();this.m=this.st.pop();}
 mul(n){const m=this.m;this.m=[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];}
 translate(x,y){this.mul([1,0,0,1,x,y]);}scale(x,y){this.mul([x,0,0,y,0,0]);}rotate(a){this.mul([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);}
 beginPath(){this.d='';}pt(x,y){this.p=[x,y];return r(x)+' '+r(y);}moveTo(x,y){this.d+='M'+this.pt(x,y);}lineTo(x,y){this.d+=(this.d?'L':'M')+this.pt(x,y);}
 quadraticCurveTo(a,b,x,y){this.d+='Q'+r(a)+' '+r(b)+' '+this.pt(x,y);}closePath(){this.d+='Z';}
 ellipse(x,y,a,b,ro,a0,a1,ccw){let da=a1-a0;const n=Math.max(8,Math.ceil(Math.abs(da)/0.2));for(let i=0;i<=n;i++){const t=a0+da*i/n,u=a*Math.cos(t),v=b*Math.sin(t);this.lineTo(x+u*Math.cos(ro)-v*Math.sin(ro),y+u*Math.sin(ro)+v*Math.cos(ro));}}
 arc(x,y,R,a,b,ccw){this.ellipse(x,y,R,R,0,a,b,ccw);}
 col(s){if(typeof s==='string')return s;const k='g'+(++id);defs.push(s.k==='l'?`<linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="${s.a[0]}" y1="${s.a[1]}" x2="${s.a[2]}" y2="${s.a[3]}">${s.s.join('')}</linearGradient>`:`<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${s.a[3]}" cy="${s.a[4]}" r="${s.a[5]}">${s.s.join('')}</radialGradient>`);return`url(#${k})`;}
 grad(k,a){const g={k,a,s:[],addColorStop(o,c){const m=/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(c);g.s.push(m?`<stop offset="${o}" stop-color="rgb(${m[1]},${m[2]},${m[3]})" stop-opacity="${m[4]}"/>`:`<stop offset="${o}" stop-color="${c}"/>`);}};return g;}
 createLinearGradient(...a){return this.grad('l',a);}createRadialGradient(...a){return this.grad('r',a);}
 emit(x){let s=x;for(const k of this.clipId)s=`<g clip-path="url(#${k})">${s}</g>`;out.push(s);}
 at(){return`transform="matrix(${this.m.map(v=>v.toFixed(4)).join(' ')})" opacity="${this.globalAlpha}"`;}
 fill(){this.emit(`<path d="${this.d}" fill="${this.col(this.fillStyle)}" ${this.at()}/>`);}
 stroke(){this.emit(`<path d="${this.d}" fill="none" stroke="${this.col(this.strokeStyle)}" stroke-width="${this.lineWidth}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}" ${this.at()}/>`);}
 fillRect(x,y,w,h){this.emit(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${this.col(this.fillStyle)}" ${this.at()}/>`);}
 clip(){const k='c'+(++id);defs.push(`<clipPath id="${k}"><path d="${this.d}" transform="matrix(${this.m.join(' ')})"/></clipPath>`);this.clipId=[k,...this.clipId];}
 fillText(t,x,y){const m=/(bold )?(\d+)px (.*)/.exec(this.font);this.emit(`<text x="${x}" y="${y}" font-family="${m[3]}" font-size="${m[2]}" font-weight="${m[1]?'bold':'normal'}" text-anchor="${this.textAlign==='center'?'middle':'start'}" fill="${this.fillStyle}" ${this.at()}>${t.replace(/&/g,'&amp;')}</text>`);}}

const ctx = new Ctx();
let light = 1, W = 0, H = 0;
const who = (name, x, y, s, p, flip = false) => {
  const e = K.BIBLE[name];
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (flip ? -1 : 1), s);
  K.useContext2D(ctx, flip ? -light : light); K.drawWho(e.look, K.PROPS, p); ctx.restore();
};
const label = (t, x, y, size = 24, weight = "bold ") => { ctx.fillStyle = "#241726"; ctx.font = `${weight}${size}px Arial`; ctx.textAlign = "center"; ctx.fillText(t, x, y); };
const back = (w, h) => { W = w; H = h; ctx.fillStyle = "#e9e2d3"; ctx.fillRect(0, 0, w, h); };
if (kind === "wolves") { // true sizes side by side: node scripts/cast_sheet.mjs wolves out.png
  back(2400, 1180); ctx.fillStyle = "#cfc4ae"; ctx.fillRect(40, 1040, 2320, 5);
  const wolf = (k, x, s) => { ctx.save(); ctx.translate(x, 1040); ctx.scale(s, s); K.drawWolf(ctx, light, { ...K.WOLF, ...k }); ctx.restore(); };
  wolf({ age: 0, mood: "happy", tail: 0.8 }, 170, 0.8); who("tyr", 480, 1040, 1.04, K.pose({ crouch: 8, hands: [[-60, -12], [66, -30]] })); wolf({ age: 1, mood: "wary", tail: 0.2 }, 870, 1.35); wolf({ age: 2, mood: "angry" }, 1640, 2.4);
  [["puppy", 180], ["Tyr", 480], ["growing", 870], ["giant", 1640]].forEach(([t, x]) => label(t, x, 1100, 30));
} else if (kind === "pledge") { // the hand between the teeth: node scripts/cast_sheet.mjs pledge out.png
  back(1500, 1000); ctx.fillStyle = "#cfc4ae"; ctx.fillRect(40, 900, 1420, 5);
  const k = { ...K.WOLF, age: 2, mood: "wary", crouch: 0.75, jaw: 0.62, head: 0.1, tail: -0.2, fetter: "ribbon" }, s = 2.1, wx = 1010, m = K.wolfMouth(k, 0.72), mx = wx - m[0] * s, my = 900 + m[1] * s, tx = mx - 122;
  const wolf = (part) => { ctx.save(); ctx.translate(wx, 900); ctx.scale(-s, s); K.drawWolf(ctx, -light, { ...k, part }); ctx.restore(); };
  wolf("back"); who("tyr", tx, 900, 1.04, K.pose({ crouch: 6, lean: 0.02, head: -0.05, mood: "calm", look: 1, hands: [[-56, -14], [(mx - tx) / 1.04, (my - 900) / 1.04 + 130]], elbow: [1, 1] })); wolf("front");
} else if (kind === "cast") {
  const names = only ? only.split(",") : Object.keys(K.BIBLE), step = 380;
  back(names.length * step + 40 + (names.includes("cow") ? 300 : names.includes("boar") ? 60 : 0), 1280);
  names.forEach((n, i) => {
    if (n === "cow") {
      const x = 360 + i * step; for (const [y, s] of [[700, 0.95], [1220, 0.6]]) { const k = out.length; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); K.drawCow(ctx, light, { step: 0.06, head: 0, blink: 0, tail: 0.6 }); ctx.restore(); if (y > 1000) for (let q = k; q < out.length; q++) out[q] = /<rect|<g/.test(out[q]) ? "" : out[q].replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#241726"'); }
      label("Nut as the sky cow", x, 760); return;
    }
    if (n === "boar" || n === "fly") {
      const x = 210 + i * step, draw = n === "boar" ? () => K.drawBoar(ctx, light, { step: 0.06, shine: 0.5, blink: 0 }) : () => K.drawFly(ctx, light, { flap: 0.1, mood: "sly" });
      for (const [y, s] of n === "boar" ? [[700, 0.95], [1220, 0.6]] : [[560, 1.5], [1120, 0.9]]) { const k = out.length; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); draw(); ctx.restore(); if (y > 1000) for (let q = k; q < out.length; q++) out[q] = /<rect|<g/.test(out[q]) ? "" : out[q].replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#241726"'); }
      label(n === "boar" ? "The golden boar" : "Loki as a fly", x, 760); return;
    }
    if (n.startsWith("prop:")) { // props:  cast out.png prop:ox,prop:salmon
      const x = 210 + i * step; ctx.save(); ctx.translate(x - 20, 620); ctx.scale(1.15, 1.15); K.useContext2D(ctx, light); K.PROPS[n.slice(5)].draw(); ctx.restore(); label(n.slice(5), x, 760); return;
    }
    if (K.WOLVES[n] || K.CRITTERS[n]) { // Fenrir and the animals of the ribbon
      const w = K.WOLVES[n], e = w ?? K.CRITTERS[n], x = 170 + i * step, z = w ? e.s * 0.8 : e.s;
      for (const [y, s] of [[700, z], [1220, z * 0.6]]) { const k = out.length; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); (w ? K.drawWolf : K.drawCritter)(ctx, light, e.k); ctx.restore(); if (y > 1000) for (let q = k; q < out.length; q++) out[q] = /<rect|<g/.test(out[q]) ? "" : out[q].replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#241726"'); }
      label(e.name, x + 20, 760); return;
    }
    if (K.BEASTS[n]) {
      const x = 180 + i * step;
      for (const [y, s] of [[700, 0.95], [1220, 0.6]]) { const k = out.length; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); K.drawBeast(ctx, light, { step: 0.06, blink: 0, kind: n }); ctx.restore(); if (y > 1000) for (let q = k; q < out.length; q++) out[q] = /<rect|<g/.test(out[q]) ? "" : out[q].replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#241726"'); }
      label(K.BEASTS[n], x + 20, 760); return;
    }
    const e = K.BIBLE[n], x = 210 + i * step, s = 1.25 * Math.min(e.size, 1.35);
    const p = K.pose({ crouch: 8, hands: [[-60, -12], [70, -56]], hold: e.carries.map((c, k) => (c ? { prop: c, angle: c === "mjolnir" ? 0.4 : c === "bolt" ? 0.5 : c === "axe" ? 0.75 : 0 } : null)), mood: { thor: "grin", hrungnir: "angry", loki: "smug", sekhmet: "angry", hathor: "grin", farmer: "angry", brewer: "worried", sif: "grin", sifShorn: "shock", sifGold: "grin", brokk: "angry", sindri: "calm", freyr: "grin", lokiClean: "smug", lokiSewn: "shock", freyja: "grin", freyjaBurst: "roar", heimdall: "calm", thrym: "grin", giantRed: "grin", giantBald: "shock", thorBride: "angry", thorBrideUp: "roar", lokiMaid: "smug", lokiFeather: "smug", tyr: "calm", tyrOne: "calm", bearded: "grin", metis: "calm", hephaestus: "worried", athena: "roar", cronus: "angry", zeusCracked: "pain", zeusBandaged: "grin" }[n] ?? "calm" });
    who(n, x, 700, s, p); label(e.name, x, 760);
    const k = out.length; who(n, x, 1220, s * 0.6, p);
    for (let q = k; q < out.length; q++) out[q] = out[q].includes("<rect") ? "" : out[q].replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#241726"');
  });
} else {
  const cast = (k) => (/giant|knock|overhead|heaved|uhOh/.test(k) ? "hrungnir" : /heave|sitDown|shrug/.test(k) ? (k === "heaveUp" || k === "shrug" ? "loki" : "odin") : /cheer|liftOne/.test(k) ? "magni" : "thor");
  const items = Object.entries(K.POSE).map(([k, p]) => [k, cast(k), p]);
  for (let i = 0; i < 6; i++) items.push([`run ${i}/6`, "thor", K.run(i / 6, { hold: [null, { prop: "mjolnir", angle: 0.8 }] })]);
  for (let i = 0; i < 6; i++) items.push([`walk ${i}/6`, "magni", K.walk(i / 6)]);
  const cols = 9, cw = 330, ch = 420, rows = Math.ceil(items.length / cols);
  back(cols * cw, rows * ch);
  items.forEach(([k, n, p], i) => {
    const x = (i % cols + 0.5) * cw, y = Math.floor(i / cols) * ch + 350, s = 0.78 * (n === "hrungnir" ? 1.05 : 1);
    ctx.fillStyle = "#cfc4ae"; ctx.fillRect(x - cw / 2 + 8, y, cw - 16, 4); who(n, x, y, s, p); label(k, x, y + 40, 20);
  });
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${defs.join("")}</defs>${out.join("")}</svg>`;
fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
await sharp(Buffer.from(svg), { unlimited: true }).png().toFile(target);
console.log(`wrote ${target} (${W}x${H})`);
