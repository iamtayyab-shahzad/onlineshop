// Intro card for the marketing video: store name + web address, sized with vmin so one design fits 16:9 and 9:16.
// Run: node build-intro-card.mjs  -> intro-card.html
import { writeFileSync, readFileSync } from "node:fs";
const logo = "data:image/png;base64," + readFileSync("../public/icon-512.png").toString("base64");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Online Karyana intro card</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100vw;height:100vh;overflow:hidden}
body{font-family:"Baloo 2",system-ui,sans-serif;background:#15803d;color:#fff;display:flex;align-items:center;justify-content:center;position:relative}
body::before{content:"";position:absolute;width:90vmin;height:90vmin;border-radius:50%;background:#16a34a;left:-25vmin;top:-30vmin;opacity:.55}
body::after{content:"";position:absolute;width:80vmin;height:80vmin;border-radius:50%;background:#166534;right:-22vmin;bottom:-30vmin;opacity:.7}
.c{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2.2vmin;padding:0 5vmin}
.logo{width:24vmin;height:24vmin;border-radius:6vmin;background:#fff;padding:2vmin;box-shadow:0 1.2vmin 0 rgba(0,0,0,.2)}
.name{font-size:13vmin;font-weight:800;line-height:1;margin-top:1vmin}
.ur{font-family:"Noto Nastaliq Urdu",serif;font-weight:700;font-size:9vmin;line-height:1.7;color:#fde047}
.bar{margin-top:1.5vmin;background:#fff;color:#111;border-radius:99vmin;display:flex;align-items:center;gap:2.4vmin;padding:2.2vmin 4vmin 2.2vmin 3vmin;box-shadow:0 1.2vmin 0 rgba(0,0,0,.25);max-width:94vw}
.bar svg{width:min(6.5vmin,5vw);height:min(6.5vmin,5vw);flex:none}
.bar b{font-size:min(7.2vmin,5.6vw);font-weight:800;line-height:1.1;letter-spacing:-.1vmin;white-space:nowrap}
.bar b i{font-style:normal;color:#15803d}
.sub{margin-top:1vmin;font-size:5vmin;font-weight:600;color:#fde68a;line-height:1.2}
.sub2{font-family:"Noto Nastaliq Urdu",serif;font-size:4.6vmin;line-height:1.8;color:#dcfce7}
@media (min-aspect-ratio:1/1){.c{transform:scale(.86)}}
</style></head><body><div class="c">
<img class="logo" src="${logo}" alt="">
<div class="name">Online Karyana</div>
<div class="ur" lang="ur" dir="rtl">آن لائن کریانہ</div>
<div class="bar"><svg viewBox="0 0 24 24" fill="none" stroke="#15803d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg><b>www.<i>onlinekaryana</i>.store</b></div>
<div class="sub">Musa Khel &amp; surrounding wandas</div>
<div class="sub2" lang="ur" dir="rtl">گھر بیٹھے کریانہ منگوائیں</div>
</div></body></html>`;
writeFileSync("intro-card.html", html);
