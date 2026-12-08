import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { getRecommendation } from '$lib/server/recommendations';

export const load: PageServerLoad = async ({ locals, params }) => {
	const record = await getRecommendation(locals.user!.id, params.id);

	if (!record) error(404, 'Recommendation not found');

	return { record };
};
