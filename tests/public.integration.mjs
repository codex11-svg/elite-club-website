import assert from "node:assert/strict";

const base = "http://127.0.0.1:3187";
async function read(path, status = 200) {
  const response = await fetch(base + path);
  assert.equal(response.status, status, path);
  return response.text();
}

const sitemap = await read("/sitemap.xml");
const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m => new URL(m[1]));
assert.equal(urls.length, 12);
const titles = new Set();
for (const url of urls) {
  assert.equal(url.origin, urls[0].origin);
  const html = await read(url.pathname);
  const title = html.match(/<title>(.+?)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), url.pathname);
  titles.add(title);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, url.pathname);
  assert.ok(html.includes(`rel="canonical" href="${url.href}"`) ||
    html.includes(`rel="canonical" href="${url.origin}"`) && url.pathname === "/", url.pathname);
  assert.match(html, /name="description" content="[^"]+"/);
  assert.match(html, /property="og:image" content="[^"]+"/);
  assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/);
}
for (const path of ["/admin", "/member-login"]) {
  assert.match(await read(path), /name="robots" content="[^"]*noindex/);
}
for (const path of ["/opengraph-image", "/faculty/opengraph-image"]) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.ok((await response.arrayBuffer()).byteLength > 1000);
}
await read("/missing-page", 404);
assert.ok((await read("/robots.txt")).includes(urls[0].origin + "/sitemap.xml"));
assert.equal(JSON.parse(await read("/api/health?ready=1")).ok, true);
console.log("Public HTML, indexing, images, 404 and readiness passed");
