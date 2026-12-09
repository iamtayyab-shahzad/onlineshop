// Poster B, black & white version (A3), for B&W printers and photocopies.
// Pure black on white: no grey tints, no colour emoji, thick lines so it survives cheap copying.
// Reuses the QR code from poster2.html (run build-poster2.mjs first). Run: node build-poster2-bw.mjs
import { writeFileSync, readFileSync } from "node:fs";

const qrSvg = readFileSync("poster2.html", "utf8").match(/<svg viewBox="-2 -2[\s\S]*?<\/svg>/)[0].replace('fill="#111"', 'fill="#000"');
const WA = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z"/>';
const icon = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const MIC = icon('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/>');
const CAM = icon('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>');
const CASH = icon('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>');
const BASKET = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h14l-1.5 9a2 2 0 0 1-2 1.6h-7a2 2 0 0 1-2-1.6z"/><path d="M8 10l4-6 4 6M3 10h18M10 14v3M14 14v3"/></svg>';

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Online Karyana poster B, black and white (A3)</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Nastaliq+Urdu:wght@500;700&display=swap" rel="stylesheet">
<style>
@page{size:A3 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:297mm;height:420mm}
body{font-family:"Baloo 2",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{position:relative;width:297mm;height:420mm;overflow:hidden;background:#fff;color:#000}
.frame{position:absolute;inset:7mm;border:2.2mm solid #000;border-radius:10mm}
.logo{position:absolute;left:18mm;top:17mm;display:flex;align-items:center;gap:4mm}
.logo .ic{width:20mm;height:20mm;border-radius:5mm;background:#000;padding:3mm}
.logo b{font-size:11.5mm;font-weight:800;line-height:1}
.logo small{display:block;font-size:5.5mm;font-weight:600}
.burst{position:absolute;right:13mm;top:12mm;width:60mm;height:60mm;background:#000;color:#fff;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center;transform:rotate(10deg);
 clip-path:polygon(50% 0,60% 12%,74% 4%,77% 20%,93% 21%,88% 36%,100% 46%,89% 58%,96% 73%,80% 76%,76% 92%,62% 87%,50% 100%,38% 87%,24% 92%,20% 76%,4% 73%,11% 58%,0 46%,12% 36%,7% 21%,23% 20%,26% 4%,40% 12%)}
.burst b{font-size:14mm;font-weight:800;line-height:.9}
.burst span{font-size:6.5mm;font-weight:800;letter-spacing:.4mm}
.burst small{font-family:"Noto Nastaliq Urdu",serif;font-size:5mm;line-height:1.5}
.h{position:absolute;left:0;right:0;top:80mm;text-align:center;padding:0 16mm}
.h .ur{font-family:"Noto Nastaliq Urdu",serif;font-weight:700;font-size:23mm;line-height:1.6}
.h .en{display:inline-block;margin-top:5mm;font-size:11mm;font-weight:800;line-height:1.1;border-bottom:1.6mm solid #000;padding-bottom:1mm}
.promise{position:absolute;left:18mm;right:18mm;top:160mm;background:#000;color:#fff;border-radius:8mm;padding:5mm 8mm;text-align:center}
.promise b{display:block;font-size:10.5mm;font-weight:800;line-height:1.1}
.promise span{font-family:"Noto Nastaliq Urdu",serif;font-size:7.5mm;line-height:1.8}
.qrrow{position:absolute;left:18mm;right:18mm;top:201mm;display:flex;gap:9mm;align-items:center}
.qr{flex:0 0 100mm;background:#fff;border:2.2mm solid #000;border-radius:9mm;padding:5mm;text-align:center}
.qr svg{display:block;width:100%}
.qr b{display:block;font-size:7mm;margin-top:2mm;line-height:1}
.side{flex:1;display:flex;flex-direction:column;gap:6mm}
.step{display:flex;align-items:center;gap:4mm;font-size:8.5mm;font-weight:800;line-height:1.05}
.step i{flex:0 0 14mm;height:14mm;border-radius:50%;background:#000;color:#fff;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:8mm}
.step small{display:block;font-family:"Noto Nastaliq Urdu",serif;font-size:5.8mm;font-weight:500;line-height:1.7}
.web{border:1.2mm dashed #000;border-radius:5mm;padding:2.5mm 4mm;text-align:center}.web small{display:block;font-size:5.2mm;font-weight:600;line-height:2.1}.web small span{font-family:"Noto Nastaliq Urdu",serif;font-size:4.6mm;line-height:1}.web b{display:block;font-size:10mm;font-weight:800;line-height:1.1}
.feats{position:absolute;left:18mm;right:18mm;top:311mm;display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}
.f{border:1mm solid #000;border-radius:6mm;padding:4mm 3mm;text-align:center;font-size:6.2mm;font-weight:800;line-height:1.1}
.f svg{display:block;width:12mm;height:12mm;margin:0 auto 1.5mm}
.f span{display:block;font-family:"Noto Nastaliq Urdu",serif;font-size:5mm;font-weight:500;line-height:1.8;margin-top:1mm}
.wa{position:absolute;left:7mm;right:7mm;bottom:7mm;height:54mm;background:#000;color:#fff;border-radius:0 0 10mm 10mm;display:flex;align-items:center;justify-content:center;gap:8mm}
.wa svg{width:24mm;height:24mm;fill:#000;background:#fff;border-radius:50%;padding:3.5mm}
.wa small{display:block;font-size:6.5mm;font-weight:600}
.wa b{display:block;font-size:19mm;font-weight:800;line-height:1.05;letter-spacing:.6mm}
.wa span{font-size:6mm;font-weight:600}
</style></head><body><div class="p">
<div class="frame"></div>
<div class="logo"><div class="ic">${BASKET}</div><div><b>Online Karyana</b><small>Musa Khel · موسیٰ خیل</small></div></div>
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
  <div class="f">${MIC}Order by voice<span lang="ur" dir="rtl">بول کر آرڈر کریں</span></div>
  <div class="f">${CAM}Send a photo of your list<span lang="ur" dir="rtl">لسٹ کی تصویر بھیجیں</span></div>
  <div class="f">${CASH}Cash, JazzCash, Easypaisa<span lang="ur" dir="rtl">کیش، جیز کیش، ایزی پیسہ</span></div>
</div>
<div class="wa">
  <svg viewBox="0 0 24 24">${WA}</svg>
  <div><small>Questions? WhatsApp us · واٹس ایپ کریں</small><b>0326 7274986</b><span>onlinekaryana.store</span></div>
</div>
</div></body></html>`;
writeFileSync("poster2-bw.html", html);
