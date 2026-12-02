// Renders Brraio "Strip of the Day" teaser PNGs (1080x1080) for Dec 2026.
// Same look as the Nov 2026 teasers: Inter, teal #0B6E6A, navy #12212B, pink strip band.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

// ---- waveform model (same idea as the app's beat()/build(): sum of gaussians) ----
const g = (t, c, a, w) => a * Math.exp(-0.5 * ((t - c) / w) ** 2);
function beat(r, o) {
  o = o || {}; const e = []; const ra = o.rAmp || 1;
  if (!o.noP) e.push([r - (o.pr || .16) + .04, o.pAmp || .18, .028]);
  if (o.wide) { e.push([r, ra * .85, .04], [r + .07, (o.sAmp == null ? -.25 : o.sAmp), .03]); }
  else { e.push([r - .025, -.14, .01], [r, ra, .011], [r + .028, -.26, .012]); }
  const td = o.tDelay || .22;
  e.push([r + td, (o.tAmp == null ? (o.wide ? -.3 : .3) : o.tAmp), o.tW || .05]);
  return e;
}
const rep = (n, rr, f, start) => { let e = []; for (let i = 0; i < n; i++) e = e.concat(beat((start || .45) + i * rr, f ? f(i) : {})); return e; };

const STRIPS = {
  // #7 Mon 7 Dec: AF with rapid ventricular response (~120)
  'teaser-07': { dur: 5, ev: (() => { let e = [], t = .12; const rr = [.42, .55, .36, .70, .48, .40, .62, .33, .57, .45, .51]; rr.forEach(x => { t += x; e = e.concat(beat(t, { noP: true, tAmp: .2 })); }); return e; })(),
    fn: t => .04 * Math.sin(t * 61) + .035 * Math.sin(t * 89 + 1) + .03 * Math.sin(t * 131 + 2) + .025 * Math.sin(t * 173 + .5) + .02 * Math.sin(t * 23) },
  // #8 Wed 9 Dec: sinus rhythm with first-degree AV block (PR 0.32 s, ~67 bpm)
  'teaser-08': { dur: 5, ev: rep(6, .9, () => ({ pr: .32, pAmp: .2 }), .5) },
  // #9 Fri 11 Dec: SVT (AVNRT) ~180, narrow, regular, no visible P
  'teaser-09': { dur: 5, ev: (() => { let e = []; for (let i = 0; i < 16; i++) { const r = .3 + i * .315; e = e.concat(beat(r, { noP: true, rAmp: .9, tAmp: .16, tDelay: .19, tW: .055 })); e.push([r + .075, -.07, .018]); } return e; })() },
  // #10 Mon 14 Dec: sinus rhythm with ventricular bigeminy
  'teaser-10': { dur: 5.4, ev: (() => { let e = []; for (let t = .4; t < 5.4; t += 1.05) { e = e.concat(beat(t, {})); e = e.concat(beat(t + .46, { noP: true, wide: true, rAmp: 1.35, sAmp: -.45, tAmp: -.55, tDelay: .24, tW: .045 })); } return e; })() },
  // #11 Wed 16 Dec: second-degree AV block, Mobitz II (PR fixed 0.18, 4:3 then 3:2)
  'teaser-11': { dur: 5.6, ev: (() => { let e = []; const ok = [1, 1, 1, 0, 1, 1, 0, 1, 1]; let t = .3; ok.forEach(k => { if (!k) e.push([t + .06, .22, .028]); else e = e.concat(beat(t + .18, { pr: .18, pAmp: .22, tAmp: .24 })); t += .62; }); return e; })() },
  // #12 Fri 18 Dec: monomorphic VT ~150, wide, regular
  'teaser-12': { dur: 5, ev: (() => { let e = []; for (let i = 0; i < 13; i++) { const r = .3 + i * .4; e.push([r - .022, .4, .016], [r, .95, .032], [r + .08, -.6, .034], [r + .21, -.38, .048]); } return e; })() },
};

function pathFor(s) {
  const W = 1080, base = 390, sc = 110, step = .003;
  let d = '';
  for (let t = 0; t <= s.dur; t += step) {
    let y = 0; for (const e of s.ev) y += g(t, e[0], e[1], e[2]);
    if (s.fn) y += s.fn(t);
    d += (t ? 'L' : 'M') + (t / s.dur * W).toFixed(1) + ' ' + (base - y * sc).toFixed(1);
  }
  return d;
}

function html(name) {
  const d = pathFor(STRIPS[name]);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0}
  body{width:1080px;height:1080px;background:#fff;font-family:Inter,system-ui,sans-serif;color:#12212B;position:relative;overflow:hidden}
  .brand{position:absolute;left:65px;top:50px;font-size:32px;font-weight:800;letter-spacing:.22em;color:#0B6E6A}
  .tag{position:absolute;right:65px;top:54px;font-size:24px;font-weight:600;letter-spacing:.14em;color:#5B6878}
  h1{position:absolute;left:65px;top:112px;margin:0;font-size:66px;font-weight:800;letter-spacing:-.02em}
  .band{position:absolute;left:0;top:220px;width:1080px;height:288px;background:#fff6f6;border-top:3px solid #f2b8b8;border-bottom:3px solid #f2b8b8;box-sizing:border-box;overflow:hidden}
  .band svg{position:absolute;left:0;top:-3px}
  .cta{position:absolute;left:65px;top:538px;width:950px;height:147px;background:#0B6E6A;border-radius:20px;color:#fff;box-sizing:border-box;padding:30px 30px}
  .cta b{display:block;font-size:38px;font-weight:700;letter-spacing:-.01em;margin-bottom:12px}
  .cta span{display:block;font-size:25px;font-weight:400}
  .foot{position:absolute;left:65px;right:65px;top:1000px;display:flex;justify-content:space-between;font-size:26px}
  .foot .l{color:#5B6878}.foot .r{color:#0B6E6A;font-weight:700}
  </style></head><body>
  <div class="brand">BRRAIO</div><div class="tag">STRIP OF THE DAY</div>
  <h1>What's the rhythm?</h1>
  <div class="band"><svg width="1080" height="288" viewBox="0 220 1080 288"><path d="${d}" fill="none" stroke="#111" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
  <div class="cta"><b>Drop your answer in the comments</b><span>Answer revealed at 7pm AWST. No peeking at the app first.</span></div>
  <div class="foot"><span class="l">Free ECG practice, made by a paramedic</span><span class="r">brraio.netlify.app</span></div>
  </body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 1 });
  for (const name of Object.keys(STRIPS)) {
    await page.setContent(html(name));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, name + '.png'), clip: { x: 0, y: 0, width: 1080, height: 1080 } });
    console.log('wrote', name);
  }
  await browser.close();
})();
