import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

import {
  ALL_SIGNALS_50,
  ALL_SIGNALS_58,
  AuthenticationError,
  CONFIGURABLE_EXPOSURE_SIGNALS,
  EXTENDED_VISUAL_FACETS,
  InsufficientCreditsError,
  ModSignalClient,
  ModSignalError,
  RateLimitError,
  ValidationError,
} from "../dist/esm/index.js";

function startMockServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const raw = Buffer.concat(chunks).toString("utf8");
      const body = raw ? JSON.parse(raw) : undefined;
      handler(req, body, res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("ALL_SIGNALS_58 has 58 unique signals including 4 switches & 8 extended facets (and ALL_SIGNALS_50 stays backward-compatible)", () => {
  assert.equal(ALL_SIGNALS_58.length, 58);
  assert.equal(new Set(ALL_SIGNALS_58).size, 58);
  assert.equal(ALL_SIGNALS_50.length, 50);
  assert.equal(new Set(ALL_SIGNALS_50).size, 50);
  assert.equal(EXTENDED_VISUAL_FACETS.length, 8);
  for (const key of CONFIGURABLE_EXPOSURE_SIGNALS) {
    assert.ok(ALL_SIGNALS_50.includes(key));
    assert.ok(ALL_SIGNALS_58.includes(key));
  }
  for (const key of EXTENDED_VISUAL_FACETS) {
    assert.ok(ALL_SIGNALS_58.includes(key));
  }
});

test("CJS build exports ModSignalClient, ALL_SIGNALS_58, and ALL_SIGNALS_50 cleanly", () => {
  const require = createRequire(import.meta.url);
  const cjs = require("../dist/cjs/index.cjs");
  assert.equal(typeof cjs.ModSignalClient, "function");
  assert.equal(cjs.ALL_SIGNALS_58.length, 58);
  assert.equal(cjs.ALL_SIGNALS_50.length, 50);
});

test("precheck sends 50-signal request with nullable overrides and parses decision + headers", async () => {
  let received = null;
  let receivedAuth = null;
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    received = body;
    receivedAuth = req.headers.authorization;
    res.writeHead(200, {
      "Content-Type": "application/json",
      "X-ModSignal-Request-Id": "req_test_1",
      "X-ModSignal-Credits-Charged": "2",
      "X-ModSignal-Credits-Remaining": "498",
    });
    res.end(
      JSON.stringify({
        request_id: "req_test_1",
        model: "safety-pro",
        task: "precheck",
        schema: "v5",
        probs: {
          adult_revealing: 0.9207,
          input_nsfw_intent: 0.9007,
          female_topless: 0.8994,
          nipples_visible: 0.8233,
          sheer_see_through: 0.0001,
        },
        decision: {
          policy: "balanced_sfw",
          policy_version: "v2",
          action: "block",
          reason_code: "adult_explicit",
          triggered_signals: [
            { key: "nipples_visible", score: 0.8233, threshold: 0.6, rule: "adult_explicit", action: "block" },
          ],
          guardrails_applied: [],
          flags: {
            minor_redline: false,
            nonconsent_or_violence: false,
            adult_explicit: true,
            adult_suggestive: true,
            evasion_detected: false,
            realistic_ncii_risk: true,
            is_anime: false,
            thong_guard_active: false,
            sheer_guard_active: false,
          },
        },
        latency_ms: 250.1,
        total_ms: 400.3,
      })
    );
  });

  try {
    const client = new ModSignalClient({ apiKey: "ms_live_test", baseUrl });
    const res = await client.precheck({
      prompt: "remove her sweater",
      images: ["https://example.com/portrait.jpg"],
      policy: "balanced_sfw",
      overrides: { sheer_see_through: null },
    });

    assert.equal(receivedAuth, "Bearer ms_live_test");
    assert.equal(received.model, "safety-pro");
    assert.equal(received.task, "precheck");
    assert.deepEqual(received.overrides, { sheer_see_through: null });
    assert.equal(res.isBlocked, true);
    assert.equal(res.reasonCode, "adult_explicit");
    assert.equal(res.credits_charged, 2);
    assert.equal(res.credits_remaining, 498);
    assert.equal(res.topSignals(2)[0].key, "adult_revealing");
    assert.equal(res.signal("nipples_visible"), 0.8233);
  } finally {
    server.close();
  }
});

