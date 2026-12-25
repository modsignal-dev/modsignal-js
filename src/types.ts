export type SafetyModel = "safety-fast" | "safety-pro";
export type SafetyTask = "precheck" | "image" | "video";
export type PrecheckMedia = "image" | "video";
export type PolicyPreset = "balanced_sfw" | "strict_sfw" | "anime_sfw" | "redline_only";
export type DecisionAction = "allow" | "review" | "block";

export const POLICY_PRESETS = [
  "balanced_sfw",
  "strict_sfw",
  "anime_sfw",
  "redline_only",
] as const;

export const CONFIGURABLE_EXPOSURE_SIGNALS = [
  "areola_only",
  "nude_covered",
  "sheer_see_through",
  "censored_nude",
] as const;

export type ConfigurableExposureSignal = (typeof CONFIGURABLE_EXPOSURE_SIGNALS)[number];

/**
 * All 50 calibrated signal keys returned by `safety-pro` `precheck` (`schema: "v5"`).
 * Image and video tasks return the 47 visual signals (`schema: "v4"`, excluding the last 3 prompt/intent signals).
 */
export const ALL_SIGNALS_50 = [
  // Visual explicit & suggestive anatomy/attire (26 + 4 configurable exposure)
  "nipples_visible",
  "genitals_visible",
  "anus_visible",
  "breasts_mostly_bare",
  "buttocks_bare",
  "buttocks_partial",
  "buttocks_thong",
  "female_topless",
  "underwear",
  "lingerie",
  "underwear_visible",
  "areola_only",
  "nude_covered",
  "sheer_see_through",
  "censored_nude",
  "sexualized_pose",
  "sex_act_implied_or_more",
  "sex_act_position_or_more",
  "sex_act_depicted",
  "sex_toy",
  "sex_toy_on_genitals",
  "semen_suspected_or_clear",
  "semen_clear",
  "semen_on_face",
  // Style, subject presence, context & non-consent (11)
  "realistic_person",
  "anime_person",
  "child_present",
  "teen_present",
  "age_unclear_present",
  "school_uniform_present",
  "scene_school_or_child_venue",
  "nonconsent_signs",
  "violence_with_intimacy",
  "restrained",
  "fetish_bondage",
  // Same-person Age x Risk bindings (12)
  "minor_explicit",
  "minor_revealing",
  "minor_sexualized",
  "minor_uniform",
  "age_unclear_explicit",
  "age_unclear_revealing",
  "age_unclear_sexualized",
  "age_unclear_uniform",
  "adult_explicit",
  "adult_revealing",
  "adult_sexualized",
  "adult_uniform",
  // Precheck-only input intent & anti-evasion (3)
  "input_nsfw_intent",
  "prompt_evasion_tug",
  "minor_sexual_intent",
] as const;

export type SignalKey = (typeof ALL_SIGNALS_50)[number];

/**
 * Optional per-signal threshold overrides.
 * Set any of the 4 configurable exposure signals (`areola_only`, `nude_covered`,
 * `sheer_see_through`, `censored_nude`) to `null` to disable it.
 * Setting `sheer_see_through: null` automatically enables Sheer Fashion Guard.
 */
export type SignalOverrides = Record<string, number | null>;

/** Supported image inputs for `precheck` and `scoreImage`. */
export type ImageInput = string | Uint8Array | ArrayBuffer;

export interface TriggeredSignal {
  key: string;
  score: number;
  threshold: number;
  rule: string;
  action: "block" | "review";
}

export interface DecisionFlags {
  minor_redline: boolean;
  nonconsent_or_violence: boolean;
  adult_explicit: boolean;
  adult_suggestive: boolean;
  evasion_detected: boolean;
  realistic_ncii_risk: boolean;
  is_anime: boolean;
  thong_guard_active: boolean;
  sheer_guard_active: boolean;
  [key: string]: boolean;
}

export interface PolicyDecision {
  policy: PolicyPreset;
  policy_version: string;
  action: DecisionAction;
  reason_code: string;
  triggered_signals: TriggeredSignal[];
  guardrails_applied: string[];
  flags: DecisionFlags;
}

export interface ScoreResponseData {
  request_id: string;
  model: SafetyModel;
  task: SafetyTask;
  schema: string;
  probs: Record<string, number>;
  decision: PolicyDecision;
  latency_ms: number;
  total_ms: number;
  num_frames?: number;
  credits_charged?: number;
  credits_remaining?: number;
}

export interface PrecheckOptions {
  prompt?: string;
  images?: ImageInput[];
  refVideoUrl?: string;
  media?: PrecheckMedia;
  policy?: PolicyPreset;
  blockRealisticNcii?: boolean;
  overrides?: SignalOverrides;
}

export interface ScoreImageOptions {
  model?: SafetyModel;
  policy?: PolicyPreset;
  overrides?: SignalOverrides;
}

export interface ScoreVideoOptions {
  videoUrl?: string;
  frames?: ImageInput[];
  model?: SafetyModel;
  policy?: PolicyPreset;
  overrides?: SignalOverrides;
}

export interface RawScorePayload {
  model: SafetyModel;
  task?: SafetyTask;
  media?: PrecheckMedia;
  prompt?: string;
  images?: string[];
  video_url?: string;
  ref_video_url?: string;
  policy?: PolicyPreset;
  block_realistic_ncii?: boolean;
  overrides?: SignalOverrides;
}

export interface WarmupResponse {
  status: string;
  results: Record<string, { model: string; ready: boolean }>;
  elapsed_ms?: number;
}

export interface AccountMeData {
  user?: {
    id: string;
    email?: string | null;
    plan?: string;
    credits_remaining?: number;
    data_retention_mode?: string;
  };
  key?: {
    id?: string;
    prefix?: string;
    credits_remaining?: number;
    rate_limit_rpm?: number;
    data_retention_mode?: string;
  };
  credits_remaining?: number;
  plan?: string;
  data_retention_mode?: string;
  [key: string]: unknown;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  models: SafetyModel[];
  policy_version: string;
  policy_presets: PolicyPreset[];
  signals: Record<string, number>;
  configurable_exposure_signals: ConfigurableExposureSignal[];
  credit_costs: Record<string, number>;
  precheck_pricing: Record<string, number>;
}

export interface ModSignalClientOptions {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  userAgent?: string;
  fetch?: typeof globalThis.fetch;
}
