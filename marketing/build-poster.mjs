// Builds poster.html (A3, print-ready) with a real QR code. Run: node build-poster.mjs
import { createRequire } from "node:module";
import { writeFileSync, readFileSync } from "node:fs";
const require = createRequire(process.env.QR_PATH ?? import.meta.url);
const qrcode = require("qrcode-generator");

const URL_ = "https://www.onlinekaryana.store";
const qr = qrcode(0, "H"); // highest error correction: still scans if a corner gets scuffed
qr.addData(URL_);
qr.make();
const n = qr.getModuleCount();
let d = "";
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
const qrSvg = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#14532d"/></svg>`;
const logo = "data:image/png;base64," + readFileSync("../public/icon-512.png").toString("base64");

const icon = {
  mic: '<path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z"/>',
  cam: '<path d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/>',
  cash: '<path d="M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm9 2.5A3.5 3.5 0 1 0 12 15.5 3.5 3.5 0 0 0 12 8.5z"/>',
  bike: '<path d="M5 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm14 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM15 5h-3l-2 5 4 3v5h2v-6l-3-2 1-3h2l2 4h2.2l-2.7-6H15z"/>',
};
const feat = (k, en, ur) => `<div class="feat"><svg viewBox="0 0 24 24">${icon[k]}</svg><b>${en}</b><span lang="ur" dir="rtl">${ur}</span></div>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Online Karyana poster (A3)</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap" rel="stylesheet">
<style>
@page{size:A3 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:297mm;height:420mm;background:#fff}
body{font-family:"Baloo 2",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{position:relative;width:297mm;height:420mm;overflow:hidden;color:#fff;
 background:radial-gradient(120mm 120mm at 92% 4%,#facc15 0,#facc1500 70%),radial-gradient(150mm 150mm at 0% 100%,#16a34a 0,#16a34a00 70%),linear-gradient(170deg,#166534,#14532d 60%,#0f3d22)}
.dot{position:absolute;border-radius:50%;background:#ffffff12}
.top{display:flex;align-items:center;gap:6mm;padding:14mm 16mm 0}
.top img{width:26mm;height:26mm;border-radius:6mm;background:#fff;padding:1.5mm}
.top h2{font-size:15mm;line-height:1;font-weight:800;letter-spacing:.3mm}
.top small{display:block;font-size:6mm;font-weight:600;color:#fde68a}
.head{padding:6mm 16mm 0;text-align:center}
.head .ur{font-family:"Noto Nastaliq Urdu",serif;font-weight:700;font-size:21mm;line-height:1.6;color:#fde047;text-shadow:0 1mm 0 #00000030}
.head .en{font-size:13mm;font-weight:800;line-height:1.1;margin-top:2mm}
.pill{display:inline-block;margin-top:7mm;background:#facc15;color:#14532d;font-weight:800;font-size:8.5mm;padding:2.5mm 9mm;border-radius:20mm;box-shadow:0 1.5mm 0 #a16207}
.mid{display:flex;justify-content:center;margin-top:11mm}
.qr{position:relative;background:#fff;border-radius:12mm;padding:6mm;width:118mm;text-align:center;color:#14532d;box-shadow:0 3mm 0 #00000035}
.qr svg{display:block;width:100%}
.qr .scan{font-size:8.5mm;font-weight:800;line-height:1.1;margin-top:3mm}
.qr .scan span{display:block;font-family:"Noto Nastaliq Urdu",serif;font-size:8mm;line-height:1.7}
.qr .url{font-size:8mm;font-weight:800;color:#166534}
.tag{position:absolute;top:-8mm;left:50%;transform:translateX(-50%);background:#dc2626;color:#fff;font-weight:800;font-size:7.5mm;padding:1.5mm 8mm;border-radius:20mm;white-space:nowrap}
.feats{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm;padding:9mm 14mm 0}
.feat{background:#ffffff1c;border:.5mm solid #ffffff40;border-radius:7mm;padding:6mm 3mm;text-align:center;display:flex;flex-direction:column;align-items:center;gap:1.5mm}
.feat svg{width:15mm;height:15mm;fill:#fde047}
.feat b{font-size:6.2mm;line-height:1.1;font-weight:800}
.feat span{font-family:"Noto Nastaliq Urdu",serif;font-size:5.2mm;line-height:1.8;color:#fef3c7}
.steps{display:flex;justify-content:center;align-items:center;gap:5mm;margin-top:7mm;font-weight:800;font-size:7mm}
.steps i{font-style:normal;display:inline-flex;width:11mm;height:11mm;border-radius:50%;background:#facc15;color:#14532d;align-items:center;justify-content:center;margin-right:2.5mm}
.steps s{text-decoration:none;color:#fde047;font-size:9mm}
.foot{position:absolute;left:0;right:0;bottom:0;background:#facc15;color:#14532d;text-align:center;padding:6mm 10mm 7mm}
.foot b{display:block;font-size:10mm;font-weight:800;line-height:1.1}
.foot span{font-size:6.5mm;font-weight:600}
</style></head><body><div class="p">
<div class="dot" style="width:90mm;height:90mm;left:-30mm;top:110mm"></div>
<div class="dot" style="width:60mm;height:60mm;right:-20mm;top:200mm"></div>

<div class="top"><img src="${logo}" alt=""><div><h2>Online Karyana</h2><small>Musa Khel · موسیٰ خیل</small></div></div>

<div class="head">
  <div class="ur" lang="ur" dir="rtl">گھر بیٹھے کریانہ منگوائیں</div>
  <div class="en">Order your groceries from home</div>
  <div class="pill">Home delivery · Musa Khel &amp; surrounding wandas</div>
</div>

<div class="mid"><div class="qr">
  <div class="tag">SCAN &amp; ORDER</div>
  ${qrSvg}
  <div class="scan">Scan with phone camera<span lang="ur" dir="rtl">کیمرے سے اسکین کریں</span></div>
  <div class="url">onlinekaryana.store</div>
</div></div>

<div class="feats">
  ${feat("mic", "Order by voice", "بول کر آرڈر کریں")}
  ${feat("cam", "Send a photo of your list", "لسٹ کی تصویر بھیجیں")}
  ${feat("cash", "Cash, JazzCash or Easypaisa", "کیش، جیز کیش یا ایزی پیسہ")}
  ${feat("bike", "Delivered to your door", "گھر تک ڈیلیوری")}
</div>

<div class="steps"><div><i>1</i>Scan</div><s>›</s><div><i>2</i>Choose items</div><s>›</s><div><i>3</i>We deliver</div></div>

<div class="foot"><b>No download needed &middot; Works on any phone</b><span>Tip: in your phone browser tap “Add to Home screen” to keep it like an app</span></div>
</div></body></html>`;
writeFileSync("poster.html", html);
console.log("poster.html written, QR modules:", n);
