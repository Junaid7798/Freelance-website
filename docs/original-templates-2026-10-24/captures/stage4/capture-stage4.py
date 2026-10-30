import json, sys, os
from playwright.sync_api import sync_playwright

# usage: python capture-stage4.py canvas,learn [filter,...]   (filter: key, template, or template-state)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = HERE
BASE = "http://localhost:3099/studio/visual-check"
templates = sys.argv[1].split(",")
only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
jobs = []
for t in templates:
    for s in ["finished", "minimum", "creator"]:
        for w in [375, 1440]:
            jobs.append((t, s, w))
    jobs.append((t, "broken", 375))
    for w in [320, 430, 768, 1024]:
        jobs.append((t, "creator", w))

JS = """() => {
  const doc = document.documentElement;
  const failed = [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src);
  const over = [];
  for (const el of document.querySelectorAll('main *')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > innerWidth + 1 || r.left < -1)) over.push((el.className && el.className.toString().slice(0,60)) + ':' + el.tagName + ' r=' + Math.round(r.right));
  }
  const small = [...document.querySelectorAll('main a, main button, main input')].filter(e => { const r = e.getBoundingClientRect(); return r.width>0 && r.height>0 && r.height < 44 }).map(e => e.tagName + ':' + (e.textContent||'').trim().slice(0,30) + ' h=' + Math.round(e.getBoundingClientRect().height));
  function parse(c){const m=c.match(/[\\d.]+(?:e-?\\d+)?/g).map(Number);const srgb=c.startsWith('color(');const rgb=m.slice(0,3).map(v=>srgb?v*255:v);return {rgb,a:m.length>3?m[3]:1}}
  function toL(rgb){const ch=rgb.map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*ch[0]+.7152*ch[1]+.0722*ch[2]}
  function bgOf(el){let e=el;while(e){const p=parse(getComputedStyle(e).backgroundColor);if(p.a>0.5)return p;e=e.parentElement}return {rgb:[255,255,255],a:1}}
  function lum(p){return {l:toL(p.rgb),a:p.a}}
  const weak=[];
  const walker=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
  let n;while((n=walker.nextNode())){const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0)continue;const r=el.getBoundingClientRect();if(!r.width)continue;const bgp=bgOf(el);const fp=parse(cs.color);const mixed=fp.rgb.map((v,i)=>v*fp.a+bgp.rgb[i]*(1-fp.a));const fg={l:toL(mixed)};const bg=lum(bgp);const L1=Math.max(fg.l,bg.l),L2=Math.min(fg.l,bg.l);const ratio=(L1+.05)/(L2+.05);const size=parseFloat(cs.fontSize);const bold=+cs.fontWeight>=700;const large=size>=24||(size>=18.66&&bold);const need=large?3:4.5;if(ratio<need)weak.push(t.slice(0,28)+' '+ratio.toFixed(2)+' '+size+'px')}
  return { scrollWidth: doc.scrollWidth, innerWidth, pageHeight: doc.scrollHeight, failed, over: over.slice(0,8), small: small.slice(0,10), weak: weak.slice(0,8), fonts: document.fonts.status, images: document.images.length };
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
mf = f"{OUT}/manifest-run-{'-'.join(templates)}.json"
with open(mf, "w") as f:
    json.dump(manifest, f, indent=1)
