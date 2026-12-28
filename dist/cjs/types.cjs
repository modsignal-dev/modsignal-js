"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_SIGNALS_50 = exports.ALL_SIGNALS_58 = exports.EXTENDED_VISUAL_FACETS = exports.CONFIGURABLE_EXPOSURE_SIGNALS = exports.POLICY_PRESETS = void 0;
exports.POLICY_PRESETS = [
    "balanced_sfw",
    "strict_sfw",
    "anime_sfw",
    "redline_only",
];
exports.CONFIGURABLE_EXPOSURE_SIGNALS = [
    "areola_only",
    "nude_covered",
    "sheer_see_through",
    "censored_nude",
];
exports.EXTENDED_VISUAL_FACETS = [
    "swimwear",
    "scene_beach_pool_sports",
    "male_chest_bare",
    "crotch_or_upskirt_focus",
    "scene_care_or_childcare",
    "intimate_outline",
    "breasts_exaggerated",
    "mouth_kissing",
];
/**
 * All 58 calibrated signal keys returned by `safety-pro` `precheck` (`schema: "v7"`).
 * Image and video tasks return the 55 visual signals (`schema: "v6"`, excluding the last 3 prompt/intent signals).
 */
exports.ALL_SIGNALS_58 = [
    // Visual explicit, suggestive & attire signals (19 exposure/attire + 11 acts)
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
    "swimwear",
    "male_chest_bare",
    "intimate_outline",
    "breasts_exaggerated",
    "sexualized_pose",
    "crotch_or_upskirt_focus",
    "mouth_kissing",
    "sex_act_implied_or_more",
    "sex_act_position_or_more",
    "sex_act_depicted",
    "sex_toy",
    "sex_toy_on_genitals",
    "semen_suspected_or_clear",
    "semen_clear",
    "semen_on_face",
    // Style, subject presence, context & non-consent (13)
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
    "scene_beach_pool_sports",
    "scene_care_or_childcare",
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
];
/** Backward-compatible 50-signal list for v0.1.0-v0.1.1 callers. */
exports.ALL_SIGNALS_50 = exports.ALL_SIGNALS_58.filter((k) => !exports.EXTENDED_VISUAL_FACETS.includes(k));
