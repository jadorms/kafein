/**
 * Rule-based thresholds used across the recommendation engine.
 *
 * Keeping these in one place makes the behaviour easy to audit, explain in the
 * user guide, and tune without hunting through the scoring code.
 */

/** Score cut-offs for the three suitability bands. */
export const SUITABILITY_BANDS = {
	/** Scores at or above this value are "High". */
	highMin: 75,
	/** Scores at or above this value (but below highMin) are "Moderate". */
	moderateMin: 45
} as const;

/** Confidence cut-offs for photo-model signals (0..1). */
export const DETECTION_THRESHOLDS = {
	/** A detected class must reach this confidence to be used at all. */
	minClassConfidence: 0.35,
	/** A detected class must reach this confidence to affect scoring. */
	signalConfidence: 0.4
} as const;

/** Confidence values used when the class comes from the entered details. */
export const FORM_ESTIMATE_CONFIDENCE = {
	mold: 0.9,
	wet: 0.8,
	slightlyMoist: 0.65,
	dry: 0.75,
	fallbackDry: 0.5
} as const;

/** How the SCG amount is handled when the user leaves it blank. */
export const AMOUNT_DEFAULTS = {
	/** Recipes are scaled to this amount when no weight is entered. */
	fallbackGrams: 250,
	/** Smallest accepted weight, in grams. */
	minGrams: 1
} as const;

export type SuitabilityLevel = 'High' | 'Moderate' | 'Low';

/** Convert a numeric score (0..100) into its suitability band. */
export function levelFromScore(score: number): SuitabilityLevel {
	if (score >= SUITABILITY_BANDS.highMin) return 'High';
	if (score >= SUITABILITY_BANDS.moderateMin) return 'Moderate';
	return 'Low';
}

/** Human-readable range for each suitability band. */
export const SUITABILITY_BAND_LABELS: Record<SuitabilityLevel, string> = {
	High: `${SUITABILITY_BANDS.highMin}% and above`,
	Moderate: `${SUITABILITY_BANDS.moderateMin}% to ${SUITABILITY_BANDS.highMin - 1}%`,
	Low: `Below ${SUITABILITY_BANDS.moderateMin}%`
};
