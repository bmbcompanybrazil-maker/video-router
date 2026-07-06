'use strict';
/*
 * veo.js — Google Veo via the logged-in gemini-omni session (subscription, no per-clip credit).
 * Talks to the gemini-omni MCP/HTTP driver (GEMINI_OMNI_URL). Best quality; needs the
 * Chrome CDP session up (browser automation, can be flaky). DRY_RUN skips the real call.
 */
const OMNI_URL = process.env.GEMINI_OMNI_URL || 'http://127.0.0.1:8790';
const DRY = process.env.DRY_RUN === '1';

async function health() {
  if (DRY) return { ok: true, dry: true };
  try {
    const r = await fetch(`${OMNI_URL}/health`, { signal: AbortSignal.timeout(4000) });
    return { ok: r.ok, reason: r.ok ? undefined : `http ${r.status}` };
  } catch (e) { return { ok: false, reason: e.message }; }
}

async function generate({ prompt, image, duration } = {}) {
  if (!prompt) return { ok: false, error: 'prompt required' };
  if (DRY) return { ok: true, backend: 'veo', path: '/dry-run/veo.mp4', dry: true };
  try {
    const r = await fetch(`${OMNI_URL}/generate_video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image, duration }),
      signal: AbortSignal.timeout(600000), // Veo ~7-8 min
    });
    if (!r.ok) return { ok: false, error: `veo http ${r.status}` };
    const d = await r.json();
    return { ok: !!(d.path || d.url), backend: 'veo', path: d.path, url: d.url, error: d.error };
  } catch (e) { return { ok: false, error: e.message }; }
}

module.exports = { health, generate };
