// 留言 API（Cloudflare Pages Functions）
// 需要的設定：D1 綁定 DB；環境變數 TURNSTILE_SECRET、ADMIN_TOKEN、RL_SALT（建議）
//
// GET  /api/counts                 各題留言數
// GET  /api/comments?q=題號        某題的留言
// POST /api/comments               新增留言 {q,name,body,token}
// POST /api/report                 檢舉 {id}
// GET  /api/admin?filter=…         管理：列出留言（需 Authorization: Bearer ADMIN_TOKEN）
// POST /api/admin                  管理：{id, action: hide|show|delete}

const NAME_MAX = 20, BODY_MIN = 2, BODY_MAX = 300, HIDE_AT = 3;
const LIMITS = { comment: [[3, 10 * 60e3], [20, 24 * 3600e3]], report: [[20, 24 * 3600e3]] };

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });
const fail = (msg, status = 400) => json({ error: msg }, status);

const validQ = q => Number.isInteger(q) && ((q >= 1 && q <= 1090) || (q >= 2001 && q <= 2010));
// 去掉控制字元、零寬字元，合併空白
const clean = (s, multiline) => {
  s = String(s ?? '').normalize('NFC').replace(/[​-‏‪-‮⁠-⁯﻿]/g, '');
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  return s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim();
};
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|tw|io|cc|me|xyz|top|info|co|app|link|ly)\b)/i;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const PHONE = /(09\d{2}[-\s]?\d{3}[-\s]?\d{3})|(\+?886[-\s]?9\d{2})/;
const LINE = /(line\s*id|加\s*line|賴\s*id)/i;

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// 不存 IP：用 IP + 秘密鹽 + 日期 算雜湊，每天都不同、無法反推
async function visitorHash(request, env) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  return (await sha256(`${ip}|${env.RL_SALT || env.ADMIN_TOKEN || 'salt'}|${day}`)).slice(0, 32);
}
async function overLimit(env, h, kind) {
  const now = Date.now();
  for (const [max, win] of LIMITS[kind]) {
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM rl WHERE h=? AND kind=? AND ts>?').bind(h, kind, now - win).first();
    if (row.n >= max) return true;
  }
  return false;
}
const hit = (env, h, kind) => env.DB.prepare('INSERT INTO rl (h, kind, ts) VALUES (?, ?, ?)').bind(h, kind, Date.now()).run();
const sweep = env => env.DB.prepare('DELETE FROM rl WHERE ts<?').bind(Date.now() - 24 * 3600e3).run();

async function verifyTurnstile(token, request, env) {
  const host = new URL(request.url).hostname;
  if (!env.TURNSTILE_SECRET) return host === 'localhost' || host === '127.0.0.1'; // 只有本機測試可略過
  if (!token || typeof token !== 'string' || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const d = await r.json();
    return d.success === true;
  } catch { return false; }
}
async function readBody(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 4096) return null;
  const text = await request.text();
  if (text.length > 4096) return null;
  try { return JSON.parse(text); } catch { return null; }
}
const sameOrigin = request => { const o = request.headers.get('origin'); return !o || o === new URL(request.url).origin; };

