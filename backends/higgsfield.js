'use strict';
/*
 * higgsfield.js — Higgsfield video (paid credits). Best-quality paid option.
 * Talks to a local Higgsfield bridge/MCP proxy (HIGGSFIELD_URL) that holds the
 * auth; this module never embeds the key. DRY_RUN skips the real (billable) call.
 * ⚠️ Real calls SPEND CREDITS — guarded behind DRY_RUN in tests/CI.
 */
const HF_URL = process.env.HIGGSFIELD_URL || 'http://127.0.0.1:8791';
const DRY = process.env.DRY_RUN === '1';

async function health() {
  if (DRY) return { ok: true, dry: true };
  try {
    const r = await fetch(`${HF_URL}/health`, { signal: AbortSignal.timeout(4000) });
    return { ok: r.ok, reason: r.ok ? undefined : `http ${r.status}` };
  } catch (e) { return { ok: false, reason: e.message }; }
}

async function generate({ prompt, image, duration } = {}) {
  if (!prompt) return { ok: false, error: 'prompt required' };
  if (DRY) return { ok: true, backend: 'higgsfield', path: '/dry-run/higgsfield.mp4', dry: true };
  try {
    const r = await fetch(`${HF_URL}/generate_video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image, duration }),
      signal: AbortSignal.timeout(300000),
    });
    if (!r.ok) return { ok: false, error: `higgsfield http ${r.status}` };
    const d = await r.json();
    return { ok: !!(d.path || d.url), backend: 'higgsfield', path: d.path, url: d.url, error: d.error };
  } catch (e) { return { ok: false, error: e.message }; }
}

module.exports = { health, generate };
