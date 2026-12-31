import type { AccountMeData, DecisionAction, DecisionFlags, HealthResponse, ImageInput, ModSignalClientOptions, PolicyDecision, PrecheckOptions, RawScorePayload, SafetyModel, SafetyTask, ScoreImageOptions, ScoreResponseData, ScoreVideoOptions, WarmupResponse } from "./types.cjs";
export declare class ScoreResult implements ScoreResponseData {
    readonly request_id: string;
    readonly model: SafetyModel;
    readonly task: SafetyTask;
    readonly schema: string;
    readonly probs: Record<string, number>;
    readonly decision: PolicyDecision;
    readonly latency_ms: number;
    readonly total_ms: number;
    readonly num_frames?: number;
    readonly credits_charged?: number;
    readonly credits_remaining?: number;
    constructor(data: ScoreResponseData);
    get action(): DecisionAction;
    get reasonCode(): string;
    get isBlocked(): boolean;
    get needsReview(): boolean;
    get isAllowed(): boolean;
    get flags(): DecisionFlags;
    get guardrailsApplied(): string[];
    /** Return the top `n` highest-scoring signals sorted descending. */
    topSignals(n?: number): Array<{
        key: string;
        score: number;
    }>;
    /** Retrieve a single signal score, defaulting to 0 if absent. */
    signal(key: string): number;
}
export declare class AccountInfo {
    readonly raw: AccountMeData;
    readonly keyId?: string;
    readonly keyPrefix?: string;
    readonly creditsRemaining: number;
    readonly creditsUsed: number;
    readonly plan: string;
    readonly dataRetentionMode: string;
    readonly rateLimitPerMin?: number;
    constructor(data: AccountMeData);
    get zeroRetentionEnabled(): boolean;
}
export declare class ModSignalClient {
    private readonly apiKey;
    private readonly baseUrl;
    private readonly timeoutMs;
    private readonly maxRetries;
    private readonly retryBackoffMs;
    private readonly userAgent;
    private readonly fetchImpl;
    constructor(options?: ModSignalClientOptions);
    private request;
    /** Low-level `POST /v1/score` call. */
    score(payload: RawScorePayload): Promise<ScoreResult>;
    /**
     * Cross-modal pre-generation safety check (`safety-pro`, `task: "precheck"`, 58 signals).
     * Evaluates a prompt jointly with up to 6 reference images and/or a reference MP4 URL before GPU runs.
     */
    precheck(options?: PrecheckOptions): Promise<ScoreResult>;
    /**
     * Screen a finished image across 55 calibrated visual signals (`schema: "v6"`).
     * Defaults to `safety-fast` (~32-65ms warm, 1 credit); pass `{ model: "safety-pro" }` for grey-zone review.
     */
    scoreImage(image: ImageInput, options?: ScoreImageOptions): Promise<ScoreResult>;
    /**
     * Screen a finished MP4 video (auto-sampled 6 frames at 2fps) or custom sampled frame images across 55 signals.
     */
    scoreVideo(options?: ScoreVideoOptions): Promise<ScoreResult>;
    /** Pre-warm GPU containers (`0` credits charged). */
    warmup(model?: "all" | SafetyModel): Promise<WarmupResponse>;
    /** Inspect remaining credits, active plan, rate limits, and `zeroRetentionEnabled` status (`GET /v1/me`). */
    me(): Promise<AccountInfo>;
    /** Public gateway health check (no API key required). */
    health(): Promise<HealthResponse>;
}