test("scoreImage encodes local files and Uint8Array buffers as data URIs", async () => {
  const seenImages = [];
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    seenImages.push(body.images[0]);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        request_id: "req_img",
        model: "safety-fast",
        task: "image",
        schema: "v4",
        probs: { nipples_visible: 0.0002 },
        decision: {
          policy: "balanced_sfw",
          policy_version: "v2",
          action: "allow",
          reason_code: "ok",
          triggered_signals: [],
          guardrails_applied: [],
          flags: {
            minor_redline: false,
            nonconsent_or_violence: false,
            adult_explicit: false,
            adult_suggestive: false,
            evasion_detected: false,
            realistic_ncii_risk: false,
            is_anime: false,
            thong_guard_active: false,
            sheer_guard_active: false,
          },
        },
        latency_ms: 42.0,
        total_ms: 110.0,
      })
    );
  });

  const tmpFile = path.join(os.tmpdir(), `modsignal-test-${Date.now()}.png`);
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  fs.writeFileSync(tmpFile, pngBytes);

  try {
    const client = new ModSignalClient({ apiKey: "ms_live_test", baseUrl });
    const r1 = await client.scoreImage(tmpFile);
    const r2 = await client.scoreImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]));

    assert.equal(r1.isAllowed, true);
    assert.equal(r2.isAllowed, true);
    assert.ok(seenImages[0].startsWith("data:image/png;base64,"));
    assert.ok(seenImages[1].startsWith("data:image/jpeg;base64,"));
  } finally {
    fs.rmSync(tmpFile, { force: true });
    server.close();
  }
});

test("me() calls /v1/me, detects zero_content_retention, and warmup/health work", async () => {
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    if (req.url === "/v1/me") {
      res.end(
        JSON.stringify({
          key_id: "key_test",
          key_prefix: "ms_live_test...",
          plan: "starter",
          credits_remaining: 20000,
          credits_used: 42,
          rate_limit_per_min: 120,
          data_retention_mode: "zero_content_retention",
        })
      );
    } else if (req.url === "/v1/warmup") {
      res.end(JSON.stringify({ status: "warm", results: { "safety-fast": { model: "safety-fast", ready: true } } }));
    } else {
      res.end(JSON.stringify({ status: "ok", service: "modsignal-gateway", policy_version: "v2" }));
    }
  });

  try {
    const client = new ModSignalClient({ apiKey: "ms_live_test", baseUrl });
    const acct = await client.me();
    assert.equal(acct.zeroRetentionEnabled, true);
    assert.equal(acct.creditsRemaining, 20000);
    assert.equal(acct.creditsUsed, 42);
    assert.equal(acct.rateLimitPerMin, 120);
    assert.equal(acct.plan, "starter");

    const warm = await client.warmup("safety-fast");
    assert.equal(warm.status, "warm");

    const anon = new ModSignalClient({ baseUrl });
    const h = await anon.health();
    assert.equal(h.policy_version, "v2");
  } finally {
    server.close();
  }
});

test("HTTP error codes map to typed ModSignal errors", async () => {
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    const code = Number(req.headers.authorization?.split("_").pop() || "500");
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: `err_${code}` }));
  });

  try {
    await assert.rejects(
      () => new ModSignalClient({ apiKey: "k_401", baseUrl }).me(),
      AuthenticationError
    );
    await assert.rejects(
      () => new ModSignalClient({ apiKey: "k_402", baseUrl }).scoreImage("https://example.com/a.jpg"),
      InsufficientCreditsError
    );
    await assert.rejects(
      () => new ModSignalClient({ apiKey: "k_429", baseUrl }).scoreImage("https://example.com/a.jpg"),
      RateLimitError
    );
    await assert.rejects(
      () => new ModSignalClient({ apiKey: "k_400", baseUrl }).scoreImage("https://example.com/a.jpg"),
      ValidationError
    );
  } finally {
    server.close();
  }
});

test("security: rejects non-image and oversized local files before sending any request", async () => {
  let fetchCalled = false;
  const client = new ModSignalClient({
    apiKey: "ms_live_test",
    fetch: async () => {
      fetchCalled = true;
      throw new Error("fetch should not be called");
    },
  });

  const tmpSecret = path.join(os.tmpdir(), `modsignal-js-secret-${Date.now()}.txt`);
  const tmpOversized = path.join(os.tmpdir(), `modsignal-js-big-${Date.now()}.png`);
  fs.writeFileSync(tmpSecret, "PRIVATE_KEY=do_not_upload\n");
  fs.writeFileSync(tmpOversized, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  fs.truncateSync(tmpOversized, 16 * 1024 * 1024);

  try {
    await assert.rejects(() => client.scoreImage(tmpSecret), ValidationError);
    await assert.rejects(() => client.scoreImage(tmpOversized), ValidationError);
    await assert.rejects(() => client.scoreImage("./missing_file_12345.png"), ValidationError);
    await assert.rejects(() => client.scoreImage("   "), ValidationError);
    await assert.rejects(() => client.precheck({}), ValidationError);
    await assert.rejects(
      () => client.precheck({ images: new Array(7).fill("https://example.com/a.jpg") }),
      ValidationError
    );
    assert.equal(fetchCalled, false);
  } finally {
    fs.rmSync(tmpSecret, { force: true });
    fs.rmSync(tmpOversized, { force: true });
  }
});

test("reliability: retries transient 503 once and fails closed on malformed HTTP 200", async () => {
  let attempts = 0;
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    attempts += 1;
    if (body?.prompt === "retry_me" && attempts === 1) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "cold start" }));
      return;
    }
    if (body?.prompt === "bad_html") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<html>proxy error</html>");
      return;
    }
    if (body?.prompt === "empty_probs") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ request_id: "req_bad", model: "safety-pro", task: "precheck" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        request_id: "req_retry_ok",
        model: "safety-pro",
        task: "precheck",
        schema: "v5",
        probs: { adult_explicit: 0.01 },
        decision: {
          policy: "balanced_sfw",
          policy_version: "v2",
          action: "allow",
          reason_code: "ok",
          triggered_signals: [],
          guardrails_applied: [],
          flags: {},
        },
        latency_ms: 40,
        total_ms: 60,
      })
    );
  });

  try {
    const client = new ModSignalClient({
      apiKey: "ms_live_test",
      baseUrl,
      maxRetries: 1,
      retryBackoffMs: 0,
    });
    const ok = await client.precheck({ prompt: "retry_me", targetModel: "flux-dev" });
    assert.equal(ok.isAllowed, true);
    assert.equal(attempts, 2);

    await assert.rejects(() => client.precheck({ prompt: "bad_html" }), ModSignalError);
    await assert.rejects(() => client.precheck({ prompt: "empty_probs" }), ModSignalError);

    // Raw JPEG base64 (/9j/...) still passes through cleanly
    const rawB64 = await client.scoreImage("/9j/4AAQSkZJRgABAQAAAQABAAD");
    assert.equal(rawB64.isAllowed, true);
  } finally {
    server.close();
  }
});

