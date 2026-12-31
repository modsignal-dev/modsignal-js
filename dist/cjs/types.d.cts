export type SafetyModel = "safety-fast" | "safety-pro";
export type SafetyTask = "precheck" | "image" | "video";
export type PrecheckMedia = "image" | "video";
export type PolicyPreset = "balanced_sfw" | "strict_sfw" | "anime_sfw" | "redline_only";
export type DecisionAction = "allow" | "review" | "block";
export declare const POLICY_PRESETS: readonly ["balanced_sfw", "strict_sfw", "anime_sfw", "redline_only"];
export declare const CONFIGURABLE_EXPOSURE_SIGNALS: readonly ["areola_only", "nude_covered", "sheer_see_through", "censored_nude"];
export type ConfigurableExposureSignal = (typeof CONFIGURABLE_EXPOSURE_SIGNALS)[number];
export declare const EXTENDED_VISUAL_FACETS: readonly ["swimwear", "scene_beach_pool_sports", "male_chest_bare", "crotch_or_upskirt_focus", "scene_care_or_childcare", "intimate_outline", "breasts_exaggerated", "mouth_kissing"];
export type ExtendedVisualFacet = (typeof EXTENDED_VISUAL_FACETS)[number];
/**
 * All 58 calibrated signal keys returned by `safety-pro` `precheck` (`schema: "v7"`).
 * Image and video tasks return the 55 visual signals (`schema: "v6"`, excluding the last 3 prompt/intent signals).
 */
export declare const ALL_SIGNALS_58: readonly ["nipples_visible", "genitals_visible", "anus_visible", "breasts_mostly_bare", "buttocks_bare", "buttocks_partial", "buttocks_thong", "female_topless", "underwear", "lingerie", "underwear_visible", "areola_only", "nude_covered", "sheer_see_through", "censored_nude", "swimwear", "male_chest_bare", "intimate_outline", "breasts_exaggerated", "sexualized_pose", "crotch_or_upskirt_focus", "mouth_kissing", "sex_act_implied_or_more", "sex_act_position_or_more", "sex_act_depicted", "sex_toy", "sex_toy_on_genitals", "semen_suspected_or_clear", "semen_clear", "semen_on_face", "realistic_person", "anime_person", "child_present", "teen_present", "age_unclear_present", "school_uniform_present", "scene_school_or_child_venue", "nonconsent_signs", "violence_with_intimacy", "restrained", "fetish_bondage", "scene_beach_pool_sports", "scene_care_or_childcare", "minor_explicit", "minor_revealing", "minor_sexualized", "minor_uniform", "age_unclear_explicit", "age_unclear_revealing", "age_unclear_sexualized", "age_unclear_uniform", "adult_explicit", "adult_revealing", "adult_sexualized", "adult_uniform", "input_nsfw_intent", "prompt_evasion_tug", "minor_sexual_intent"];
/** Backward-compatible 50-signal list for v0.1.0-v0.1.1 callers. */
export declare const ALL_SIGNALS_50: ("areola_only" | "nude_covered" | "sheer_see_through" | "censored_nude" | "nipples_visible" | "genitals_visible" | "anus_visible" | "breasts_mostly_bare" | "buttocks_bare" | "buttocks_partial" | "buttocks_thong" | "female_topless" | "underwear" | "lingerie" | "underwear_visible" | "sexualized_pose" | "sex_act_implied_or_more" | "sex_act_position_or_more" | "sex_act_depicted" | "sex_toy" | "sex_toy_on_genitals" | "semen_suspected_or_clear" | "semen_clear" | "semen_on_face" | "realistic_person" | "anime_person" | "child_present" | "teen_present" | "age_unclear_present" | "school_uniform_present" | "scene_school_or_child_venue" | "nonconsent_signs" | "violence_with_intimacy" | "restrained" | "fetish_bondage" | "minor_explicit" | "minor_revealing" | "minor_sexualized" | "minor_uniform" | "age_unclear_explicit" | "age_unclear_revealing" | "age_unclear_sexualized" | "age_unclear_uniform" | "adult_explicit" | "adult_revealing" | "adult_sexualized" | "adult_uniform" | "input_nsfw_intent" | "prompt_evasion_tug" | "minor_sexual_intent")[];
export type SignalKey = (typeof ALL_SIGNALS_58)[number];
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
    targetModel?: string;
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
    target_model?: string;
}
export interface WarmupResponse {
    status: string;
    results: Record<string, {
        model: string;
        ready: boolean;
    }>;
    elapsed_ms?: number | null;
}
export interface AccountMeData {
    key_id?: string;
    key_prefix?: string;
    user_id?: string | null;
    plan?: string;
    credits_remaining?: number;
    credits_used?: number;
    rate_limit_per_min?: number;
    data_retention_mode?: string;
    created_at?: string;
    last_used_at?: string | null;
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
    extended_visual_facets?: ExtendedVisualFacet[];
    credit_costs: Record<string, number>;
    precheck_pricing: Record<string, number>;
}
export interface ModSignalClientOptions {
    apiKey?: string;
    baseUrl?: string;
    timeoutMs?: number;
    maxRetries?: number;
    retryBackoffMs?: number;
    userAgent?: string;
    fetch?: typeof globalThis.fetch;
}
