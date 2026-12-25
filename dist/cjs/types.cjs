"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_SIGNALS_50 = exports.CONFIGURABLE_EXPOSURE_SIGNALS = exports.POLICY_PRESETS = void 0;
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
/**
 * All 50 calibrated signal keys returned by `safety-pro` `precheck` (`schema: "v5"`).
 * Image and video tasks return the 47 visual signals (`schema: "v4"`, excluding the last 3 prompt/intent signals).
 */
exports.ALL_SIGNALS_50 = [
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
];
