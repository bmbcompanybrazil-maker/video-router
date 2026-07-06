# video-router

One interface, three video-generation backends, cascading fallback — the same
resilient-mesh pattern as an LLM router, but for **video**.

```js
const { generateVideo } = require('./router');
const r = await generateVideo({ prompt: 'a cat surfing a wave', tier: 'quality' });
// → { ok: true, backend: 'veo', path: '/…/out.mp4', tried: [...] }
```

## Why

No single video backend is best on every axis: **quality**, **cost**, and
**availability** pull in different directions. This routes each request to the
best available backend for the chosen tier and **falls back** to the next one on
failure — so a down session, empty credits, or an offline GPU never dead-ends a job.

## Backends

| Backend | Strength | Cost | Needs |
|---|---|---|---|
| **veo** | best quality | subscription (no per-clip credit) | logged-in Google/Veo session (`GEMINI_OMNI_URL`) |
| **higgsfield** | high quality | paid credits | Higgsfield bridge/MCP (`HIGGSFIELD_URL`) |
| **ltx** | free, offline, high volume | free | local GPU (RTX-class, LTX-Desktop-WanGP) over a tunnel (`LTX_TUNNEL_URL`) |

## Tiers (order = try order, first success wins)

- `quality` → `[veo, higgsfield, ltx]`
- `cheap`   → `[ltx, veo]`
- `offline` → `[ltx]`

`only` / `exclude` refine the set; unhealthy backends are skipped (not fatal).

## Contract

Every backend exposes:
- `health()` → `{ ok, reason? }`
- `generate({ prompt, image?, duration? })` → `{ ok, backend, path?|url?, error? }`

The router returns `{ ok, backend, path|url, tried[] }`; on total failure,
`{ ok: false, error, tried[] }` carries each backend's reason (nothing is swallowed).

## Quickstart

```bash
cp .env.example .env        # set backend URLs / default tier
node --test tests/*.test.js # routing + cascade logic (mocked backends, no real calls)
```

Set `DRY_RUN=1` to exercise the adapters without hitting any real service or
spending credits.

## Wiring in

Point the cockpit render-worker (or any producer) at `generateVideo(...)` instead
of a single hardcoded provider. Real backend activation lives in `ATIVAR.md`.

## License

MIT — see [LICENSE](LICENSE).
