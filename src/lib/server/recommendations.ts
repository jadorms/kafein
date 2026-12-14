import { and, desc, eq } from 'drizzle-orm';

import { formatDate } from '$lib/functions/formatters/formatDate';
import { db } from '$lib/server/db';
import { images, recommendations } from '$lib/server/db/schema';

export type SavedUsage = {
	/** What the grounds are used for, in plain language. */
	purpose: string;
	/** Practical step-by-step usage instructions. */
	steps: string[];
	/** One important safety or quality note. */
	caution?: string;
};

export type SavedResult = {
	id: string;
	title: string;
	score: number;
	level: 'High' | 'Moderate' | 'Low';
	isInfo?: boolean;
	predictionLabel?: string;
	predictionValue?: string;
	matchedConditions?: string[];
	recipe?: string;
	supporting?: string[];
	limiting?: string[];
	remediation?: string;
	citation?: string;
	usage?: SavedUsage;
	[k: string]: unknown;
};

export type SavedForm = {
	intendedApp?: string;
	coffeeBlend?: string;
	brewingCycles?: string;
	brewingMethod?: string;
	groundSize?: string;
	moistureCondition?: string;
	scgAmount?: string | number;
	storageDuration?: string;
	processingState?: string;
	dryingCondition?: string;
	compostingStatus?: string;
	contamination?: string[];
	materials?: string[];
	equipment?: string[];
	/** Options that were pre-filled by photo analysis, stored as `group:option`. */
	autoFilled?: string[];
	image?: string | null;
	[k: string]: unknown;
};

export type SavedClassification = {
	label: string;
	confidence: number;
	source: string;
};

export type CreateRecommendationInput = {
	batch: string;
	note?: string | null;
	imageId?: string | null;
	form: Record<string, unknown>;
	results: SavedResult[];
	classification?: SavedClassification | null;
};

export type RecommendationRecord = {
	id: string;
	batch: string;
	note: string | null;
	start: string;
	createdAt: string;
	imageUrl: string | null;
	form: SavedForm;
	results: SavedResult[];
	top: { title: string; score: number; level: string } | null;
	classification: SavedClassification | null;
};

function parseJson<T>(value: string, fallback: T): T {
	try {
		return JSON.parse(value) as T;
	} catch {
		return fallback;
	}
}

function pickTop(results: SavedResult[]) {
	const top = results.find((result) => !result.isInfo) ?? results[0];
	if (!top) return null;

	const ruleId = typeof top.ruleId === 'string' ? top.ruleId : String(top.id ?? '');
	const matchedConditions = Array.isArray(top.matchedConditions)
		? top.matchedConditions.map(String)
		: [];

	return {
		title: String(top.title ?? 'Recommendation'),
		score: Number(top.score ?? 0),
		level: String(top.level ?? ''),
		ruleId: ruleId || null,
		matchedConditions
	};
}

export function formatRecommendationRecord(row: typeof recommendations.$inferSelect): RecommendationRecord {
	const results = parseJson<SavedResult[]>(row.resultsJson, []);

	return {
		id: row.id,
		batch: row.batch,
		note: row.note,
		start: formatDate(new Date(row.createdAt)),
		createdAt: row.createdAt,
		imageUrl: row.imageId ? `/api/images/${row.imageId}` : null,
		form: parseJson<SavedForm>(row.formJson, {}),
		results,
		top: pickTop(results),
		classification: row.classification
			? {
					label: row.classification,
					confidence: Number(row.classificationConfidence ?? 0),
					source: String(row.classificationSource ?? 'form-estimate')
				}
			: null
	};
}

export function newRecommendationId(): string {
	const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
	return `REC-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

export async function createRecommendation(
	userId: string,
	input: CreateRecommendationInput
): Promise<RecommendationRecord> {
	const id = newRecommendationId();
	const top = pickTop(input.results);

	const row: typeof recommendations.$inferInsert = {
		id,
		userId,
		imageId: input.imageId ?? null,
		batch: input.batch,
		note: input.note ?? null,
		topTitle: top?.title ?? null,
		topScore: top ? Math.round(top.score) : null,
		topLevel: top?.level ?? null,
		topRuleId: top?.ruleId ?? null,
		matchedRulesJson: JSON.stringify(top?.matchedConditions ?? []),
		classification: input.classification?.label ?? null,
		classificationConfidence: input.classification
			? Math.round(input.classification.confidence * 100) / 100
			: null,
		classificationSource: input.classification?.source ?? null,
		formJson: JSON.stringify(input.form),
		resultsJson: JSON.stringify(input.results)
	};

	await db.insert(recommendations).values(row);

	const created = await getRecommendation(userId, id);
	if (!created) throw new Error('The recommendation could not be saved.');
	return created;
}

export async function getRecommendation(
	userId: string,
	id: string
): Promise<RecommendationRecord | null> {
	const [row] = await db
		.select()
		.from(recommendations)
		.where(and(eq(recommendations.id, id), eq(recommendations.userId, userId)))
		.limit(1);

	return row ? formatRecommendationRecord(row) : null;
}

export async function listRecommendations(userId: string): Promise<RecommendationRecord[]> {
	const rows = await db
		.select()
		.from(recommendations)
		.where(eq(recommendations.userId, userId))
		.orderBy(desc(recommendations.createdAt));

	return rows.map(formatRecommendationRecord);
}

export async function listRecentRecommendations(
	userId: string,
	limit = 5
): Promise<RecommendationRecord[]> {
	const rows = await db
		.select()
		.from(recommendations)
		.where(eq(recommendations.userId, userId))
		.orderBy(desc(recommendations.createdAt))
		.limit(limit);

	return rows.map(formatRecommendationRecord);
}

export async function deleteRecommendation(userId: string, id: string): Promise<boolean> {
	const [row] = await db
		.select({ id: recommendations.id, imageId: recommendations.imageId })
		.from(recommendations)
		.where(and(eq(recommendations.id, id), eq(recommendations.userId, userId)))
		.limit(1);

	if (!row) return false;

	await db.delete(recommendations).where(eq(recommendations.id, id));

	if (row.imageId) {
		const [stillInUse] = await db
			.select({ id: recommendations.id })
			.from(recommendations)
			.where(eq(recommendations.imageId, row.imageId))
			.limit(1);

		if (!stillInUse) {
			await db
				.delete(images)
				.where(and(eq(images.id, row.imageId), eq(images.userId, userId)));
		}
	}

	return true;
}

export async function isImageOwnedByUser(userId: string, imageId: string): Promise<boolean> {
	const [row] = await db
		.select({ id: images.id })
		.from(images)
		.where(and(eq(images.id, imageId), eq(images.userId, userId)))
		.limit(1);

	return Boolean(row);
}