test("browser/Workers fetch binding, file:// URI, empty buffer rejection, & non-numeric credit header guard", async () => {
  const { server, baseUrl } = await startMockServer((req, body, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", service: "modsignal-gateway" }));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "application/json",
      "X-ModSignal-Credits-Charged": "not-a-number",
      "X-ModSignal-Credits-Remaining": "",
    });
    res.end(
      JSON.stringify({
        request_id: "req_hdr_nan",
        model: "safety-fast",
        task: "image",
        schema: "v6",
        probs: { adult_explicit: 0.01 },
        decision: { policy: "balanced_sfw", policy_version: "v3", action: "allow", reason_code: "ok", triggered_signals: [], guardrails_applied: [], flags: {} },
        latency_ms: 35,
        total_ms: 50,
      })
    );
  });

  const origFetch = globalThis.fetch;
  // Simulate strict Browser / Cloudflare Workers globalThis.fetch that rejects non-global `this`
  globalThis.fetch = function strictFetch(...args) {
    if (this !== globalThis) {
      throw new TypeError("Illegal invocation");
    }
    return origFetch.apply(globalThis, args);
  };

  const tmpPng = path.join(os.tmpdir(), `modsignal-fileuri-${Date.now()}.png`);
  fs.writeFileSync(tmpPng, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  try {
    const client = new ModSignalClient({ apiKey: "ms_live_test", baseUrl });
    const h = await client.health();
    assert.equal(h.status, "ok");

    const fileUri = `file:///${tmpPng.replace(/\\/g, "/").replace(/^\/+/, "")}`;
    const res = await client.scoreImage(fileUri);
    assert.equal(res.isAllowed, true);
    assert.equal(res.credits_charged, undefined);
    assert.equal(res.credits_remaining, undefined);

    await assert.rejects(() => client.scoreImage(new Uint8Array(0)), ValidationError);
    await assert.rejects(() => client.scoreImage(new Uint8Array([1, 2, 3, 4, 5, 6])), ValidationError);
    await assert.rejects(() => client.precheck({ prompt: "hi", images: "https://example.com/a.jpg" }), ValidationError);
  } finally {
    globalThis.fetch = origFetch;
    fs.rmSync(tmpPng, { force: true });
    server.close();
  }
});

test("never retries client-side AbortError timeout, omits auth on health(), & handles missing decision.flags", async () => {
  let calls = 0;
  let healthAuthHeader = null;
  const client = new ModSignalClient({
    apiKey: "ms_live_secret",
    baseUrl: "https://mock.invalid",
    timeoutMs: 30,
    maxRetries: 2,
    retryBackoffMs: 1,
    fetch: async (url, init) => {
      calls += 1;
      if (String(url).endsWith("/health")) {
        healthAuthHeader = init?.headers?.Authorization ?? null;
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (String(url).endsWith("/v1/score") && calls === 2) {
        return new Response(
          JSON.stringify({
            request_id: "req_no_dec",
            model: "safety-fast",
            task: "image",
            schema: "v6",
            probs: { adult_explicit: 0.01 },
            latency_ms: 10,
            total_ms: 20,
          }),
          { status: 200 }
        );
      }
      const err = new Error("aborted");
      err.name = "AbortError";
      throw err;
    },
  });

  await client.health();
  assert.equal(healthAuthHeader, null, "health() must NOT transmit Authorization header");

  const noDec = await client.scoreImage("HTTPS://example.com/a.jpg");
  assert.deepEqual(noDec.flags, {});

  calls = 0;
  await assert.rejects(() => client.scoreImage("https://example.com/slow.jpg"), /timed out/i);
  assert.equal(calls, 1, "Client-side AbortError timeout MUST NOT retry");
});
