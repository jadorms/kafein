import type { PageServerLoad } from './$types';

import { listRecentRecommendations } from '$lib/server/recommendations';

export const load: PageServerLoad = async ({ locals }) => {
	const recent = await listRecentRecommendations(locals.user!.id, 5);
	return { recent };
};