async function isAdmin(request, env) {
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 16) return false;
  const got = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [a, b] = await Promise.all([sha256(got), sha256(env.ADMIN_TOKEN)]);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = (params.path || []).join('/');
  const method = request.method;
  if (!env.DB) return fail('留言功能尚未設定', 503);
  try {
    // ---- 公開 ----
    if (path === 'counts' && method === 'GET') {
      const { results } = await env.DB.prepare('SELECT q, COUNT(*) AS n FROM comments WHERE hidden=0 GROUP BY q').all();
      const out = {}; for (const r of results) out[r.q] = r.n;
      return json(out, 200, { 'cache-control': 'public, max-age=30' });
    }
    if (path === 'comments' && method === 'GET') {
      const q = Number(new URL(request.url).searchParams.get('q'));
      if (!validQ(q)) return fail('題號不正確');
      const { results } = await env.DB.prepare('SELECT id, name, body, ts FROM comments WHERE q=? AND hidden=0 ORDER BY ts DESC LIMIT 100').bind(q).all();
      return json({ items: results });
    }
    if (path === 'comments' && method === 'POST') {
      if (!sameOrigin(request)) return fail('來源不正確', 403);
      const d = await readBody(request);
      if (!d) return fail('格式不正確');
      const q = Number(d.q);
      const name = clean(d.name).slice(0, NAME_MAX) || '匿名駕駛';
      const body = clean(d.body, true);
      if (!validQ(q)) return fail('題號不正確');
      if (body.length < BODY_MIN) return fail('留言太短了');
      if (body.length > BODY_MAX) return fail(`留言最多 ${BODY_MAX} 字`);
      if (LINK.test(body) || LINK.test(name)) return fail('留言不能包含網址');
      if (EMAIL.test(body) || PHONE.test(body) || LINE.test(body) || EMAIL.test(name) || PHONE.test(name)) return fail('為了保護你，請不要留下 email、電話或聯絡方式');
      if (!(await verifyTurnstile(d.token, request, env))) return fail('人機驗證沒有通過，請再試一次', 403);
      const h = await visitorHash(request, env);
      if (await overLimit(env, h, 'comment')) return fail('留言太頻繁了，請稍後再試', 429);
      const ts = Date.now();
      const r = await env.DB.prepare('INSERT INTO comments (q, name, body, ts) VALUES (?, ?, ?, ?)').bind(q, name, body, ts).run();
      await hit(env, h, 'comment');
      context.waitUntil(sweep(env));
      return json({ item: { id: r.meta.last_row_id, name, body, ts } }, 201);
    }
    if (path === 'report' && method === 'POST') {
      if (!sameOrigin(request)) return fail('來源不正確', 403);
      const d = await readBody(request);
      const id = Number(d && d.id);
      if (!Number.isInteger(id) || id < 1) return fail('格式不正確');
      const h = await visitorHash(request, env);
      if (await overLimit(env, h, 'report')) return fail('檢舉太頻繁了，請稍後再試', 429);
      const ins = await env.DB.prepare('INSERT OR IGNORE INTO reports (cid, h) VALUES (?, ?)').bind(id, h).run();
      if (ins.meta.changes) {
        await env.DB.prepare(`UPDATE comments SET reports=reports+1, hidden=CASE WHEN reports+1>=${HIDE_AT} THEN 1 ELSE hidden END WHERE id=?`).bind(id).run();
        await hit(env, h, 'report');
      }
      return json({ ok: true });
    }
    // ---- 管理 ----
    if (path === 'admin') {
      if (!(await isAdmin(request, env))) return fail('沒有權限', 401);
      if (method === 'GET') {
        const f = new URL(request.url).searchParams.get('filter') || 'reported';
        const where = f === 'hidden' ? 'hidden=1' : f === 'all' ? '1=1' : 'reports>0 OR hidden=1';
        const { results } = await env.DB.prepare(`SELECT id, q, name, body, ts, reports, hidden FROM comments WHERE ${where} ORDER BY ts DESC LIMIT 200`).all();
        return json({ items: results });
      }
      if (method === 'POST') {
        const d = await readBody(request);
        const id = Number(d && d.id), action = d && d.action;
        if (!Number.isInteger(id) || id < 1) return fail('格式不正確');
        if (action === 'delete') { await env.DB.prepare('DELETE FROM comments WHERE id=?').bind(id).run(); await env.DB.prepare('DELETE FROM reports WHERE cid=?').bind(id).run(); }
        else if (action === 'hide') await env.DB.prepare('UPDATE comments SET hidden=1 WHERE id=?').bind(id).run();
        else if (action === 'show') await env.DB.prepare('UPDATE comments SET hidden=0, reports=0 WHERE id=?').bind(id).run();
        else return fail('不支援的動作');
        return json({ ok: true });
      }
    }
    return fail('找不到', 404);
  } catch (e) {
    return fail('伺服器忙碌，請稍後再試', 500);
  }
}
