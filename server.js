#!/usr/bin/env node
/**
 * MatchCal — static PWA server + same-origin API proxy.
 * Solves football-data.org's localhost-only CORS restriction and keeps the
 * API token server-side. Also proxies TheSportsDB (no key needed).
 * Zero dependencies (Node >= 18 with global fetch).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');

// Simple in-memory cache to respect free-tier rate limits (10 req/min).
const cache = new Map(); // key -> { ts, ttl, status, headers, body }
function cacheGet(key) {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() - e.ts > e.ttl) { cache.delete(key); return null; }
  return e;
}
function cacheSet(key, ttl, status, headers, body) {
  if (cache.size > 400) cache.clear();
  cache.set(key, { ts: Date.now(), ttl, status, headers, body });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Access-Control-Allow-Origin': '*', ...headers });
  res.end(body);
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) return send(res, 403, 'Forbidden');
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback to index.html for unknown non-asset routes
      if (!path.extname(filePath)) {
        return fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, d2) =>
          e2 ? send(res, 404, 'Not found') : send(res, 200, d2, { 'Content-Type': MIME['.html'] }));
      }
      return send(res, 404, 'Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, data, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  });
}

async function proxy(req, res, base, prefix) {
  const full = req.url;
  const qi = full.indexOf('?');
  const pathOnly = qi >= 0 ? full.slice(0, qi) : full;
  const query = qi >= 0 ? full.slice(qi) : '';
  const apiPath = pathOnly.slice(prefix.length);
  const target = base + apiPath + query;
  const cacheKey = target;
  const hit = cacheGet(cacheKey);
  if (hit) {
    return send(res, hit.status, hit.body, { ...hit.headers, 'X-Cache': 'HIT' });
  }
  const headers = { 'Accept': 'application/json' };
  // football-data.org token: from client header or server env
  const token = req.headers['x-fd-token'] || process.env.FD_TOKEN;
  if (base.includes('football-data.org') && token) headers['X-Auth-Token'] = token;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(target, { headers, signal: ctrl.signal });
    const text = await r.text();
    let ttl = 90 * 1000; // default
    if (apiPath.startsWith('/competitions') && !apiPath.includes('/matches')) ttl = 6 * 60 * 60 * 1000;
    if (r.status >= 400) ttl = 15 * 1000; // cache errors briefly to avoid hammering
    const outHeaders = { 'Content-Type': r.headers.get('content-type') || 'application/json' };
    cacheSet(cacheKey, ttl, r.status, outHeaders, text);
    send(res, r.status, text, { ...outHeaders, 'X-Cache': 'MISS' });
  } catch (e) {
    send(res, 502, JSON.stringify({ error: 'upstream_unreachable', detail: String(e && e.message || e) }),
      { 'Content-Type': 'application/json' });
  } finally {
    clearTimeout(timer);
  }
}

const server = http.createServer((req, res) => {
  const u = req.url;
  if (u.startsWith('/api/fd/')) return proxy(req, res, 'https://api.football-data.org', '/api/fd');
  if (u.startsWith('/api/tsdb/')) return proxy(req, res, 'https://www.thesportsdb.com/api/v1/json/3', '/api/tsdb');
  if (u === '/healthz') return send(res, 200, JSON.stringify({ ok: true }));
  return serveStatic(req, res, u);
});

server.listen(PORT, HOST, () => {
  console.log(`MatchCal server listening on http://${HOST}:${PORT}`);
});
