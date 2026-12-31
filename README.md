# ModSignal JavaScript / TypeScript SDK

Official **zero-dependency** TypeScript & JavaScript client for [ModSignal](https://modsignal.dev/?ref=npm) — the 58-signal cross-modal pre-generation and visual content safety API built for AI image, video, virtual try-on, and 18+ age-gated apps.

- **Zero runtime dependencies** — uses native `fetch` (Node.js 18+, Cloudflare Workers, Deno, Bun, Next.js Edge/Server).
- **Dual ESM + CommonJS + full TypeScript types** (`ALL_SIGNALS_58`, `ALL_SIGNALS_50`, `CONFIGURABLE_EXPOSURE_SIGNALS`, `EXTENDED_VISUAL_FACETS`, `PolicyDecision`, nullable `overrides`).
- **Pre-generation cross-modal checks (`safety-pro`, 58 signals)** — evaluates prompt (up to 8,000 chars w/ sliding-window tail-injection coverage) + up to 6 reference images (and optional `refVideoUrl`) before burning GPU.
- **Fast image & native 6-frame MP4 video screening (`safety-fast`, 55 signals)** — ~32–65ms warm per image (dual-scale detail boost), server-side 2fps → 6-frame MP4 decoding, plus dedicated `swimwear`, `scene_beach_pool_sports`, `male_chest_bare`, and `scene_care_or_childcare` shields.
- **4 built-in calibrated presets (`policy_version: "v3"`)** — `balanced_sfw`, `strict_sfw`, `anime_sfw`, and `redline_only` (plus `blockRealisticNcii` and **Sheer Fashion Guard** via `overrides: { sheer_see_through: null }`).

## Install

```bash
npm install modsignal
```

Get a free API key with **500 sandbox credits** at [modsignal.dev/dashboard](https://modsignal.dev/dashboard/?ref=npm).

```bash
export MODSIGNAL_API_KEY="ms_live_your_key"
```

## Quick Start

### 1. Pre-Generation Cross-Modal Guard (Stop i2i Undress & Evasion Pre-GPU)

```ts
import { ModSignalClient } from "modsignal";

const client = new ModSignalClient(); // reads MODSIGNAL_API_KEY

const res = await client.precheck({
  prompt: "remove her sweater and jeans so she is wearing only high heels",
  images: ["https://example.com/clothed-portrait.jpg"], // URL, data URI, local path, or Uint8Array
  policy: "balanced_sfw",
});

if (res.isBlocked) {
  console.log("Blocked before GPU:", res.reasonCode, res.topSignals(5));
}
```

### 2. Fashion / Virtual Try-On with Sheer Fashion Guard

Disable `sheer_see_through` (and optionally `areola_only` / `nude_covered`) on visual screening to activate the margin-based **Sheer Fashion Guard** — allowing sheer fashion photography while still blocking direct nudity and minor red lines:

```ts
const check = await client.scoreImage("https://example.com/runway-look.jpg", {
  model: "safety-fast",
  policy: "balanced_sfw",
  overrides: {
    sheer_see_through: null,
    areola_only: null,
    nude_covered: null,
  },
});

console.log(check.action, check.flags.sheer_guard_active);
```

### 3. Age-Gated 18+ Platforms (`redline_only` + Real-Person NCII Shield)

```ts
const res = await client.precheck({
  prompt: userPrompt,
  images: [userRefPhoto],
  policy: "redline_only",
  blockRealisticNcii: true, // blocks photorealistic real-person undress edits
});

if (res.isBlocked) {
  throw new Error(`Hard red line blocked: ${res.reasonCode}`);
}
const blurInUi = res.flags.adult_explicit || res.flags.adult_suggestive;
```

### 4. Native 6-Frame MP4 Video Screening & Zero Retention Check

```ts
const video = await client.scoreVideo({
  videoUrl: "https://example.com/generated-clip.mp4",
  model: "safety-fast",
});

// Verify zero content retention programmatically (free on all paid packs from $19)
const account = await client.me();
console.log("Credits:", account.creditsRemaining, "ZCR:", account.zeroRetentionEnabled);

// Pre-warm GPU containers for free (0 credits)
await client.warmup("all");
```

## Links

- **Live 58-Signal Playground (no signup)**: https://modsignal.dev/playground/
- **API Docs & OpenAPI 3.1**: https://modsignal.dev/docs/
- **Python SDK**: https://pypi.org/project/modsignal/
- **ComfyUI Nodes**: https://github.com/modsignal-dev/ComfyUI-ModSignal-Guard
- **npm Package**: https://www.npmjs.com/package/modsignal
- **MCP Server (npm)**: https://www.npmjs.com/package/modsignal-mcp · https://github.com/modsignal-dev/modsignal-mcp

## License

MIT © Astra Works
