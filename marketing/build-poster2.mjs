// Poster B (A3): bold "free delivery" design. Run: QR_PATH=<dir with node_modules/qrcode-generator>/ node build-poster2.mjs
import { createRequire } from "node:module";
import { writeFileSync, readFileSync } from "node:fs";
const qrcode = createRequire(process.env.QR_PATH ?? import.meta.url)("qrcode-generator");
const qr = qrcode(0, "H");
qr.addData("https://www.onlinekaryana.store");
qr.make();
const n = qr.getModuleCount();
let d = "";
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
const qrSvg = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
const logo = "data:image/png;base64," + readFileSync("../public/icon-512.png").toString("base64");
const WA = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.300 1.700 2.100 1.200 1 2.200 1.400 2.500 1.500.3.1.5.1.7-.1l.9-1.100c.2-.3.4-.2.6-.1l1.900.9c.3.1.5.2.5.3.1.2.1.8-.1 1.400z"/>';
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Online Karyana poster B (A3)</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap" rel="stylesheet">
<style>
@page{size:A3 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:297mm;height:420mm}
body{font-family:"Baloo 2",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{position:relative;width:297mm;height:420mm;overflow:hidden;background:#fffbeb;color:#14532d}
.band{position:absolute;left:0;right:0;top:0;height:152mm;background:#15803d;border-radius:0 0 50% 50%/0 0 22mm 22mm}
.logo{position:absolute;left:14mm;top:11mm;display:flex;align-items:center;gap:5mm;color:#fff}
.logo img{width:22mm;height:22mm;border-radius:5mm;background:#fff;padding:1.2mm}
.logo b{font-size:12mm;font-weight:800;line-height:1}
.logo small{display:block;font-size:5.5mm;color:#fde68a;font-weight:600}
.burst{position:absolute;right:8mm;top:6mm;width:62mm;height:62mm;background:#dc2626;color:#fff;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;transform:rotate(10deg);
 clip-path:polygon(50% 0,60% 12%,74% 4%,77% 20%,93% 21%,88% 36%,100% 46%,89% 58%,96% 73%,80% 76%,76% 92%,62% 87%,50% 100%,38% 87%,24% 92%,20% 76%,4% 73%,11% 58%,0 46%,12% 36%,7% 21%,23% 20%,26% 4%,40% 12%)}
.burst b{font-size:14mm;font-weight:800;line-height:.9}
.burst span{font-size:6.5mm;font-weight:800;letter-spacing:.4mm}
.burst small{font-family:"Noto Nastaliq Urdu",serif;font-size:5mm;line-height:1.5;color:#fde047}
.h{position:absolute;left:0;right:0;top:68mm;text-align:center;color:#fff;padding:0 14mm}
.h .ur{font-family:"Noto Nastaliq Urdu",serif;font-weight:700;font-size:22mm;line-height:1.6;color:#fde047}
.h .en{margin-top:7mm;font-size:11.5mm;font-weight:800;line-height:1.1}
.promise{position:absolute;left:18mm;right:18mm;top:158mm;background:#facc15;border-radius:8mm;padding:5mm 8mm;text-align:center;box-shadow:0 2mm 0 #a16207}
.promise b{display:block;font-size:10.5mm;font-weight:800;line-height:1.1}
.promise span{font-family:"Noto Nastaliq Urdu",serif;font-size:7.5mm;line-height:1.8}
.qrrow{position:absolute;left:18mm;right:18mm;top:194mm;display:flex;gap:9mm;align-items:center}
.qr{flex:0 0 100mm;background:#fff;border:2mm solid #15803d;border-radius:9mm;padding:5mm;text-align:center}
.qr svg{display:block;width:100%}
.qr b{display:block;font-size:7mm;margin-top:2mm;line-height:1}
.side{flex:1;display:flex;flex-direction:column;gap:5mm}
.step{display:flex;align-items:center;gap:4mm;font-size:8mm;font-weight:800;line-height:1.05}
.step i{flex:0 0 14mm;height:14mm;border-radius:50%;background:#15803d;color:#fff;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:8mm}
.step small{display:block;font-family:"Noto Nastaliq Urdu",serif;font-size:5.5mm;font-weight:500;color:#166534;line-height:1.7}
.web{background:#fff;border:1mm dashed #15803d;border-radius:5mm;padding:2.5mm 4mm;text-align:center}.web small{display:block;font-size:5.2mm;font-weight:600;line-height:2.1;color:#166534}.web small span{font-family:"Noto Nastaliq Urdu",serif;font-size:4.6mm;line-height:1}.web b{display:block;font-size:10mm;font-weight:800;line-height:1.1;color:#15803d}
.feats{position:absolute;left:14mm;right:14mm;top:318mm;display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
.f{background:#fff;border:.6mm solid #bbf7d0;border-radius:6mm;padding:5mm 3mm;text-align:center;font-size:6.2mm;font-weight:800;line-height:1.1}
.f span{display:block;font-family:"Noto Nastaliq Urdu",serif;font-size:5mm;font-weight:500;color:#166534;line-height:1.8;margin-top:1mm}
.f em{display:block;font-style:normal;font-size:11mm;line-height:1;margin-bottom:1mm}
.wa{position:absolute;left:0;right:0;bottom:0;height:60mm;background:#15803d;color:#fff;border-radius:22mm 22mm 0 0/10mm 10mm 0 0;display:flex;align-items:center;justify-content:center;gap:8mm}
.wa svg{width:24mm;height:24mm;fill:#fff;background:#25d366;border-radius:50%;padding:3.5mm}
.wa small{display:block;font-size:6.5mm;font-weight:600;color:#fde68a}
.wa b{display:block;font-size:19mm;font-weight:800;line-height:1.05;letter-spacing:.6mm}
.wa span{font-size:6mm;font-weight:600;color:#dcfce7}
</style></head><body><div class="p">
<div class="band"></div>
<div class="logo"><img src="${logo}" alt=""><div><b>Online Karyana</b><small>Musa Khel · موسیٰ خیل</small></div></div>
<div class="burst"><span>100%</span><b>FREE</b><span>DELIVERY</span><small lang="ur" dir="rtl">ڈیلیوری فری</small></div>
<div class="h"><div class="ur" lang="ur" dir="rtl">گھر بیٹھے کریانہ منگوائیں</div><div class="en">Musa Khel &amp; surrounding wandas</div></div>
<div class="promise"><b>Same prices as the karyana shop. No extra charge.</b><span lang="ur" dir="rtl">دکان والے ہی ریٹ، ڈیلیوری بالکل فری</span></div>
<div class="qrrow">
  <div class="qr">${qrSvg}<b>SCAN ME · اسکین کریں</b></div>
  <div class="side">
    <div class="step"><i>1</i><div>Scan the QR code<small lang="ur" dir="rtl">کیمرے سے QR اسکین کریں</small></div></div>
    <div class="step"><i>2</i><div>Choose your items<small lang="ur" dir="rtl">اپنا سامان چنیں</small></div></div>
    <div class="step"><i>3</i><div>We deliver to your door<small lang="ur" dir="rtl">ہم گھر پہنچائیں گے</small></div></div>
    <div class="web"><small>Or type in Google / Chrome · <span lang="ur" dir="rtl">یا گوگل میں لکھیں</span></small><b>onlinekaryana.store</b></div>
  </div>
</div>
<div class="feats">
  <div class="f"><em>🎤</em>Order by voice<span lang="ur" dir="rtl">بول کر آرڈر کریں</span></div>
  <div class="f"><em>📷</em>Send a photo of your list<span lang="ur" dir="rtl">لسٹ کی تصویر بھیجیں</span></div>
  <div class="f"><em>💵</em>Cash, JazzCash, Easypaisa<span lang="ur" dir="rtl">کیش، جیز کیش، ایزی پیسہ</span></div>
</div>
<div class="wa">
  <svg viewBox="0 0 24 24">${WA}</svg>
  <div><small>Questions? WhatsApp us · واٹس ایپ کریں</small><b>0326 7274986</b><span>onlinekaryana.store</span></div>
</div>
</div></body></html>`;
writeFileSync("poster2.html", html);
