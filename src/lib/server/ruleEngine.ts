import type { SavedResult } from './recommendations';
import {
	AMOUNT_DEFAULTS,
	DETECTION_THRESHOLDS,
	SUITABILITY_BANDS,
	levelFromScore
} from '$lib/recommend/thresholds';

export type CvDetection = {
	label: string;
	confidence: number;
};

export type PathwayRuleInput = {
	intendedApp: string;
	coffeeBlend: string;
	brewingCycles: string;
	brewingMethod: string;
	groundSize: string;
	moistureCondition: string;
	/** Optional. When missing, recipes are scaled to a typical batch. */
	scgAmount?: number | null;
	storageDuration: string;
	processingState: string;
	dryingCondition: string;
	compostingStatus: string;
	contamination: string[];
	materials: string[];
	equipment: string[];
	detections: CvDetection[];
};

export type RuleEvaluationOutput = {
	topRuleId: string;
	matchedRules: string[];
	results: SavedResult[];
};

export function evaluateScgPathways(input: PathwayRuleInput): RuleEvaluationOutput {
	const rawAmount = Number(input.scgAmount);
	const hasAmount = Number.isFinite(rawAmount) && rawAmount >= AMOUNT_DEFAULTS.minGrams;
	const amount = hasAmount ? Math.round(rawAmount) : AMOUNT_DEFAULTS.fallbackGrams;

	const topDetection = [...input.detections].sort((a, b) => b.confidence - a.confidence)[0];
	const topLabel = topDetection?.label.toLowerCase() ?? '';
	const topConf = topDetection?.confidence ?? 0;
	const confident = topConf >= DETECTION_THRESHOLDS.signalConfidence;

	const hasMold =
		input.contamination.includes('Mold') || (topLabel.includes('mold') && confident);
	const hasForeign =
		input.contamination.includes('Foreign Materials') ||
		(topLabel.includes('foreign') && confident);
	const isDry =
		input.moistureCondition === 'Dry' ||
		input.dryingCondition !== 'Not Dried' ||
		(topLabel.includes('dry') && confident);
	const isWetOrDamp =
		input.moistureCondition === 'Wet' ||
		input.moistureCondition === 'Damp' ||
		(topLabel.includes('wet') && confident) ||
		(topLabel.includes('damp') && confident);
	const isComposted =
		input.compostingStatus === 'Fully Composted' || input.processingState === 'Composted';
	const isActivelyComposting =
		input.compostingStatus === 'Currently Composting' || input.compostingStatus === 'Composting';
	const hasSoilBulking =
		input.materials.includes('Soil') ||
		input.materials.includes('Peat Moss') ||
		input.materials.includes('Manure') ||
		input.materials.includes('Sawdust');

	// Plain-language batch size used in recipes and usage steps.
	const batch = (verb: string, rest: string) =>
		hasAmount
			? `${verb} ${amount} g ${rest}`
			: `${verb} ${amount} g ${rest} (a typical batch size)`;

	const matchedRules: string[] = [];
	const pathways: SavedResult[] = [];

	// =========================================================
	// Compost and soil amendment recommendation
	// =========================================================
	{
		let ruleId = 'COMP_R3_RAW_NEEDS_CURING';
		let score = 55;
		const supporting: string[] = [];
		const limiting: string[] = [];
		let remediation: string | undefined;

		if (hasForeign) {
			ruleId = 'COMP_R1_FOREIGN_CONTAMINATION';
			score = 20;
			limiting.push('Plastic, paper or other debris was found. It has to be removed before composting.');
			remediation = 'Pick out and sieve away anything that is not coffee grounds or plant material.';
		} else if (isComposted && hasSoilBulking) {
			ruleId = 'COMP_R2_FULLY_COMPOSTED_BLENDED';
			score = 92;
			supporting.push('The grounds are already composted, so they are safe to add to soil.');
			supporting.push('You have soil, manure or another dry material ready to mix in.');
		} else if (isComposted) {
			ruleId = 'COMP_R2B_FULLY_COMPOSTED';
			score = 84;
			supporting.push('The grounds are already composted, so they will not take nitrogen from the soil.');
			limiting.push('Mix in some soil or dry leaves so the compost stays loose and airy.');
		} else if (isActivelyComposting || hasSoilBulking) {
			ruleId = 'COMP_R3_ACTIVE_COMPOST_READY';
			score = 68;
			supporting.push('The grounds are already composting, or you have dry material to mix in.');
			limiting.push('Fresh grounds still need time to break down before they go near young plants.');
			remediation = 'Turn the pile every week for 4–6 weeks, until it is dark, loose and smells earthy.';
		} else {
			score = 48;
			limiting.push('Fresh grounds need dry, carbon-rich material to break down properly.');
			remediation =
				'Mix in 3–4 parts dry leaves or sawdust for every part of grounds, then compost for 4–6 weeks.';
		}

		if (hasMold) {
			supporting.push('A little surface mold is usually fine in a hot compost pile, but not for indoor use.');
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Compost & Soil Amendment',
			title: 'Compost & Soil Improvement',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [
				ruleId,
				`composting=${input.compostingStatus}`,
				`moisture=${input.moistureCondition}`
			],
			predictionLabel: 'What this means',
			predictionValue: isComposted
				? 'Ready to mix into soil'
				: 'Needs 4–6 weeks of composting first',
			recipe: isComposted
				? batch('Mix', 'of finished compost with 4 times as much garden soil or potting mix.')
				: batch('Mix', 'with 3 times as much dry leaves or sawdust, plus an equal amount of soil.'),
			supporting,
			limiting,
			remediation,
			usage: {
				purpose: 'Turn the grounds into compost or a soil improver for gardens and potted plants.',
				steps: isComposted
					? [
							`Mix ${amount} g of composted grounds with ${amount * 4} g of garden soil or potting mix.`,
							'Spread the mix around trees, shrubs or garden beds.',
							'Water lightly so the soil settles.'
						]
					: [
							`Mix ${amount} g of grounds with ${amount * 3} g of dry leaves or sawdust.`,
							'Add the same amount of soil or finished compost and dampen the pile.',
							'Turn the pile every week for 4–6 weeks before using it.'
						],
				caution: 'Keep fresh, uncomposted grounds away from seedlings and newly planted roots.'
			},
			citation: 'Pérez-Burillo et al. (2022); Angeloni et al. (2024)'
		});
	}

	// =========================================================
	// Desiccant and odour absorber recommendation
	// =========================================================
	{
		let ruleId = 'ADS_R4_FALLBACK_CHECK';
		let score = 30;
		const supporting: string[] = [];
		const limiting: string[] = [];
		let remediation: string | undefined;

		if (hasMold || hasForeign) {
			ruleId = 'ADS_R1_CONTAMINATED_UNSUITABLE';
			score = 15;
			limiting.push('Mold or debris makes the grounds unsuitable for pouches used near food, clothes or rooms.');
			remediation = 'Throw away moldy grounds. Use only clean grounds that have been fully dried.';
		} else if (isWetOrDamp && input.dryingCondition === 'Not Dried') {
			ruleId = 'ADS_R2_MOIST_NEEDS_DRYING';
			score = 32;
			limiting.push(
				`The grounds are still ${input.moistureCondition.toLowerCase()}, so they cannot soak up more moisture yet.`
			);
			remediation = input.equipment.includes('Oven')
				? 'Dry them in an oven at about 105°C for 2–3 hours, until they are loose and crumbly.'
				: 'Spread them thinly on a tray and let them air-dry completely before bagging them.';
		} else if (isDry && !isComposted) {
			ruleId = 'ADS_R3_DRY_READY_ADSORBENT';
			score = 90;
			supporting.push('Dry grounds are full of tiny pores that soak up moisture and smells.');
			if (input.groundSize === 'Fine' || input.groundSize === 'Medium') {
				supporting.push('The smaller grind gives more surface area, so it works faster.');
			}
		} else {
			ruleId = 'ADS_R4_MODERATE_CONDITION';
			score = 52;
			limiting.push('Composted or partly dried grounds hold less moisture than freshly dried grounds.');
			remediation = 'Make sure the grounds are completely dry before sealing them in pouches.';
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Adsorbent Applications',
			title: 'Moisture & Smell Absorber',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [
				ruleId,
				`moisture=${input.moistureCondition}`,
				`drying=${input.dryingCondition}`
			],
			predictionLabel: 'What this means',
			predictionValue:
				score >= SUITABILITY_BANDS.highMin
					? 'Ready for breathable pouches'
					: 'Dry the grounds before bagging them',
			recipe: batch('Fill', 'of dry grounds into breathable pouches, about 25 g per pouch.'),
			supporting,
			limiting,
			remediation,
			usage: {
				purpose: 'Use dry grounds as a natural moisture and smell absorber in small spaces.',
				steps: [
					`Fill breathable bags with about 25 g each (${Math.max(1, Math.floor(amount / 25))} bags for ${amount} g).`,
					'Put the bags in shoes, cupboards, drawers or the fridge.',
					'Replace them every 3–4 weeks, or sooner if they feel damp.'
				],
				caution: 'Use only clean, fully dry grounds. Never use moldy grounds in pouches.'
			},
			citation: 'Moussa et al. (2022)'
		});
	}

	// =========================================================
	// Gardening recommendation
	// =========================================================
	{
		let ruleId = 'GARD_R3_DILUTED_MULCH';
		let score = 50;
		const supporting: string[] = [];
		const limiting: string[] = [];
		let remediation: string | undefined;

		if (hasMold || hasForeign) {
			ruleId = 'GARD_R1_CONTAMINATED_HOLD';
			score = 18;
			limiting.push('Mold or debris can harm potted plants and garden beds.');
			remediation = 'Remove the debris and compost the batch instead of putting it straight on plants.';
		} else if (isComposted) {
			ruleId = 'GARD_R2_COMPOSTED_GARDEN_READY';
			score = 88;
			supporting.push('Composted grounds hold water in the soil and help seeds sprout normally.');
			if (hasSoilBulking) {
				supporting.push('They can be mixed straight into the soil or potting mix you already have.');
			}
		} else if (input.brewingCycles !== '1 Time' && hasSoilBulking) {
			ruleId = 'GARD_R3_WASHED_DILUTED_GARDEN';
			score = 66;
			supporting.push(`Brewing the grounds ${input.brewingCycles.toLowerCase()} washed out much of the caffeine.`);
			supporting.push('Mixing them with soil or peat moss softens their effect on plants.');
			limiting.push('Use only a thin layer (under 1 cm) so the soil does not dry out on top.');
		} else {
			ruleId = 'GARD_R4_RAW_CAUTION_GARDEN';
			score = 42;
			limiting.push('Fresh grounds from a single brew still contain caffeine that can slow seedling growth.');
			limiting.push('Wet, fine grounds can pack down and stop water from reaching the roots.');
			remediation = 'Mix them with at least 9 parts garden soil first, and keep them away from seeds.';
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Gardening',
			title: 'Gardening (Mulch & Potting Mix)',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [
				ruleId,
				`cycles=${input.brewingCycles}`,
				`composting=${input.compostingStatus}`
			],
			predictionLabel: 'What this means',
			predictionValue: isComposted
				? 'Safe to mix into garden soil'
				: 'Use only as a thin top layer',
			recipe: isComposted
				? batch('Mix', 'of composted grounds with 4 times as much potting soil.')
				: batch('Spread', 'thinly (under 1 cm) and rake it into the topsoil.'),
			supporting,
			limiting,
			remediation,
			usage: {
				purpose: 'Use the grounds as mulch or as part of a potting mix around garden plants.',
				steps: isComposted
					? [
							`Mix ${amount} g of composted grounds with ${amount * 4} g of potting soil.`,
							'Use the mix for acid-loving plants such as hydrangeas, blueberries or ferns.',
							'Water after planting and keep the mix slightly damp.'
						]
					: [
							`Spread ${amount} g in a layer under 1 cm thick around established plants.`,
							'Keep the layer a few centimetres away from stems and seedlings.',
							'Rake it lightly into the topsoil and water it in.'
						],
				caution: 'Do not pile fresh grounds around stems or mix them into seed trays.'
			},
			citation: 'Hardgrove & Livesley (2016); Cervera-Mata et al. (2021)'
		});
	}

	// Sort recommendations by score, but keep the user's intended use first.
	const ranked = [...pathways].sort((a, b) => {
		if (input.intendedApp && input.intendedApp !== 'Explore All Applications') {
			if (a.id === input.intendedApp) return -1;
			if (b.id === input.intendedApp) return 1;
		}
		return b.score - a.score;
	});

	const top = ranked[0];
	return {
		topRuleId: String(top?.ruleId ?? ''),
		matchedRules,
		results: ranked
	};
}
