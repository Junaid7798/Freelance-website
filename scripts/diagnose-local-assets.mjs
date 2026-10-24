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
