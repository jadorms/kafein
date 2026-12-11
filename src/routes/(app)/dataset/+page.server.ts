import { fail } from '@sveltejs/kit';
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';

import { db } from '$lib/server/db';
import { images, recommendations } from '$lib/server/db/schema';
import { requireAdmin } from '$lib/server/guards';

const LABELS = ['Wet SCG', 'Dry SCG', 'Mold'] as const;
const SPLITS = ['train', 'validation', 'test'] as const;

type DatasetLabel = (typeof LABELS)[number];
type DatasetSplit = (typeof SPLITS)[number];

function isLabel(value: string): value is DatasetLabel {
	return (LABELS as readonly string[]).includes(value);
}

function isSplit(value: string): value is DatasetSplit {
	return (SPLITS as readonly string[]).includes(value);
}

function escapeCsvCell(value: unknown): string {
	let str = value == null ? '' : String(value);
	if (/^[=+\-@\t\r]/.test(str)) {
		str = `'${str}`;
	}
	if (/[",\n\r]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

function toCsv(headers: string[], rows: unknown[][]): string {
	return [headers.join(','), ...rows.map((row) => row.map(escapeCsvCell).join(','))].join('\r\n');
}

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.user);

	const rows = await db
		.select({
			id: images.id,
			userId: images.userId,
			mimeType: images.mimeType,
			dataLength: sql<number>`length(${images.data})`,
			datasetLabel: images.datasetLabel,
			datasetSplit: images.datasetSplit,
			createdAt: images.createdAt
		})
		.from(images)
		.orderBy(desc(images.createdAt));

	// Pull the latest SCG classification per image so admins can accept it as a label.
	const classified = await db
		.select({
			imageId: recommendations.imageId,
			classification: recommendations.classification,
			confidence: recommendations.classificationConfidence,
			createdAt: recommendations.createdAt
		})
		.from(recommendations)
		.where(and(isNotNull(recommendations.imageId), isNotNull(recommendations.classification)))
		.orderBy(desc(recommendations.createdAt));

	const suggestionByImage = new Map<
		string,
		{ label: string; confidence: number | null }
	>();
	for (const row of classified) {
		if (!row.imageId || suggestionByImage.has(row.imageId)) continue;
		if (!row.classification || !isLabel(row.classification)) continue;
		suggestionByImage.set(row.imageId, {
			label: row.classification,
			confidence: row.confidence ?? null
		});
	}

	const items = rows.map((row) => ({
		id: row.id,
		userId: row.userId,
		mimeType: row.mimeType,
		sizeBytes: Math.round((Number(row.dataLength) * 3) / 4),
		label: row.datasetLabel && isLabel(row.datasetLabel) ? row.datasetLabel : null,
		split: row.datasetSplit && isSplit(row.datasetSplit) ? row.datasetSplit : null,
		createdAt: row.createdAt,
		suggestion: suggestionByImage.get(row.id) ?? null,
		url: `/api/images/${row.id}`
	}));

	const byLabel: Record<string, number> = {};
	for (const label of LABELS) {
		byLabel[label] = items.filter((item) => item.label === label).length;
	}

	return {
		items,
		totals: {
			images: items.length,
			labeled: items.filter((item) => item.label).length,
			unlabeled: items.filter((item) => !item.label).length,
			withSuggestion: items.filter((item) => !item.label && item.suggestion).length,
			byLabel
		}
	};
};

export const actions: Actions = {
	setMeta: async ({ locals, request }) => {
		requireAdmin(locals.user);

		const data = await request.formData();
		const imageId = String(data.get('imageId') ?? '');
		const label = String(data.get('label') ?? '').trim();
		const split = String(data.get('split') ?? '').trim();

		if (!imageId) {
			return fail(400, { intent: 'setMeta', error: 'Select an image to update.' });
		}
		if (label && !isLabel(label)) {
			return fail(400, { intent: 'setMeta', error: 'Choose a valid SCG label.' });
		}
		if (split && !isSplit(split)) {
			return fail(400, { intent: 'setMeta', error: 'Choose a valid dataset split.' });
		}

		const [image] = await db
			.select({ id: images.id })
			.from(images)
			.where(eq(images.id, imageId))
			.limit(1);

		if (!image) {
			return fail(404, { intent: 'setMeta', error: 'That image no longer exists.' });
		}

		await db
			.update(images)
			.set({
				datasetLabel: label || null,
				datasetSplit: split || null
			})
			.where(eq(images.id, imageId));

		return {
			intent: 'setMeta',
			success: label
				? `Saved “${label}”${split ? ` in the ${split} split` : ''}.`
				: 'Removed this image from the dataset.'
		};
	},

	exportManifest: async ({ locals, request }) => {
		requireAdmin(locals.user);

		const data = await request.formData();
		const format = String(data.get('format') ?? 'csv');
		const labeledOnly = String(data.get('labeledOnly') ?? 'true') !== 'false';

		const rows = await db
			.select({
				id: images.id,
				mimeType: images.mimeType,
				datasetLabel: images.datasetLabel,
				datasetSplit: images.datasetSplit,
				createdAt: images.createdAt
			})
			.from(images)
			.where(labeledOnly ? isNotNull(images.datasetLabel) : sql`1 = 1`)
			.orderBy(desc(images.createdAt));

		const records = rows.map((row) => ({
			id: row.id,
			file: `${row.id}.${(row.mimeType.split('/')[1] ?? 'jpg').replace('jpeg', 'jpg')}`,
			label: row.datasetLabel && isLabel(row.datasetLabel) ? row.datasetLabel : '',
			split: row.datasetSplit && isSplit(row.datasetSplit) ? row.datasetSplit : 'unassigned',
			mimeType: row.mimeType,
			createdAt: row.createdAt
		}));

		const stamp = new Date().toISOString().slice(0, 10);

		if (format === 'json') {
			return {
				intent: 'export',
				filename: `kafein-dataset-${stamp}.json`,
				mimeType: 'application/json;charset=utf-8',
				content: JSON.stringify({ exportedAt: new Date().toISOString(), records }, null, 2),
				success: `Prepared JSON manifest with ${records.length} image(s).`
			};
		}

		const csv = toCsv(
			['id', 'file', 'label', 'split', 'mimeType', 'createdAt'],
			records.map((record) => [
				record.id,
				record.file,
				record.label,
				record.split,
				record.mimeType,
				record.createdAt
			])
		);

		return {
			intent: 'export',
			filename: `kafein-dataset-${stamp}.csv`,
			mimeType: 'text/csv;charset=utf-8',
			content: csv,
			success: `Prepared CSV manifest with ${records.length} image(s).`
		};
	}
};
