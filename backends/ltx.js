'use strict';
/*
 * ltx.js — LTX-Video via LTX-Desktop-WanGP on the local GPU box (RTX 3060 Ti, 6GB path).
 * Free & offline, but needs the PC on + CUDA, reached over a tunnel (LTX_TUNNEL_URL),
 * same pattern as the cockpit render-worker. Lower quality than Veo/Higgsfield;
 * best for volume/offline. DRY_RUN skips the real call.
 */
const LTX_URL = process.env.LTX_TUNNEL_URL || 'http://127.0.0.1:8792';
const DRY = process.env.DRY_RUN === '1';

async function health() {
  if (DRY) return { ok: true, dry: true };
  try {
    const r = await fetch(`${LTX_URL}/health`, { signal: AbortSignal.timeout(4000) });
    return { ok: r.ok, reason: r.ok ? undefined : `http ${r.status}` };
  } catch (e) { return { ok: false, reason: e.message }; }
}

async function generate({ prompt, image, duration } = {}) {
  if (!prompt) return { ok: false, error: 'prompt required' };
  if (DRY) return { ok: true, backend: 'ltx', path: '/dry-run/ltx.mp4', dry: true };
  try {
    const r = await fetch(`${LTX_URL}/generate_video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image, duration }),
      signal: AbortSignal.timeout(900000), // local gen on 8GB can be slow
    });
    if (!r.ok) return { ok: false, error: `ltx http ${r.status}` };
    const d = await r.json();
    return { ok: !!(d.path || d.url), backend: 'ltx', path: d.path, url: d.url, error: d.error };
  } catch (e) { return { ok: false, error: e.message }; }
}

module.exports = { health, generate };
