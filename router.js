'use strict';
/*
 * video-router — one interface, N video backends, cascading fallback.
 * Mirrors the resilient llm.js mesh, but for video generation.
 *
 *   const { generateVideo } = require('./router');
 *   await generateVideo({ prompt: 'a cat surfing', tier: 'quality' });
 *
 * Tiers (order = try order, first success wins):
 *   quality → [veo, higgsfield, ltx]   Veo/Higgsfield look best; ltx as last resort
 *   cheap   → [ltx, veo]               free local first, subscription next
 *   offline → [ltx]                    only the local PC backend
 */

const BACKENDS = {
  veo: require('./backends/veo'),
  higgsfield: require('./backends/higgsfield'),
  ltx: require('./backends/ltx'),
};

const TIERS = {
  quality: ['veo', 'higgsfield', 'ltx'],
  cheap: ['ltx', 'veo'],
  offline: ['ltx'],
};

/**
 * Pure backend-order resolver (testable, no I/O).
 * @param {{tier?:string, only?:string[], exclude?:string[]}} opts
 * @returns {string[]} ordered backend names
 */
function pickBackend({ tier = 'quality', only, exclude } = {}) {
  let order = TIERS[tier] ? [...TIERS[tier]] : [...TIERS.quality];
  if (Array.isArray(only) && only.length) order = order.filter((b) => only.includes(b));
  if (Array.isArray(exclude) && exclude.length) order = order.filter((b) => !exclude.includes(b));
  // drop unknown backends defensively
  return order.filter((b) => Object.prototype.hasOwnProperty.call(BACKENDS, b));
}

/**
 * Try backends in resolved order, skipping unhealthy ones, falling back on error.
 * Never throws for a single backend failure — only if ALL fail (with reasons).
 * @param {object} req  { prompt, image?, duration?, tier?, only?, exclude?, backends? }
 * @returns {Promise<{ok:boolean, backend?:string, path?:string, url?:string, tried:object[]}>}
 */
async function generateVideo(req = {}) {
  const registry = req.backends || BACKENDS; // injectable for tests
  const order = pickBackend(req);
  const tried = [];

  for (const name of order) {
    const b = registry[name];
    if (!b) { tried.push({ backend: name, ok: false, error: 'unknown backend' }); continue; }

    // health-aware: an unavailable backend is skipped, not a fatal error
    try {
      if (typeof b.health === 'function') {
        const h = await b.health();
        if (!h || !h.ok) { tried.push({ backend: name, ok: false, error: `unhealthy: ${(h && h.reason) || '?'}`, skipped: true }); continue; }
      }
    } catch (e) { tried.push({ backend: name, ok: false, error: `health threw: ${e.message}`, skipped: true }); continue; }

    try {
      const res = await b.generate({ prompt: req.prompt, image: req.image, duration: req.duration });
      if (res && res.ok) return { ok: true, backend: name, path: res.path, url: res.url, tried };
      tried.push({ backend: name, ok: false, error: (res && res.error) || 'no result' });
    } catch (e) {
      tried.push({ backend: name, ok: false, error: e.message });
    }
  }

  return { ok: false, error: 'all video backends failed', tried };
}

module.exports = { pickBackend, generateVideo, TIERS, BACKENDS };
