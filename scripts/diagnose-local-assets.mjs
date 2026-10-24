// Usage note: this diagnostic targets the temporary dev-only /studio/visual-check route, which is removed from source.
// To reuse it, restore the route from docs/original-templates-2026-10-24/visual-check-page-stage3.tsx.txt, run `npm run dev`, and
// change the base URL port below to the dev server's. Without the route the fetch returns 404 and no assets are listed.
for (const host of ['127.0.0.1', 'localhost']) {
  const base = `http://${host}:3098`;
  const response = await fetch(`${base}/studio/visual-check?template=canvas&state=finished`);
  const body = await response.text();
  const urls = [...new Set([...body.matchAll(/(?:src|href)="([^"]+)/g)].map(match => match[1]).filter(url => url.startsWith('/_next/')))];
  for (const url of urls) {
    const asset = await fetch(base + url);
    const content = await asset.text();
    console.log(host, asset.status, asset.headers.get('content-type'), content.length, url);
  }
}
