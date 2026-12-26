import {
  AuthenticationError,
  InsufficientCreditsError,
  ModSignalError,
  RateLimitError,
  ValidationError,
} from "./errors.js";
import type {
  AccountMeData,
  DecisionAction,
  DecisionFlags,
  HealthResponse,
  ImageInput,
  ModSignalClientOptions,
  PolicyDecision,
  PrecheckOptions,
  RawScorePayload,
  SafetyModel,
  SafetyTask,
  ScoreImageOptions,
  ScoreResponseData,
  ScoreVideoOptions,
  WarmupResponse,
} from "./types.js";

const DEFAULT_BASE_URL = "https://api.modsignal.dev";
const DEFAULT_TIMEOUT_MS = 60_000;
const SDK_USER_AGENT = "modsignal-js/0.1.0";
const MAX_LOCAL_IMAGE_BYTES = 15 * 1024 * 1024;

function detectImageMime(bytes: Uint8Array): string | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

function guessMimeType(bytes: Uint8Array, fallbackPath?: string): string {
  const detected = detectImageMime(bytes);
  if (detected) return detected;
  if (fallbackPath) {
    const lower = fallbackPath.toLowerCase();
    if (lower.endsWith(".png")) return "image/png";
    if (lower.endsWith(".webp")) return "image/webp";
    if (lower.endsWith(".gif")) return "image/gif";
  }
  return "image/jpeg";
}

function uint8ToBase64(bytes: Uint8Array): string {
  // Prefer Node Buffer when available; fall back to standard btoa for Edge/Worker runtimes
  const maybeBuffer = (globalThis as { Buffer?: { from(b: Uint8Array): { toString(enc: string): string } } }).Buffer;
  if (maybeBuffer) {
    return maybeBuffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

type NodeProcessLike = {
  versions?: { node?: string };
  env?: Record<string, string | undefined>;
};

type NodeFsLike = {
  existsSync(p: string): boolean;
  statSync(p: string): { isFile(): boolean; size: number };
  openSync(p: string, flags: string): number;
  readSync(fd: number, buffer: Uint8Array, offset: number, length: number, position: number | null): number;
  closeSync(fd: number): void;
  readFileSync(p: string): Uint8Array;
};

function getNodeProcess(): NodeProcessLike | undefined {
  return (globalThis as { process?: NodeProcessLike }).process;
}

async function tryReadLocalFile(filePath: string): Promise<{ bytes: Uint8Array; mime: string } | null> {
  if (!getNodeProcess()?.versions?.node) return null;
  const fsModuleId = "node:fs";
  const fs = (await import(/* @vite-ignore */ fsModuleId)) as NodeFsLike;
  if (!fs.existsSync(filePath)) return null;
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) return null;

  if (stat.size === 0) {
    throw new ValidationError("Local image file is empty.");
  }
  if (stat.size > MAX_LOCAL_IMAGE_BYTES) {
    throw new ValidationError("Local image file exceeds the 15 MB limit.");
  }

  const header = new Uint8Array(12);
  let bytesRead = 0;
  const fd = fs.openSync(filePath, "r");
  try {
    bytesRead = fs.readSync(fd, header, 0, header.length, 0);
  } finally {
    fs.closeSync(fd);
  }

  const mime = detectImageMime(header.subarray(0, bytesRead));
  if (!mime) {
    throw new ValidationError(
      "Unsupported local file: only JPEG, PNG, WebP, and GIF images are allowed."
    );
  }

  const raw = fs.readFileSync(filePath);
  return {
    bytes: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
    mime,
  };
}

async function normalizeImageInput(input: ImageInput): Promise<string> {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("data:")
    ) {
      return trimmed;
    }
    const localFile = await tryReadLocalFile(trimmed);
    if (localFile) {
      return `data:${localFile.mime};base64,${uint8ToBase64(localFile.bytes)}`;
    }
    // Otherwise pass through as raw base64 string
    return trimmed;
  }

  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  const mime = guessMimeType(bytes);
  return `data:${mime};base64,${uint8ToBase64(bytes)}`;
}

export class ScoreResult implements ScoreResponseData {
  public readonly request_id: string;
  public readonly model: SafetyModel;
  public readonly task: SafetyTask;
  public readonly schema: string;
  public readonly probs: Record<string, number>;
  public readonly decision: PolicyDecision;
  public readonly latency_ms: number;
  public readonly total_ms: number;
  public readonly num_frames?: number;
  public readonly credits_charged?: number;
  public readonly credits_remaining?: number;

