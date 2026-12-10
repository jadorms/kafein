import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

import { classifyFromDetections } from '$lib/server/classification';
import { analyzeScgImage, getCvStatus } from '$lib/server/cv';

const MAX_IMAGE_CHARS = 8_000_000;

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) error(401, 'Sign in to view the computer vision status.');
	return json(getCvStatus());
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) error(401, 'Sign in to analyze a photo.');

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'The request body must be JSON.');
	}

	const image = (body as Record<string, unknown>)?.image;
	if (typeof image !== 'string' || !image.startsWith('data:image/')) {
		error(400, 'An image data URL is required.');
	}
	if (image.length > MAX_IMAGE_CHARS) {
		error(413, 'The image is too large to analyze. Please use a smaller photo.');
	}

	const analysis = await analyzeScgImage(image);

	return json({
		...analysis,
		classification: classifyFromDetections(analysis.detections)
	});
};
