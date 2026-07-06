'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { pickBackend } = require('../router');

test("quality → [veo, higgsfield, ltx]", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'quality' }), ['veo', 'higgsfield', 'ltx']);
});

test("cheap → grátis-local primeiro", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'cheap' }), ['ltx', 'veo']);
});

test("offline → só ltx", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'offline' }), ['ltx']);
});

test("tier desconhecido cai pro default quality", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'xyz' }), ['veo', 'higgsfield', 'ltx']);
});

test("exclude remove backend", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'quality', exclude: ['higgsfield'] }), ['veo', 'ltx']);
});

test("only restringe (mantém a ordem do tier)", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'quality', only: ['ltx', 'veo'] }), ['veo', 'ltx']);
});

test("backend desconhecido em only/tier é descartado", () => {
  assert.deepStrictEqual(pickBackend({ tier: 'quality', only: ['veo', 'inexistente'] }), ['veo']);
});
