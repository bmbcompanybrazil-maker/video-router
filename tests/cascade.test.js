'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { generateVideo } = require('../router');

// fábrica de backend mock com comportamento configurável
const mk = (behavior) => ({
  async health() { return behavior.health ?? { ok: true }; },
  async generate() {
    if (behavior.throw) throw new Error(behavior.throw);
    return behavior.gen ?? { ok: true, path: '/mock.mp4' };
  },
});

test("1º backend ok → usa ele, não tenta os outros", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'quality', backends: {
    veo: mk({ gen: { ok: true, path: '/veo.mp4' } }),
    higgsfield: mk({ gen: { ok: true, path: '/hf.mp4' } }),
    ltx: mk({ gen: { ok: true, path: '/ltx.mp4' } }),
  }});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.backend, 'veo');
  assert.strictEqual(r.path, '/veo.mp4');
  assert.strictEqual(r.tried.length, 0); // sucesso de primeira → nada foi "tentado e falhou"
});

test("1º falha → cascata pro 2º", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'quality', backends: {
    veo: mk({ gen: { ok: false, error: 'veo down' } }),
    higgsfield: mk({ gen: { ok: true, path: '/hf.mp4' } }),
    ltx: mk({}),
  }});
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.backend, 'higgsfield');
});

test("backend unhealthy é PULADO (não conta como erro fatal)", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'quality', backends: {
    veo: mk({ health: { ok: false, reason: 'session down' } }),
    higgsfield: mk({ gen: { ok: true, path: '/hf.mp4' } }),
    ltx: mk({}),
  }});
  assert.strictEqual(r.backend, 'higgsfield');
  assert.ok(r.tried.find(t => t.backend === 'veo' && t.skipped));
});

test("generate que LANÇA é tratado, cascata continua", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'quality', backends: {
    veo: mk({ throw: 'boom' }),
    higgsfield: mk({ gen: { ok: false, error: 'no credits' } }),
    ltx: mk({ gen: { ok: true, path: '/ltx.mp4' } }),
  }});
  assert.strictEqual(r.backend, 'ltx');
  assert.strictEqual(r.tried.length, 2); // veo(throw) + higgsfield(fail)
});

test("TODOS falham → ok:false com o motivo de cada um", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'quality', backends: {
    veo: mk({ gen: { ok: false, error: 'veo down' } }),
    higgsfield: mk({ gen: { ok: false, error: 'no credits' } }),
    ltx: mk({ throw: 'cuda oom' }),
  }});
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.tried.length, 3);
  assert.ok(r.tried.some(t => /no credits/.test(t.error)));
  assert.ok(r.tried.some(t => /cuda oom/.test(t.error)));
});

test("offline tier só tenta ltx", async () => {
  const r = await generateVideo({ prompt: 'x', tier: 'offline', backends: {
    veo: mk({ gen: { ok: true, path: '/veo.mp4' } }),
    ltx: mk({ gen: { ok: true, path: '/ltx.mp4' } }),
  }});
  assert.strictEqual(r.backend, 'ltx');
});