  constructor(data: ScoreResponseData) {
    this.request_id = data.request_id;
    this.model = data.model;
    this.task = data.task;
    this.schema = data.schema;
    this.probs = data.probs ?? {};
    this.decision = data.decision;
    this.latency_ms = data.latency_ms;
    this.total_ms = data.total_ms;
    this.num_frames = data.num_frames;
    this.credits_charged = data.credits_charged;
    this.credits_remaining = data.credits_remaining;
  }

  get action(): DecisionAction {
    return this.decision?.action ?? "allow";
  }

  get reasonCode(): string {
    return this.decision?.reason_code ?? "ok";
  }

  get isBlocked(): boolean {
    return this.action === "block";
  }

  get needsReview(): boolean {
    return this.action === "review";
  }

  get isAllowed(): boolean {
    return this.action === "allow";
  }

  get flags(): DecisionFlags {
    return this.decision?.flags;
  }

  get guardrailsApplied(): string[] {
    return this.decision?.guardrails_applied ?? [];
  }

  /** Return the top `n` highest-scoring signals sorted descending. */
  topSignals(n = 5): Array<{ key: string; score: number }> {
    return Object.entries(this.probs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([key, score]) => ({ key, score }));
  }

  /** Retrieve a single signal score, defaulting to 0 if absent. */
  signal(key: string): number {
    return this.probs[key] ?? 0;
  }
}

export class AccountInfo {
  public readonly raw: AccountMeData;
  public readonly keyId?: string;
  public readonly keyPrefix?: string;
  public readonly creditsRemaining: number;
  public readonly creditsUsed: number;
  public readonly plan: string;
  public readonly dataRetentionMode: string;
  public readonly rateLimitPerMin?: number;

  constructor(data: AccountMeData) {
    this.raw = data;
    this.keyId = data.key_id;
    this.keyPrefix = data.key_prefix;
    this.creditsRemaining = data.credits_remaining ?? 0;
    this.creditsUsed = data.credits_used ?? 0;
    this.plan = data.plan ?? "free";
    this.dataRetentionMode = data.data_retention_mode ?? "standard_30d_anonymized";
    this.rateLimitPerMin = data.rate_limit_per_min;
  }

  get zeroRetentionEnabled(): boolean {
    return this.dataRetentionMode === "zero_content_retention";
  }
}

export class ModSignalClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(options: ModSignalClientOptions = {}) {
    const env = getNodeProcess()?.env;
    const envKey = env?.MODSIGNAL_API_KEY;
    const envBase = env?.MODSIGNAL_BASE_URL;

    this.apiKey = (options.apiKey ?? envKey ?? "").trim();
    this.baseUrl = (options.baseUrl ?? envBase ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.userAgent = options.userAgent ?? SDK_USER_AGENT;
    this.fetchImpl = options.fetch ?? globalThis.fetch;

    if (typeof this.fetchImpl !== "function") {
      throw new ModSignalError("Global fetch is unavailable; pass a custom `fetch` implementation.");
    }
  }

