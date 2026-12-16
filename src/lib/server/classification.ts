/**
 * SCG image classification.
 *
 * The project trains its computer-vision model on three classes:
 *   - Wet SCG
 *   - Dry SCG
 *   - Mold
 *
 * When a photo model is configured (CV_SERVICE_URL) the detections/classes are
 * used directly. When it is not available we fall back to the batch details the
 * user entered, and clearly mark the result as an estimate.
 */

import {
	DETECTION_THRESHOLDS,
	FORM_ESTIMATE_CONFIDENCE
} from '$lib/recommend/thresholds';

export const SCG_CLASS_LABELS = ['Wet SCG', 'Dry SCG', 'Mold'] as const;

export type ScgClassLabel = (typeof SCG_CLASS_LABELS)[number];

export type ScgClassSource = 'photo-model' | 'form-estimate' | 'combined';

export type ScgDetectionInput = {
	label: string;
	confidence: number;
};

export type ScgClassification = {
	label: ScgClassLabel;
	confidence: number; // 0..1
	source: ScgClassSource;
	reasons: string[];
};

export type ScgClassificationInput = {
	moistureCondition?: string;
	dryingCondition?: string;
	processingState?: string;
	compostingStatus?: string;
	contamination?: string[];
	detections?: ScgDetectionInput[];
};

const MOLD_RE = /mold|mould|fung|mildew/;
const WET_RE = /(^|[^a-z])(wet|damp|dampish|moist|moisture|soaked|soggy)([^a-z]|$)/;
const DRY_RE = /(^|[^a-z])(dry|dried|desiccat|dehydrat)([^a-z]|$)/;

function clamp01(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.max(0, Math.min(1, value));
}

type ClassScore = {
	score: number;
	labels: string[];
};

function scoreDetections(detections: ScgDetectionInput[]): Record<ScgClassLabel, ClassScore> {
	const scores: Record<ScgClassLabel, ClassScore> = {
		'Wet SCG': { score: 0, labels: [] },
		'Dry SCG': { score: 0, labels: [] },
		Mold: { score: 0, labels: [] }
	};

	for (const detection of detections) {
		const label = String(detection.label ?? '').trim();
		if (!label) continue;

		const lower = label.toLowerCase();
		const confidence = clamp01(Number(detection.confidence));

		let key: ScgClassLabel | null = null;
		if (MOLD_RE.test(lower)) key = 'Mold';
		else if (WET_RE.test(lower)) key = 'Wet SCG';
		else if (DRY_RE.test(lower)) key = 'Dry SCG';

		if (!key) continue;

		if (confidence >= scores[key].score) {
			scores[key].score = confidence;
			scores[key].labels.unshift(label);
		} else {
			scores[key].labels.push(label);
		}
	}

	return scores;
}

/**
 * Classify using only the photo model output. Returns null when the model did
 * not produce a confident wet/dry/mold class.
 */
export function classifyFromDetections(
	detections: ScgDetectionInput[],
	minConfidence = DETECTION_THRESHOLDS.minClassConfidence
): ScgClassification | null {
	if (detections.length === 0) return null;

	const scores = scoreDetections(detections);
	const ranked = (Object.entries(scores) as [ScgClassLabel, ClassScore][]).sort(
		(a, b) => b[1].score - a[1].score
	);
	const [label, best] = ranked[0];

	if (best.score < minConfidence) return null;

	return {
		label,
		confidence: best.score,
		source: 'photo-model',
		reasons: [
			`The photo check found “${best.labels[0] ?? label}” and is ${Math.round(best.score * 100)}% sure.`
		]
	};
}

function classifyFromForm(input: ScgClassificationInput): ScgClassification {
	const moisture = String(input.moistureCondition ?? '').toLowerCase();
	const drying = String(input.dryingCondition ?? '').toLowerCase();
	const contamination = (input.contamination ?? []).map((value) => String(value).toLowerCase());

	if (contamination.some((value) => value.includes('mold'))) {
		return {
			label: 'Mold',
			confidence: FORM_ESTIMATE_CONFIDENCE.mold,
			source: 'form-estimate',
			reasons: ['Mold was ticked under Visible mold or debris.']
		};
	}

	if (/\b(wet|damp|moist|soaked|soggy)\b/.test(moisture)) {
		const confidence = moisture.includes('slightly')
			? FORM_ESTIMATE_CONFIDENCE.slightlyMoist
			: FORM_ESTIMATE_CONFIDENCE.wet;
		return {
			label: 'Wet SCG',
			confidence,
			source: 'form-estimate',
			reasons: [`The moisture condition you chose is “${input.moistureCondition}”.`]
		};
	}

	if (/\b(dry|dried)\b/.test(moisture) || (drying && !drying.includes('not dried'))) {
		return {
			label: 'Dry SCG',
			confidence: FORM_ESTIMATE_CONFIDENCE.dry,
			source: 'form-estimate',
			reasons: ['The moisture and drying details describe dry grounds.']
		};
	}

	return {
		label: 'Dry SCG',
		confidence: FORM_ESTIMATE_CONFIDENCE.fallbackDry,
		source: 'form-estimate',
		reasons: ['No clear wet, dry or mold answer was given, so dry grounds were assumed.']
	};
}

/**
 * Combine the photo model (when available) with the batch details. The photo
 * model wins when it is confident; otherwise we use the form estimate. When
 * both agree the confidence is boosted and the result is marked as combined.
 */
export function classifyScg(input: ScgClassificationInput): ScgClassification {
	const model = classifyFromDetections(input.detections ?? []);
	const form = classifyFromForm(input);

	if (model && model.label === form.label) {
		return {
			label: model.label,
			confidence: clamp01(Math.min(0.99, model.confidence + 0.1)),
			source: 'combined',
			reasons: [...model.reasons, ...form.reasons]
		};
	}

	if (model) {
		return {
			...model,
			reasons: [...model.reasons, `The batch details alone suggest ${form.label}.`]
		};
	}

	return form;
}

export function isScgClassLabel(value: unknown): value is ScgClassLabel {
	return typeof value === 'string' && (SCG_CLASS_LABELS as readonly string[]).includes(value);
}
