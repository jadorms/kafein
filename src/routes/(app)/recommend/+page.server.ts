import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { db } from '$lib/server/db';
import { images } from '$lib/server/db/schema';
import { evaluateScgPathways, type CvDetection } from '$lib/server/ruleEngine';
import { classifyScg } from '$lib/server/classification';
import { createRecommendation, type SavedResult } from '$lib/server/recommendations';

function parseJsonArray<T>(raw: FormDataEntryValue | null, fallback: T[]): T[] {
	if (typeof raw !== 'string' || !raw.trim()) return fallback;
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? (parsed as T[]) : fallback;
	} catch {
		return fallback;
	}
}

export const actions: Actions = {
	evaluate: async ({ request, locals }) => {
		if (!locals.user) {
			return fail(401, { message: 'Please log in first.' });
		}

		const formData = await request.formData();

		const intendedApp = String(formData.get('intendedApp') ?? 'Explore All Applications');
		const coffeeBlend = String(formData.get('coffeeBlend') ?? 'Arabica');
		const brewingCycles = String(formData.get('brewingCycles') ?? '1 Time');
		const brewingMethod = String(formData.get('brewingMethod') ?? 'Not Indicated');
		const groundSize = String(formData.get('groundSize') ?? 'Medium');
		const moistureCondition = String(formData.get('moistureCondition') ?? 'Dry');
		const amountText = String(formData.get('scgAmount') ?? '').trim();
		const scgAmount = amountText ? Number(amountText) : null;
		const storageDuration = String(formData.get('storageDuration') ?? 'Freshly Collected');
		const processingState = String(formData.get('processingState') ?? 'Raw');
		const dryingCondition = String(formData.get('dryingCondition') ?? 'Not Dried');
		const compostingStatus = String(formData.get('compostingStatus') ?? 'Not Composted');

		const contamination = formData.getAll('contamination').map(String);
		const materials = formData.getAll('materials').map(String);
		const equipment = formData.getAll('equipment').map(String);
		const detections = parseJsonArray<CvDetection>(formData.get('cvDetections'), []);
		const imageDataUrl = String(formData.get('imageDataUrl') ?? '').trim() || null;

		if (amountText && (!Number.isFinite(scgAmount) || (scgAmount ?? 0) <= 0)) {
			return fail(400, {
				message: 'Enter an amount above 0, or leave the amount blank.'
			});
		}
		if (contamination.length === 0) {
			return fail(400, { message: 'Please choose at least one option under Visible mold or debris.' });
		}

		const evaluated = evaluateScgPathways({
			intendedApp,
			coffeeBlend,
			brewingCycles,
			brewingMethod,
			groundSize,
			moistureCondition,
			scgAmount,
			storageDuration,
			processingState,
			dryingCondition,
			compostingStatus,
			contamination,
			materials,
			equipment,
			detections
		});

		const classification = classifyScg({
			moistureCondition,
			dryingCondition,
			processingState,
			compostingStatus,
			contamination,
			detections
		});

		return {
			evaluated: {
				batch: `${coffeeBlend}${scgAmount ? ` · ${scgAmount} g` : ''}`,
				imageDataUrl,
				topRuleId: evaluated.topRuleId,
				matchedRules: evaluated.matchedRules,
				results: evaluated.results,
				classification,
				form: {
					intendedApp,
					coffeeBlend,
					brewingCycles,
					brewingMethod,
					groundSize,
					moistureCondition,
					scgAmount,
					storageDuration,
					processingState,
					dryingCondition,
					compostingStatus,
					contamination,
					materials,
					equipment
				}
			}
		};
	},

	save: async ({ request, locals }) => {
		const user = locals.user;
		if (!user) {
			return fail(401, { saveError: 'Please log in to save.' });
		}

		const formData = await request.formData();
		const batch = String(formData.get('batch') ?? '').trim() || 'SCG Batch';
		const note = String(formData.get('note') ?? '').trim() || null;
		const imageDataUrl = String(formData.get('imageDataUrl') ?? '').trim();
		const formJson = String(formData.get('formJson') ?? '{}');
		const resultsJson = String(formData.get('resultsJson') ?? '[]');

		let parsedForm: Record<string, unknown> = {};
		let parsedResults: SavedResult[] = [];
		try {
			parsedForm = JSON.parse(formJson);
			parsedResults = JSON.parse(resultsJson);
		} catch {
			return fail(400, { saveError: 'The recommendation could not be saved. Please try again.' });
		}

		if (parsedResults.length === 0) {
			return fail(400, { saveError: 'There are no results to save. Please get a recommendation first.' });
		}

		const detections = parseJsonArray<CvDetection>(formData.get('cvDetections'), []);
		const classification = classifyScg({
			moistureCondition:
				typeof parsedForm.moistureCondition === 'string'
					? parsedForm.moistureCondition
					: undefined,
			dryingCondition:
				typeof parsedForm.dryingCondition === 'string' ? parsedForm.dryingCondition : undefined,
			processingState:
				typeof parsedForm.processingState === 'string'
					? parsedForm.processingState
					: undefined,
			compostingStatus:
				typeof parsedForm.compostingStatus === 'string'
					? parsedForm.compostingStatus
					: undefined,
			contamination: Array.isArray(parsedForm.contamination)
				? parsedForm.contamination.map(String)
				: [],
			detections
		});

		// Save thumbnail image to `images` table if present
		let imageId: string | null = null;
		const dataUrlMatch = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
		if (dataUrlMatch) {
			const mimeType = dataUrlMatch[1];
			const [insertedImage] = await db
				.insert(images)
				.values({
					userId: user.id,
					mimeType,
					data: imageDataUrl
				})
				.returning({ id: images.id });

			imageId = insertedImage?.id ?? null;
		}

		const created = await createRecommendation(user.id, {
			batch,
			note,
			imageId,
			form: parsedForm,
			results: parsedResults,
			classification
		});

		const shouldRedirect = formData.get('redirectToHistory') === 'true';
		if (shouldRedirect) {
			throw redirect(303, '/history');
		}

		return { savedId: created.id };
	}
};