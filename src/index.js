// Worker entry: /api/* goes to the comment API, /video/* adds byte-range support, everything else is served from static assets (public/)
import { handleApi } from './api.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return handleApi(request, env, ctx);
    if (url.pathname.startsWith('/video/')) return serveVideo(request, env);
    return env.ASSETS.fetch(request);
  },
};

// iPhone / Safari require byte-range requests (HTTP Range -> 206) to play video.
// The static asset server ignores Range, so we read the file here and return only the requested slice.
async function serveVideo(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
  const range = request.headers.get('Range');
  const res = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
  if (!res.ok) { const h = new Headers(res.headers); h.set('Cache-Control', 'no-store'); return new Response(res.body, { status: res.status, headers: h }); } // never cache a miss
  const headers = new Headers(res.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.delete('Content-Length');
  if (!range) {
    if (request.method === 'HEAD') { await res.body?.cancel(); return new Response(null, { status: 200, headers }); }
    return new Response(res.body, { status: 200, headers });
  }
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let start, end;
  if (m && (m[1] !== '' || m[2] !== '')) {
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }          // bytes=-500 (suffix range)
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  }
  if (start === undefined || start > end || start >= size) {
    headers.set('Content-Range', `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers });
}
