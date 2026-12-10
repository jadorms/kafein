import type { PageServerLoad } from './$types';

import { listRecommendations } from '$lib/server/recommendations';

export const load: PageServerLoad = async ({ locals }) => {
	const records = await listRecommendations(locals.user!.id);

	return {
		records: records.map((record) => ({
			id: record.id,
			batch: record.batch,
			note: record.note,
			start: record.start,
			createdAt: record.createdAt,
			top: record.top,
			classification: record.classification
		}))
	};
};
