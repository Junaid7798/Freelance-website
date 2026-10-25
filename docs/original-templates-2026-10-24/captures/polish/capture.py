import json, sys, os
from playwright.sync_api import sync_playwright

OUT = r"e:/17-10 something/docs/original-templates-2026-10-24/captures/polish"
os.makedirs(OUT, exist_ok=True)
BASE = "http://localhost:3099/studio/visual-check"
templates = sys.argv[1].split(",") if len(sys.argv) > 1 else ["persona", "market", "gather", "resume"]
jobs = []
for t in templates:
    for s in ["finished", "minimum", "creator"]:
        for w in [375, 1440]:
            jobs.append((t, s, w))
    jobs.append((t, "broken", 375))
    for w in [320, 430, 768, 1024]:
        jobs.append((t, "creator", w))
only = sys.argv[2].split(",") if len(sys.argv) > 2 else None

JS = """() => {
  const doc = document.documentElement;
  const failed = [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src);
  const main = document.querySelector('main');
  const over = [];
  for (const el of document.querySelectorAll('main *')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > innerWidth + 1 || r.left < -1)) over.push((el.className && el.className.toString().slice(0,60)) + ':' + el.tagName + ' r=' + Math.round(r.right));
  }
  const small = [...document.querySelectorAll('main a, main button, main input')].filter(e => { const r = e.getBoundingClientRect(); return r.width>0 && r.height>0 && r.height < 44 }).map(e => e.tagName + ':' + (e.textContent||'').trim().slice(0,30) + ' h=' + Math.round(e.getBoundingClientRect().height));
  return { scrollWidth: doc.scrollWidth, innerWidth, pageHeight: doc.scrollHeight, failed, over: over.slice(0,8), small: small.slice(0,10), fonts: document.fonts.status, images: document.images.length };
}"""

manifest = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for t, s, w in jobs:
        key = f"{t}-{s}-{w}"
        if only and key not in only and t not in only and f"{t}-{s}" not in only:
            continue
        ctx = b.new_context(viewport={"width": w, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        url = f"{BASE}?template={t}&state={s}" + ("&wide=1" if w >= 430 else "")
        page.goto(url, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.evaluate("async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)}")
        page.wait_for_timeout(700)
        info = page.evaluate(JS)
        page.screenshot(path=f"{OUT}/{key}.jpg", full_page=True, type="jpeg", quality=82)
        info.update(key=key)
        manifest.append(info)
        print(json.dumps(info))
        ctx.close()
    b.close()
with open(f"{OUT}/manifest-run-" + (sys.argv[1] if len(sys.argv)>1 else "all").replace(",","_") + ".json", "w") as f:
    json.dump(manifest, f, indent=1)
