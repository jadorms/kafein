import type { PageServerLoad } from './$types';
import { and, desc, eq, sql } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { images, recommendations } from '$lib/server/db/schema';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = locals.user!.id;

	const rows = await db
		.select({
			id: images.id,
			mimeType: images.mimeType,
			createdAt: images.createdAt,
			dataLength: sql<number>`length(${images.data})`,
			recommendationId: recommendations.id,
			batch: recommendations.batch,
			note: recommendations.note,
			classification: recommendations.classification
		})
		.from(images)
		.leftJoin(
			recommendations,
			and(eq(recommendations.imageId, images.id), eq(recommendations.userId, userId))
		)
		.where(eq(images.userId, userId))
		.orderBy(desc(images.createdAt));

	const list = rows.map((row) => ({
		id: row.id,
		mimeType: row.mimeType,
		createdAt: row.createdAt,
		sizeBytes: Math.round((Number(row.dataLength) * 3) / 4),
		url: `/api/images/${row.id}`,
		recommendation: row.recommendationId
			? {
					id: row.recommendationId,
					batch: row.batch,
					note: row.note,
					classification: row.classification
				}
			: null
	}));

	return {
		images: list,
		totals: {
			count: list.length,
			bytes: list.reduce((sum, image) => sum + image.sizeBytes, 0)
		}
	};
};
