import type { PageServerLoad } from './$types';
import { avg, count, eq } from 'drizzle-orm';

import { db } from '$lib/server/db';
import { images, recommendations } from '$lib/server/db/schema';
import { listRecentRecommendations } from '$lib/server/recommendations';

export const load: PageServerLoad = async ({ locals }) => {
	const userId = locals.user!.id;

	const [recommendationTotals] = await db
		.select({ total: count(), avgScore: avg(recommendations.topScore) })
		.from(recommendations)
		.where(eq(recommendations.userId, userId));

	const [imageTotals] = await db
		.select({ total: count() })
		.from(images)
		.where(eq(images.userId, userId));

	const recent = await listRecentRecommendations(userId, 5);

	return {
		recent,
		stats: {
			recommendations: Number(recommendationTotals?.total ?? 0),
			images: Number(imageTotals?.total ?? 0),
			avgScore: Math.round(Number(recommendationTotals?.avgScore ?? 0))
		}
	};
};
