import type { SavedResult } from './recommendations';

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
	scgAmount: number;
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

function levelFromScore(score: number): 'High' | 'Moderate' | 'Low' {
	if (score >= 75) return 'High';
	if (score >= 45) return 'Moderate';
	return 'Low';
}

export function evaluateScgPathways(input: PathwayRuleInput): RuleEvaluationOutput {
	const amount = Math.max(1, Number(input.scgAmount) || 0);
	const topDetection = [...input.detections].sort((a, b) => b.confidence - a.confidence)[0];
	const topLabel = topDetection?.label.toLowerCase() ?? '';
	const topConf = topDetection?.confidence ?? 0;

	const hasMold =
		input.contamination.includes('Mold') || (topLabel.includes('mold') && topConf >= 0.4);
	const hasForeign =
		input.contamination.includes('Foreign Materials') ||
		(topLabel.includes('foreign') && topConf >= 0.4);
	const isDry =
		input.moistureCondition === 'Dry' ||
		input.dryingCondition !== 'Not Dried' ||
		(topLabel.includes('dry') && topConf >= 0.4);
	const isWetOrDamp =
		input.moistureCondition === 'Wet' ||
		input.moistureCondition === 'Damp' ||
		topLabel.includes('wet') ||
		topLabel.includes('damp');
	const isComposted =
		input.compostingStatus === 'Fully Composted' || input.processingState === 'Composted';
	const isActivelyComposting =
		input.compostingStatus === 'Currently Composting' || input.compostingStatus === 'Composting';
	const hasSoilBulking =
		input.materials.includes('Soil') ||
		input.materials.includes('Peat Moss') ||
		input.materials.includes('Manure') ||
		input.materials.includes('Sawdust');

	const matchedRules: string[] = [];
	const pathways: SavedResult[] = [];

	// =========================================================
	// compost and soild amendment recommendation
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
			limiting.push('Foreign materials detected; must be sieved out before composting or soil mixing.');
			remediation = 'Manually sort and sieve out non-organic debris before adding to compost.';
		} else if (isComposted && hasSoilBulking) {
			ruleId = 'COMP_R2_FULLY_COMPOSTED_BLENDED';
			score = 92;
			supporting.push('Fully composted SCG has stabilized C:N ratio and reduced caffeine/tannins.');
			supporting.push('Bulking materials (soil, manure, peat moss, or sawdust) are available for immediate blending.');
		} else if (isComposted) {
			ruleId = 'COMP_R2B_FULLY_COMPOSTED';
			score = 84;
			supporting.push('Fully composted SCG is safe for soil incorporation without nitrogen lock-up.');
			limiting.push('Mix with topsoil or peat moss (10–20% SCG ratio) for best aeration.');
		} else if (isActivelyComposting || hasSoilBulking) {
			ruleId = 'COMP_R3_ACTIVE_COMPOST_READY';
			score = 68;
			supporting.push('Moisture and organic matter support microbial breakdown in active compost piles.');
			limiting.push('Raw SCG still contains residual polyphenols; finish curing before planting sensitive crops.');
			remediation = 'Turn compost pile weekly for 4–6 weeks until dark, earthy, and crumbly.';
		} else {
			score = 48;
			limiting.push('Raw, uncomposted SCG lacks carbon-rich bulking materials (sawdust, dry leaves, soil).');
			remediation = 'Combine with 3–4 parts brown carbon material and compost for 4–6 weeks before soil use.';
		}

		if (hasMold) {
			supporting.push('Minor surface mold is acceptable in hot aerobic composting (unlike indoor use).');
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Compost & Soil Amendment',
			title: 'Compost & Soil Amendment',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [ruleId, `composting=${input.compostingStatus}`, `moisture=${input.moistureCondition}`],
			predictionLabel: 'Compost Readiness & Soil Safety',
			predictionValue: isComposted ? 'Ready for Soil Incorporation' : 'Requires 4–6 Weeks Curing',
			recipe: isComposted
				? `Blend ${amount}g of composted SCG with ${amount * 4}g of garden soil or peat moss (20% SCG ratio).`
				: `Layer ${amount}g of raw SCG with ${amount * 3}g of sawdust/dry leaves and ${amount}g of soil or manure.`,
			supporting,
			limiting,
			remediation,
			citation: 'Pérez-Burillo et al. (2022); Angeloni et al. (2024)'
		});
	}

	// =========================================================
	// Bio based dessicant recommendation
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
			limiting.push('Mold or foreign contaminants disqualify SCG from enclosed desiccant/adsorbent sachets.');
			remediation = 'Discard moldy grounds; only clean, freshly dried SCG should be used as an adsorbent.';
		} else if (isWetOrDamp && input.dryingCondition === 'Not Dried') {
			ruleId = 'ADS_R2_MOIST_NEEDS_DRYING';
			score = 32;
			limiting.push(`Grounds are currently ${input.moistureCondition} (${input.dryingCondition}); pores are saturated with water.`);
			remediation = input.equipment.includes('Oven')
				? 'Oven-dry at 105°C for 2–3 hours until loose and crumbly before sealing in sachets.'
				: 'Spread thinly on a tray to air-dry completely (or dehydrate) before packing.';
		} else if (isDry && !isComposted) {
			ruleId = 'ADS_R3_DRY_READY_ADSORBENT';
			score = 90;
			supporting.push('Low moisture and uncomposted porous carbon structure maximize water vapor and odor adsorption.');
			if (input.groundSize === 'Fine' || input.groundSize === 'Medium') {
				supporting.push(`${input.groundSize} particle size offers high surface area for moisture capture.`);
			}
		} else {
			ruleId = 'ADS_R4_MODERATE_CONDITION';
			score = 52;
			limiting.push('Composted or partially dried grounds have reduced pore capacity compared to freshly dried SCG.');
			remediation = 'Ensure grounds are bone-dry before sealing in breathable pouches.';
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Adsorbent Applications',
			title: 'Adsorbent Applications (Desiccant & Odor)',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [ruleId, `moisture=${input.moistureCondition}`, `drying=${input.dryingCondition}`],
			predictionLabel: 'Adsorbent Readiness Status',
			predictionValue: score >= 75 ? 'Ready for Breathable Pouches' : 'Drying Required Before Sealing',
			recipe: `Pack ${amount}g of bone-dry SCG into breathable non-woven pouches (${Math.max(1, Math.floor(amount / 25))} sachets × 25g each).`,
			supporting,
			limiting,
			remediation,
			citation: 'Moussa et al. (2022)'
		});
	}

	// =========================================================
	// gardening recommendation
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
			limiting.push('Visible mold or foreign debris can harm potted plants and garden beds.');
			remediation = 'Remove debris and hot-compost the batch instead of applying directly around plants.';
		} else if (isComposted) {
			ruleId = 'GARD_R2_COMPOSTED_GARDEN_READY';
			score = 88;
			supporting.push('Composted SCG improves soil water retention and tilth without inhibiting seed germination.');
			if (hasSoilBulking) {
				supporting.push('Can be mixed directly with available soil or peat moss for potting beds.');
			}
		} else if (input.brewingCycles !== '1 Time' && hasSoilBulking) {
			ruleId = 'GARD_R3_WASHED_DILUTED_GARDEN';
			score = 66;
			supporting.push(`Multiple brewing cycles (${input.brewingCycles}) reduced residual caffeine levels.`);
			supporting.push('Mixing with soil/peat moss buffers acidity around acid-loving garden plants.');
			limiting.push('Apply as a thin top-dressing (<1 cm) to prevent hydrophobic crusting.');
		} else {
			ruleId = 'GARD_R4_RAW_CAUTION_GARDEN';
			score = 42;
			limiting.push('Fresh single-brew uncomposted SCG retains caffeine and chlorogenic acids that can stunt seedlings.');
			limiting.push('Fine wet grounds can compact and block water infiltration if applied thickly.');
			remediation = 'Dilute to ≤10% by volume with garden soil or compost first; avoid germinating seeds.';
		}

		matchedRules.push(ruleId);
		pathways.push({
			id: 'Gardening',
			title: 'Gardening (Mulch & Potting Mix)',
			score,
			level: levelFromScore(score),
			ruleId,
			matchedConditions: [ruleId, `cycles=${input.brewingCycles}`, `composting=${input.compostingStatus}`],
			predictionLabel: 'Direct Garden Application Fit',
			predictionValue: isComposted ? 'Safe for Beds & Pots (20% Mix)' : 'Thin Top-Dress Only (≤10% Mix)',
			recipe: isComposted
				? `Mix ${amount}g of composted SCG with ${amount * 4}g of potting soil for acid-loving plants.`
				: `Spread ${amount}g thinly (under 1 cm) and scratch into ${amount * 9}g of topsoil away from seedlings.`,
			supporting,
			limiting,
			remediation,
			citation: 'Hardgrove & Livesley (2016); Cervera-Mata et al. (2021)'
		});
	}

	// Sort of recommendation with scores unless modified by the intended application field.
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