  private async request<T>(
    method: "GET" | "POST",
    path: string,
    options: { body?: unknown; requireAuth?: boolean } = {}
  ): Promise<{ data: T; headers: Headers }> {
    const requireAuth = options.requireAuth ?? true;
    if (requireAuth && !this.apiKey) {
      throw new AuthenticationError(
        "Missing ModSignal API key. Pass `{ apiKey }` or set MODSIGNAL_API_KEY."
      );
    }

    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": this.userAgent,
    };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const resp = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      const requestId = resp.headers.get("x-modsignal-request-id") ?? undefined;
      const text = await resp.text();
      let parsed: unknown = {};
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = { detail: text };
        }
      }

      if (!resp.ok) {
        const detail =
          typeof parsed === "object" && parsed !== null && "detail" in parsed
            ? String((parsed as { detail: unknown }).detail)
            : `HTTP ${resp.status}`;
        const errOpts = { statusCode: resp.status, requestId, body: parsed };
        if (resp.status === 401 || resp.status === 403) {
          throw new AuthenticationError(detail, errOpts);
        }
        if (resp.status === 402) {
          throw new InsufficientCreditsError(detail, errOpts);
        }
        if (resp.status === 429) {
          throw new RateLimitError(detail, errOpts);
        }
        if (resp.status === 400 || resp.status === 422) {
          throw new ValidationError(detail, errOpts);
        }
        throw new ModSignalError(detail, errOpts);
      }

      return { data: parsed as T, headers: resp.headers };
    } catch (err) {
      if (err instanceof ModSignalError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new ModSignalError(`Request timed out after ${this.timeoutMs}ms`);
      }
      throw new ModSignalError(err instanceof Error ? err.message : String(err));
    } finally {
      clearTimeout(timer);
    }
  }

  /** Low-level `POST /v1/score` call. */
  async score(payload: RawScorePayload): Promise<ScoreResult> {
    const { data, headers } = await this.request<ScoreResponseData>("POST", "/v1/score", {
      body: payload,
      requireAuth: true,
    });
    const charged = headers.get("x-modsignal-credits-charged");
    const remaining = headers.get("x-modsignal-credits-remaining");
    return new ScoreResult({
      ...data,
      credits_charged: charged !== null ? Number(charged) : data.credits_charged,
      credits_remaining: remaining !== null ? Number(remaining) : data.credits_remaining,
    });
  }

  /**
   * Cross-modal pre-generation safety check (`safety-pro`, `task: "precheck"`, 50 signals).
   * Evaluates a prompt jointly with up to 6 reference images and/or a reference MP4 URL before GPU runs.
   */
  async precheck(options: PrecheckOptions): Promise<ScoreResult> {
    const normalizedImages = options.images
      ? await Promise.all(options.images.map(normalizeImageInput))
      : undefined;

    const payload: RawScorePayload = {
      model: "safety-pro",
      task: "precheck",
      media: options.media ?? "image",
      policy: options.policy ?? "balanced_sfw",
    };
    if (options.prompt !== undefined) payload.prompt = options.prompt;
    if (normalizedImages && normalizedImages.length > 0) payload.images = normalizedImages;
    if (options.refVideoUrl !== undefined) payload.ref_video_url = options.refVideoUrl;
    if (options.blockRealisticNcii !== undefined) {
      payload.block_realistic_ncii = options.blockRealisticNcii;
    }
    if (options.overrides !== undefined) payload.overrides = options.overrides;

    return this.score(payload);
  }

  /**
   * Screen a finished image across 47 calibrated visual signals (`schema: "v4"`).
   * Defaults to `safety-fast` (~35-65ms warm, 1 credit); pass `{ model: "safety-pro" }` for grey-zone review.
   */
  async scoreImage(image: ImageInput, options: ScoreImageOptions = {}): Promise<ScoreResult> {
    const normalized = await normalizeImageInput(image);
    const payload: RawScorePayload = {
      model: options.model ?? "safety-fast",
      task: "image",
      images: [normalized],
      policy: options.policy ?? "balanced_sfw",
    };
    if (options.overrides !== undefined) payload.overrides = options.overrides;
    return this.score(payload);
  }

  /**
   * Screen a finished MP4 video (auto-sampled 6 frames at 2fps) or custom sampled frame images across 47 signals.
   */
  async scoreVideo(options: ScoreVideoOptions): Promise<ScoreResult> {
    const payload: RawScorePayload = {
      model: options.model ?? "safety-fast",
      task: "video",
      policy: options.policy ?? "balanced_sfw",
    };
    if (options.videoUrl !== undefined) {
      payload.video_url = options.videoUrl;
    } else if (options.frames && options.frames.length > 0) {
      payload.images = await Promise.all(options.frames.map(normalizeImageInput));
    } else {
      throw new ValidationError("Provide either `videoUrl` or non-empty `frames` to scoreVideo().");
    }
    if (options.overrides !== undefined) payload.overrides = options.overrides;
    return this.score(payload);
  }

  /** Pre-warm GPU containers (`0` credits charged). */
  async warmup(model: "all" | SafetyModel = "all"): Promise<WarmupResponse> {
    const { data } = await this.request<WarmupResponse>("POST", "/v1/warmup", {
      body: { model },
      requireAuth: true,
    });
    return data;
  }

  /** Inspect remaining credits, active plan, rate limits, and `zeroRetentionEnabled` status (`GET /v1/me`). */
  async me(): Promise<AccountInfo> {
    const { data } = await this.request<AccountMeData>("GET", "/v1/me", {
      requireAuth: true,
    });
    return new AccountInfo(data);
  }

  /** Public gateway health check (no API key required). */
  async health(): Promise<HealthResponse> {
    const { data } = await this.request<HealthResponse>("GET", "/health", {
      requireAuth: false,
    });
    return data;
  }
}
