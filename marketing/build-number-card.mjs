// Phone-number card for the marketing video (same style as the intro card). Run: node build-number-card.mjs -> number-card.html
import { writeFileSync, readFileSync } from "node:fs";
const logo = "data:image/png;base64," + readFileSync("../public/icon-512.png").toString("base64");
const WA = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z"/>';
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Online Karyana number card</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100vw;height:100vh;overflow:hidden}
body{font-family:"Baloo 2",system-ui,sans-serif;background:#15803d;color:#fff;display:flex;align-items:center;justify-content:center;position:relative}
body::before{content:"";position:absolute;width:90vmin;height:90vmin;border-radius:50%;background:#16a34a;left:-25vmin;top:-30vmin;opacity:.55}
body::after{content:"";position:absolute;width:80vmin;height:80vmin;border-radius:50%;background:#166534;right:-22vmin;bottom:-30vmin;opacity:.7}
.c{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2.2vmin;padding:0 5vmin}
.top{display:flex;align-items:center;gap:3vmin}
.top img{width:12vmin;height:12vmin;border-radius:3vmin;background:#fff;padding:1vmin}
.top b{font-size:7vmin;font-weight:800;line-height:1}
.wa{width:22vmin;height:22vmin;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 1.2vmin 0 rgba(0,0,0,.25);margin-top:2vmin}
.wa svg{width:15vmin;height:15vmin;fill:#fff}
.lead{font-size:6.5vmin;font-weight:800;line-height:1.1;margin-top:1vmin}
.ur{font-family:"Noto Nastaliq Urdu",serif;font-weight:700;font-size:6.5vmin;line-height:1.8;color:#fde047}
.num{background:#fff;color:#111;border-radius:6vmin;padding:1vmin 6vmin 0;box-shadow:0 1.2vmin 0 rgba(0,0,0,.25);margin-top:1vmin;max-width:94vw}
.num b{display:block;font-size:min(15vmin,12vw);font-weight:800;line-height:1.25;letter-spacing:.4vmin;white-space:nowrap}
.sub{margin-top:1vmin;font-size:4.6vmin;font-weight:600;color:#fde68a}
@media (min-aspect-ratio:1/1){.c{transform:scale(.9)}}
</style></head><body><div class="c">
<div class="top"><img src="${logo}" alt=""><b>Online Karyana</b></div>
<div class="wa"><svg viewBox="0 0 24 24">${WA}</svg></div>
<div class="lead">Contact us on WhatsApp</div>
<div class="ur" lang="ur" dir="rtl">واٹس ایپ پر رابطہ کریں</div>
<div class="num"><b>0326 7274986</b></div>
<div class="sub">www.onlinekaryana.store</div>
</div></body></html>`;
writeFileSync("number-card.html", html);
