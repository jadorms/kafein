import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

import { deleteRecommendation, getRecommendation } from '$lib/server/recommendations';

export const GET: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in to view this recommendation.');

	const record = await getRecommendation(locals.user.id, params.id);
	if (!record) error(404, 'Recommendation not found.');

	return json({ record });
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) error(401, 'Sign in to delete this recommendation.');

	const deleted = await deleteRecommendation(locals.user.id, params.id);
	if (!deleted) error(404, 'Recommendation not found.');

	return json({ deleted: true });
};
