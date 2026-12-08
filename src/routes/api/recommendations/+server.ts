import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

import {
	createRecommendation,
	isImageOwnedByUser,
	listRecommendations,
	type SavedResult
} from '$lib/server/recommendations';

const MAX_JSON_BYTES = 512 * 1024;

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Sign in to view recommendations.');

	const records = await listRecommendations(locals.user.id);
	return json({ records });
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) error(401, 'Sign in to save a recommendation.');

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'The request body must be JSON.');
	}

	if (!isObject(body)) error(400, 'Invalid recommendation payload.');

	const form = body.form;
	const results = body.results;
	const batch = typeof body.batch === 'string' ? body.batch.trim() : '';
	const note = typeof body.note === 'string' ? body.note.trim() : '';
	const imageId = typeof body.imageId === 'string' && body.imageId ? body.imageId : null;

	if (!isObject(form)) error(400, 'The recommendation form is missing.');
	if (!Array.isArray(results) || results.length === 0) {
		error(400, 'The recommendation results are missing.');
	}
	if (!batch) error(400, 'A batch label is required.');
	if (batch.length > 120) error(400, 'The batch label is too long.');
	if (note.length > 280) error(400, 'The note is too long.');

	if (imageId && !(await isImageOwnedByUser(locals.user.id, imageId))) {
		error(400, 'The attached image does not belong to this account.');
	}

	const serializedForm = JSON.stringify(form);
	const serializedResults = JSON.stringify(results);
	if (serializedForm.length + serializedResults.length > MAX_JSON_BYTES) {
		error(413, 'The recommendation is too large to store.');
	}

	const record = await createRecommendation(locals.user.id, {
		batch,
		note: note || null,
		imageId,
		form,
		results: results as SavedResult[]
	});

	return json({ record }, { status: 201 });
};
